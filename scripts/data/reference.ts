/**
 * Snapshots the few vanilla facts that the Gen 6 dex package lacks from PokéAPI, pinned to a
 * commit so the build is repeatable: growth rates, catch rates, wild held items, X/Y TM
 * compatibility and the original level-up lists the hack's additions are compared with.
 */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseCsv } from "./lib/csv.ts";

const COMMIT = "acf7a9d3a061c6865648e8dc6ce970ae664962fc";
const BASE = `https://raw.githubusercontent.com/PokeAPI/pokeapi/${COMMIT}/data/v2/csv`;
const LAST_SPECIES = 721;

const VERSION_GROUP = { xy: "15", oras: "16" };
const VERSION = { x: "23", oras: ["25", "26"] };
const LEARN_METHOD = { levelUp: "1", tutor: "3", machine: "4" };
const GROWTH = {
  "1": "slow",
  "2": "medium-fast",
  "3": "fast",
  "4": "medium-slow",
  "5": "erratic",
  "6": "fluctuating",
} as const;

async function table(name: string) {
  const response = await fetch(`${BASE}/${name}.csv`);
  if (!response.ok) throw new Error(`${name}.csv: HTTP ${response.status}`);
  return parseCsv(await response.text());
}

const [species, pokemon, pokemonItems, items, pokemonMoves, moves, machines] = await Promise.all(
  [
    "pokemon_species",
    "pokemon",
    "pokemon_items",
    "items",
    "pokemon_moves",
    "moves",
    "machines",
  ].map(table),
);

const itemName = new Map(items!.map((row) => [row.id, row.identifier!]));
const moveName = new Map(moves!.map((row) => [row.id, row.identifier!]));

const reference = {
  commit: COMMIT,
  species: Object.fromEntries(
    species!
      .filter((row) => Number(row.id) <= LAST_SPECIES)
      .map((row) => [
        row.id!,
        {
          growth: GROWTH[row.growth_rate_id as keyof typeof GROWTH],
          catchRate: Number(row.capture_rate),
          /** Eighths of the species that are female; null when genderless. */
          femaleEighths: row.gender_rate === "-1" ? null : Number(row.gender_rate),
        },
      ]),
  ),
  /** PokéAPI's numeric ids, which name the sprite files. */
  pokemonIds: Object.fromEntries(
    pokemon!
      .filter((row) => Number(row.species_id) <= LAST_SPECIES)
      .map((row) => [row.identifier!, Number(row.id)]),
  ),
  heldItems: collect(
    pokemonItems!.filter(
      (row) => row.version_id === VERSION.x || VERSION.oras.includes(row.version_id!),
    ),
    (row) => ({
      item: itemName.get(row.item_id)!,
      rate: Number(row.rarity),
      game: row.version_id === VERSION.x ? "xy" : "oras",
    }),
  ),
  /** What each TM and HM teaches in X/Y. Numbers above 100 are HMs. */
  machineMoves: Object.fromEntries(
    machines!
      .filter((row) => row.version_group_id === VERSION_GROUP.xy)
      .map((row) => {
        const number = Number(row.machine_number);
        const id = number > 100 ? `hm${pad(number - 100)}` : `tm${pad(number)}`;
        return [id, moveName.get(row.move_id)!];
      }),
  ),
  levelUp: collect(
    pokemonMoves!.filter(
      (row) =>
        Object.values(VERSION_GROUP).includes(row.version_group_id!) &&
        row.pokemon_move_method_id === LEARN_METHOD.levelUp,
    ),
    (row) => moveName.get(row.move_id)!,
  ),
  machines: collect(
    pokemonMoves!.filter(
      (row) =>
        row.version_group_id === VERSION_GROUP.xy &&
        row.pokemon_move_method_id === LEARN_METHOD.machine,
    ),
    (row) => moveName.get(row.move_id)!,
  ),
  orasTutors: collect(
    pokemonMoves!.filter(
      (row) =>
        row.version_group_id === VERSION_GROUP.oras &&
        row.pokemon_move_method_id === LEARN_METHOD.tutor,
    ),
    (row) => moveName.get(row.move_id)!,
  ),
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** Groups rows by base-form species number, dropping duplicates. */
function collect<T>(rows: Record<string, string>[], pick: (row: Record<string, string>) => T) {
  const grouped: Record<string, T[]> = {};
  for (const row of rows) {
    if (Number(row.pokemon_id) > LAST_SPECIES) continue;
    const list = (grouped[row.pokemon_id!] ??= []);
    const value = pick(row);
    if (!list.some((existing) => JSON.stringify(existing) === JSON.stringify(value))) {
      list.push(value);
    }
  }
  return grouped;
}

const target = join(import.meta.dirname, "../../data/reference/pokeapi.json");
await writeFile(target, `${JSON.stringify(reference)}\n`);
console.log(
  Object.entries(reference)
    .map(
      ([key, value]) =>
        `${key}: ${typeof value === "string" ? value.slice(0, 8) : Object.keys(value).length}`,
    )
    .join("\n"),
);
