import type { Learnset } from "../../../src/lib/game/model.ts";
import { requireMove, slugify } from "../lib/dex.ts";
import type { GameData } from "../lib/game.ts";
import type { RawLearnset } from "../parsers/level-up.ts";
import { SPECIES_ENTRIES, speciesId, type Reference } from "./species.ts";

/** PokéAPI keeps this move's older spelling. */
export const canonicalMove = (id: string) => (id === "vice-grip" ? "vise-grip" : id);

export function buildLearnsets(
  raw: RawLearnset[],
  game: GameData,
  reference: Reference,
): Record<string, Learnset> {
  // The text file lists the 721 species first, then formes as "Rotom 2".
  const byName = new Map(raw.map((entry) => [entry.name, entry]));
  const byNumber = new Map(raw.filter((e) => e.index <= 721).map((entry) => [entry.index, entry]));

  return Object.fromEntries(
    SPECIES_ENTRIES.map(({ species, num, forme }) => {
      const base = byNumber.get(num)!;
      const entry = forme === 0 ? base : byName.get(`${base.name} ${forme}`);
      if (!entry) throw new Error(`No level-up list for ${species.name}`);

      const vanilla = new Set((reference.levelUp[num] ?? []).map(canonicalMove));
      const learnset: Learnset = {
        levelUp: entry.moves.map(([level, name]) => {
          const move = slugify(requireMove(name).name);
          // The reference lists cover base forms only, so formes carry no "added" marks.
          return forme === 0 && !vanilla.has(move) ? { level, move, added: true } : { level, move };
        }),
        machines: game.species[forme === 0 ? String(num) : `${num}-${forme}`]!.machines,
      };
      return [speciesId(species), learnset];
    }),
  );
}
