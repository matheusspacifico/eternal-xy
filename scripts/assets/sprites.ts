/**
 * Downloads the X/Y in-game sprites and official artwork for every species and forme the guide
 * shows, from a pinned commit of PokéAPI's sprite repository, and saves them as WebP.
 * Files that already exist are skipped, so an interrupted run can simply be started again.
 */
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import type { Species } from "../../src/lib/game/model.ts";

const COMMIT = "d7b009d97244ac1454f6ef44ed808ad5b9f8edab";
const BASE = `https://raw.githubusercontent.com/PokeAPI/sprites/${COMMIT}/sprites/pokemon`;
const PARALLEL = 12;
const ARTWORK_SIZE = 320;

const ROOT = join(import.meta.dirname, "../..");
const species = JSON.parse(
  await readFile(join(ROOT, "src/data/species.json"), "utf8"),
) as Species[];
const ids = [...new Set(species.map((s) => s.sprite))];

const KINDS = [
  {
    folder: "sprites",
    url: (id: number) => `${BASE}/versions/generation-vi/x-y/${id}.png`,
    convert: (input: Buffer) => sharp(input).trim().webp({ lossless: true, effort: 6 }),
  },
  {
    folder: "artwork",
    url: (id: number) => `${BASE}/other/official-artwork/${id}.png`,
    convert: (input: Buffer) =>
      sharp(input).trim().resize(ARTWORK_SIZE, ARTWORK_SIZE, { fit: "inside" }).webp({ quality: 78, effort: 6 }),
  },
];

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

const jobs = KINDS.flatMap((kind) => ids.map((id) => ({ kind, id })));
const failures: string[] = [];
let saved = 0;

for (const { folder } of KINDS) await mkdir(join(ROOT, "public", folder), { recursive: true });

async function worker() {
  for (let job = jobs.pop(); job; job = jobs.pop()) {
    const target = join(ROOT, "public", job.kind.folder, `${job.id}.webp`);
    if (await access(target).then(() => true, () => false)) continue;
    try {
      const image = await job.kind.convert(await download(job.kind.url(job.id))).toBuffer();
      await writeFile(target, image);
      saved++;
    } catch (error) {
      failures.push(String(error));
    }
  }
}

await Promise.all(Array.from({ length: PARALLEL }, worker));
console.log(`saved ${saved}, failed ${failures.length}`);
if (failures.length > 0) {
  console.error(failures.slice(0, 10).join("\n"));
  process.exitCode = 1;
}
