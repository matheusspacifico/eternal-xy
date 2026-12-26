import type { Evolution, HeldItem, Species } from "../../../src/lib/game/model.ts";
import type { TypeName } from "../../../src/lib/game/type-chart.ts";
import { dex, itemId, requireAbility, requireSpecies, slugify } from "../lib/dex.ts";
import { FORMES } from "../lib/formes.ts";
import type { GameData, GameSpecies } from "../lib/game.ts";
import type { RawEvolution } from "../parsers/evolutions.ts";

type DexSpecies = ReturnType<typeof requireSpecies>;

export interface Reference {
  species: Record<
    string,
    { growth: GameSpecies["growth"]; catchRate: number; femaleEighths: number | null }
  >;
  pokemonIds: Record<string, number>;
  levelUp: Record<string, string[]>;
  machineMoves: Record<string, string>;
}

export function speciesId(species: DexSpecies): string {
  return slugify(species.name);
}

const BASE_SPECIES = dex.species
  .all()
  .filter((s) => s.num >= 1 && s.num <= 721 && !s.forme)
  .sort((a, b) => a.num - b.num);

/** National Dex number and forme index, as the game stores them, for every page in the guide. */
export const SPECIES_ENTRIES: { species: DexSpecies; num: number; forme: number }[] = [
  ...BASE_SPECIES.map((species) => ({ species, num: species.num, forme: 0 })),
  ...Object.entries(FORMES).map(([key, name]) => {
    const species = requireSpecies(name);
    return { species, num: species.num, forme: Number(key.split(" ").at(-1)) };
  }),
];

const idByEntry = new Map(
  SPECIES_ENTRIES.map(({ species, num, forme }) => [`${num}-${forme}`, speciesId(species)]),
);

/** The guide's id for a Pokémon in the game files. Cosmetic formes fall back to the base form. */
export function gameSpeciesId(num: number, forme: number): string {
  const id = idByEntry.get(`${num}-${forme}`) ?? idByEntry.get(`${num}-0`);
  if (!id) throw new Error(`No species ${num}, forme ${forme}`);
  return id;
}

const FORME_LABELS: Record<string, string> = {
  Therian: "Therian Forme",
  Origin: "Origin Forme",
  Sky: "Sky Forme",
  Attack: "Attack Forme",
  Defense: "Defense Forme",
  Speed: "Speed Forme",
  Pirouette: "Pirouette Forme",
  Blade: "Blade Forme",
  Zen: "Zen Mode",
  Sandy: "Sandy Cloak",
  Trash: "Trash Cloak",
};

function displayName(species: DexSpecies): string {
  if (species.name === "Nidoran-F") return "Nidoran♀";
  if (species.name === "Nidoran-M") return "Nidoran♂";
  if (!species.forme) return species.name.replace("’", "'");

  const { baseSpecies: base, forme } = species;
  if (forme.startsWith("Mega")) return `Mega ${base}${forme.slice(4).replace("-", " ")}`;
  if (base === "Rotom" || base === "Kyurem") return `${forme} ${base}`;
  if (forme === "F") return `${base}♀`;
  return `${base} (${FORME_LABELS[forme] ?? forme})`;
}

/** PokéAPI spells a few formes differently from Showdown. */
function spriteId(species: DexSpecies, reference: Reference): number {
  if (!species.forme) return species.num;
  const slug = slugify(species.name).replace(/^meowstic-f$/, "meowstic-female");
  const id = reference.pokemonIds[slug];
  if (!id) throw new Error(`No sprite id for ${species.name} (${slug})`);
  return id;
}

export function buildSpecies(game: GameData, reference: Reference): Species[] {
  return SPECIES_ENTRIES.map(({ species, num, forme }) => {
    const data = game.species[forme === 0 ? String(num) : `${num}-${forme}`];
    if (!data) throw new Error(`No game data for ${species.name}`);
    checkUnchanged(species, data);

    const [first, second, hidden] = data.abilities.map((name) =>
      slugify(requireAbility(name).name),
    );
    const abilities = [...new Set([first!, second!])];
    const vanilla = [species.abilities["0"], species.abilities["1"]]
      .filter((name) => name !== undefined && name !== "")
      .map((name) => slugify(name as string));
    const changed = abilities.join() !== vanilla.join();
    const vanillaGrowth = reference.species[num]!.growth;

    return {
      id: speciesId(species),
      num,
      name: displayName(species),
      sprite: spriteId(species, reference),
      types: [...species.types] as TypeName[],
      stats: data.stats,
      abilities,
      hiddenAbility: hidden && !abilities.includes(hidden) ? hidden : null,
      vanillaAbilities: changed ? vanilla : null,
      baseId: species.forme ? slugify(species.baseSpecies) : null,
      // Origin Giratina also needs an item, but it isn't a Mega Evolution.
      megaStone: species.forme.startsWith("Mega") ? slugify(species.requiredItem!) : null,
      growth: data.growth,
      vanillaGrowth: data.growth === vanillaGrowth ? null : vanillaGrowth,
      catchRate: data.catchRate,
      friendship: data.friendship,
      femaleEighths: reference.species[num]!.femaleEighths,
      weightKg: species.weightkg,
      heldItems: mergeHeldItems(data.heldItems),
    };
  });
}

