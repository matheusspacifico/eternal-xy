/**
 * Reads the hack's documentation in sources/ and writes what it says, unmodified in meaning,
 * to data/extracted/. Joining and validating against game data happens in build.ts.
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { readPdfLines } from "./lib/pdf.ts";
import { parseEvolutions } from "./parsers/evolutions.ts";
import { parseItems } from "./parsers/items.ts";
import { parseLevelUp } from "./parsers/level-up.ts";
import { parsePokemonChanges } from "./parsers/pokemon-changes.ts";
import { parseTrainers } from "./parsers/trainers.ts";
import { parseWild } from "./parsers/wild.ts";

const ROOT = join(import.meta.dirname, "../..");
const source = (name: string) => join(ROOT, "sources", name);

const [trainers, wild, items, evolutions, pokemonChanges, levelUp] = await Promise.all([
  readPdfLines(source("Important Trainer Parties, Legal.pdf")).then(parseTrainers),
  readPdfLines(source("Wild Pokemon Locations.pdf")).then(parseWild),
  readPdfLines(source("Item Changes _ Locations.pdf")).then(parseItems),
  readPdfLines(source("Evolution Changes.pdf")).then(parseEvolutions),
  readPdfLines(source("Pokemon Changes.pdf")).then(parsePokemonChanges),
  readFile(source("Level Up Moves, Legal.txt"), "utf16le").then(parseLevelUp),
]);

const outputs = {
  trainers,
  wild,
  items,
  evolutions,
  "pokemon-changes": pokemonChanges,
  "level-up": levelUp,
};

for (const [name, value] of Object.entries(outputs)) {
  await writeFile(
    join(ROOT, "data/extracted", `${name}.json`),
    `${JSON.stringify(value, null, 2)}\n`,
  );
  const count = Array.isArray(value) ? value.length : Object.keys(value).length;
  console.log(`${name.padEnd(16)} ${count}`);
}
