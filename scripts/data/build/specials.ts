import type { Area, SpecialEncounter, SpecialKind, Species } from "../../../src/lib/game/model.ts";
import { itemId, requireSpecies } from "../lib/dex.ts";
import type { GameData } from "../lib/game.ts";
import { speciesId } from "./species.ts";

/** Where the game's own files list each kind. Trades and ambushes are in neither table. */
const GAME_TABLE: Partial<Record<SpecialKind, "gifts" | "statics">> = {
  starter: "gifts",
  gift: "gifts",
  fossil: "gifts",
  static: "statics",
};

/** data/curated/specials.json with species turned into ids, checked against the game's tables. */
export function buildSpecials(curated: SpecialEncounter[], game: GameData): SpecialEncounter[] {
  return curated.map((special) => {
    const species = requireSpecies(special.species);
    const table = GAME_TABLE[special.kind];
    const known = table && game[table].filter((entry) => entry.species === species.num);
    if (known && !known.some(({ level }) => String(level) === special.level)) {
      throw new Error(
        `The game has no level ${special.level} ${special.species} as ${special.kind}`,
      );
    }
    return { ...special, species: speciesId(species) };
  });
}

/**
 * Leaves each species only the items you can really find on it. Most species that never appear in
 * the wild still list an item in the files, and one that waits on the map holds what it was given.
 */
export function reachableHeldItems(
  species: Species[],
  areas: Area[],
  specials: SpecialEncounter[],
  game: GameData,
): Species[] {
  const wild = new Set([
    ...areas.flatMap(({ sections }) =>
      sections.flatMap(({ tables }) =>
        tables.flatMap(({ encounters }) => encounters.flatMap((encounter) => encounter.species)),
      ),
    ),
    ...specials.filter(({ kind }) => kind === "ambush").map((special) => special.species),
  ]);
  const catchable = new Set(
    specials.filter(({ kind }) => kind === "static").map((special) => special.species),
  );
  return species.map((s) => {
    if (wild.has(s.baseId ?? s.id)) return s;
    const waiting = catchable.has(s.id) && game.statics.find((entry) => entry.species === s.num);
    const item = waiting ? waiting.item : null;
    return { ...s, heldItems: item ? [{ item: itemId(item), rate: 100 }] : [] };
  });
}