/** Some species carry the same item in their 5% and 1% slots. */
function mergeHeldItems(slots: GameSpecies["heldItems"]): HeldItem[] {
  const rates = new Map<string, number>();
  for (const { item, rate } of slots)
    rates.set(itemId(item), (rates.get(itemId(item)) ?? 0) + rate);
  return [...rates].map(([item, rate]) => ({ item, rate }));
}

/** Legal promises vanilla stats and types. If that ever stops being true, every page is wrong. */
function checkUnchanged(species: DexSpecies, data: GameSpecies) {
  const { hp, atk, def, spa, spd, spe } = species.baseStats;
  const sameStats = [hp, atk, def, spa, spd, spe].join() === data.stats.join();
  const sameTypes = [...species.types].sort().join() === [...data.types].sort().join();
  if (!sameStats || !sameTypes) throw new Error(`${species.name} is not vanilla in the game data`);
}

/** Where X/Y's location-based evolutions happen. */
const PLACES: [RegExp, string][] = [
  [/(in|near) a special magnetic field/, "on Route 13"],
  [/near a Moss Rock/, "near the Moss Rock on Route 20"],
  [/near an Ice Rock/, "near the Ice Rock in Frost Cavern"],
];

function vanillaMethod(species: DexSpecies): string {
  let condition = species.evoCondition ?? "";
  for (const [pattern, place] of PLACES) condition = condition.replace(pattern, place);
  const tail = condition ? ` ${condition}` : "";
  const previous = dex.species.get(species.prevo!);
  const gender =
    species.gender && !previous.gender && species.gender !== "N"
      ? species.gender === "F"
        ? " (female only)"
        : " (male only)"
      : "";

  const describe = () => {
    switch (species.evoType) {
      case "trade":
        return species.evoItem ? `Trade while holding ${article(species.evoItem)}` : `Trade${tail}`;
      case "useItem":
        return `Use ${article(species.evoItem!)}${tail}`;
      case "levelFriendship":
        return `Level up with high happiness${tail}`;
      case "levelHold":
        return `Level up holding ${article(species.evoItem!)}${tail}`;
      case "levelMove":
        return `Level up knowing ${species.evoMove}${tail}`;
      case "levelExtra":
        return `Level up${tail}`;
      default:
        return `Level ${species.evoLevel}${tail}`;
    }
  };
  return describe() + gender;
}

function article(item: string): string {
  return `${/^[AEIOU]/.test(item) ? "an" : "a"} ${item}`;
}

/** Cases the species data cannot express, or words for a simulator rather than a player. */
const METHOD_OVERRIDES: Record<string, string> = {
  hitmonlee: "Level 20 with Attack higher than Defense",
  hitmonchan: "Level 20 with Defense higher than Attack",
  hitmontop: "Level 20 with Attack equal to Defense",
  silcoon: "Level 7 (chosen at random)",
  cascoon: "Level 7 (chosen at random)",
  shedinja: "Level 20 as Nincada, with an empty party slot and a Poké Ball in the bag",
  mantine: "Level up with a Remoraid in the party",
  meowstic: "Level 25",
  malamar: "Level 30 while holding the console upside down",
  goodra: "Level 50 while it is raining in the overworld",
  sylveon: "Level up knowing a Fairy move, with at least two hearts of affection in Pokémon-Amie",
};

export function buildEvolutions(rawChanges: RawEvolution[]): Evolution[] {
  const changes = new Map<string, string>(
    rawChanges.map((change) => {
      const from = requireSpecies(change.from).name;
      const to = requireSpecies(change.to).name;
      const method = change.method.charAt(0).toUpperCase() + change.method.slice(1);
      return [`${from}>${to}`, method] as const;
    }),
  );

  const evolutions: Evolution[] = [];
  for (const species of BASE_SPECIES) {
    if (!species.prevo) continue;
    const previous = dex.species.get(species.prevo);
    if (previous.gen > 6 || previous.num > 721) continue;

    const key = `${previous.name}>${species.name}`;
    const vanilla = METHOD_OVERRIDES[speciesId(species)] ?? vanillaMethod(species);
    const changed = changes.get(key);
    changes.delete(key);
    evolutions.push({
      from: speciesId(previous),
      to: speciesId(species),
      method: changed ?? vanilla,
      vanilla: changed ? vanilla : null,
    });
  }
  if (changes.size > 0) {
    throw new Error(`Evolution changes that match no evolution: ${[...changes.keys()].join(", ")}`);
  }
  return evolutions;
}
