/**
 * Pulls the area screenshots and trainer artwork out of the hack's PDFs and saves them as WebP.
 * Pokémon pictures in those files are skipped: scripts/assets/sprites.ts has better ones.
 */
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { extractImages, getDocumentProxy } from "unpdf";
import type { BattleInfo } from "../data/build/battles.ts";
import type { RawTrainer } from "../data/parsers/trainers.ts";
import type { RawArea } from "../data/parsers/wild.ts";
import { slugify } from "../data/lib/dex.ts";

const ROOT = join(import.meta.dirname, "../..");
const json = async <T>(path: string) => JSON.parse(await readFile(join(ROOT, path), "utf8")) as T;
const pdf = async (name: string) =>
  getDocumentProxy(new Uint8Array(await readFile(join(ROOT, "sources", name))));

async function areaScreenshots() {
  const out = join(ROOT, "public/images/areas");
  await mkdir(out, { recursive: true });
  const areas = await json<RawArea[]>("data/extracted/wild.json");
  const document = await pdf("Wild Pokemon Locations.pdf");

  let saved = 0;
  for (const page of new Set(areas.map((area) => area.page))) {
    const onPage = areas.filter((area) => area.page === page);
    const images = (await extractImages(document, page))
      .filter((image) => image.width === 400 && image.height === 240)
      .sort((a, b) => b.bounds.y - a.bounds.y);
    if (images.length !== onPage.length) {
      throw new Error(`Page ${page}: ${images.length} screenshots for ${onPage.length} areas`);
    }
    for (const [i, area] of onPage.entries()) {
      const { data, width, height } = images[i]!;
      const name = slugify(area.title.split(":")[0]!);
      await sharp(data, { raw: { width, height, channels: 4 } })
        .removeAlpha()
        .webp({ quality: 82 })
        .toFile(join(out, `${name}.webp`));
      saved++;
    }
  }
  return saved;
}

async function trainerArt() {
  const out = join(ROOT, "public/images/trainers");
  await mkdir(out, { recursive: true });
  const trainers = await json<RawTrainer[]>("data/extracted/trainers.json");
  const battles = await json<BattleInfo[]>("data/curated/battles.json");
  const document = await pdf("Important Trainer Parties, Legal.pdf");

  const done = new Set<string>();
  for (const trainer of trainers) {
    const art = battles.find((battle) => battle.doc === trainer.title)?.art;
    if (!art)
      throw new Error(`data/curated/battles.json has no portrait name for ${trainer.title}`);
    if (done.has(art)) continue;
    // Party pictures are 120×120; the portrait is the one that is not.
    const portrait = (await extractImages(document, trainer.page))
      .filter((image) => image.height > 200)
      .sort((a, b) => b.width * b.height - a.width * a.height)[0];
    if (!portrait) throw new Error(`No portrait for ${trainer.title}`);
    await sharp(portrait.data, {
      raw: { width: portrait.width, height: portrait.height, channels: 4 },
    })
      .trim()
      .resize({ height: 640, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile(join(out, `${art}.webp`));
    done.add(art);
  }
  return done.size;
}

const [areas, trainers] = await Promise.all([areaScreenshots(), trainerArt()]);
console.log(`areas ${areas}, trainers ${trainers}`);
