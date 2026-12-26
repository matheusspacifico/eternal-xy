/**
 * Downloads the X/Y in-game sprites, official artwork and item icons the guide shows, from a
 * pinned commit of PokéAPI's sprite repository, and saves them as WebP. Files that already exist
 * are skipped, so an interrupted run can simply be started again.
 */
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp, { type Sharp } from "sharp";
import type { Battle, Item, Move, Species } from "../../src/lib/game/model.ts";

const COMMIT = "d7b009d97244ac1454f6ef44ed808ad5b9f8edab";
const SPRITES = `https://raw.githubusercontent.com/PokeAPI/sprites/${COMMIT}/sprites`;
const BASE = `${SPRITES}/pokemon`;
const PARALLEL = 12;
const ARTWORK_SIZE = 320;

const ROOT = join(import.meta.dirname, "../..");
const read = async <T>(name: string) =>
  JSON.parse(await readFile(join(ROOT, `src/data/${name}.json`), "utf8")) as T;
const [species, battles, items, moves, machineMoves] = await Promise.all([
  read<Species[]>("species"),
  read<Battle[]>("battles"),
  read<Item[]>("items"),
  read<Move[]>("moves"),
  read<Record<string, string>>("machine-moves"),
]);

interface Job {
  target: string;
  url: string;
  convert: (input: Buffer) => Sharp;
}

const pixelArt = (input: Buffer) => sharp(input).trim().webp({ lossless: true, effort: 6 });
const artwork = (input: Buffer) =>
  sharp(input)
    .trim()
    .resize(ARTWORK_SIZE, ARTWORK_SIZE, { fit: "inside" })
    .webp({ quality: 78, effort: 6 });

/** Battles without a portrait show the last Pokémon of the team. No other forme has artwork on a page. */
const aces = battles
  .filter(({ art }) => !art)
  .flatMap(({ variants }) => variants.map(({ party }) => party.at(-1)!))
  .map(({ species, mega }) => mega ?? species);

const jobs: Job[] = species.flatMap(({ id: name, baseId, sprite: id }) => [
  {
    target: `sprites/${id}.webp`,
    url: `${BASE}/versions/generation-vi/x-y/${id}.png`,
    convert: pixelArt,
  },
  ...(!baseId || aces.includes(name)
    ? [
        {
          target: `artwork/${id}.webp`,
          url: `${BASE}/other/official-artwork/${id}.png`,
          convert: artwork,
        },
      ]
    : []),
]);

for (const item of items) {
  // Discs are drawn by type, so "tm26" looks like every other Ground disc.
  const type = moves.find((move) => move.id === machineMoves[item.id])?.type.toLowerCase();
  const file = item.category === "machine" ? `${item.id.slice(0, 2)}-${type}` : item.id;
  jobs.push({
    target: `items/${item.id}.webp`,
    url: `${SPRITES}/items/${file}.png`,
    convert: pixelArt,
  });
}

async function download(url: string, attempt = 1): Promise<Buffer> {
  const response = await fetch(url);
  if (response.ok) return Buffer.from(await response.arrayBuffer());
  // GitHub throttles bursts of raw downloads; wait and try again.
  if ((response.status === 429 || response.status >= 500) && attempt < 5) {
    await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
    return download(url, attempt + 1);
  }
  throw new Error(`${url}: HTTP ${response.status}`);
}

const failures: string[] = [];
let saved = 0;

for (const folder of ["sprites", "artwork", "items"]) {
  await mkdir(join(ROOT, "public", folder), { recursive: true });
}

async function worker() {
  for (let job = jobs.pop(); job; job = jobs.pop()) {
    const target = join(ROOT, "public", job.target);
    if (
      await access(target).then(
        () => true,
        () => false,
      )
    )
      continue;
    try {
      await writeFile(target, await job.convert(await download(job.url)).toBuffer());
      saved++;
    } catch (error) {
      failures.push(String(error));
    }
  }
}

await Promise.all(Array.from({ length: PARALLEL }, worker));
console.log(`saved ${saved}, failed ${failures.length}`);
if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
}
