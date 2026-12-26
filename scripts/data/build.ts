/** Joins the hack's data files with Gen 6 reference data and the creator's docs for the site. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { buildAreas, type AreaInfo, type ZoneInfo } from "./build/areas.ts";
import { buildBattles, type BattleInfo } from "./build/battles.ts";
import {
  buildItems,
  buildMachines,
  checkDates,
  type CuratedItem,
  type CuratedMachine,
} from "./build/items.ts";
import { buildLearnsets, canonicalMove } from "./build/learnsets.ts";
import { buildAbilities, buildMoves } from "./build/moves.ts";
import { buildShops } from "./build/shops.ts";
import { buildSpecials, reachableHeldItems } from "./build/specials.ts";
import { buildEvolutions, buildSpecies, type Reference } from "./build/species.ts";
import { buildStory, type ChapterInfo } from "./build/story.ts";
import { requireMove, slugify } from "./lib/dex.ts";
import type { SpecialEncounter } from "../../src/lib/game/model.ts";
import type { GameData } from "./lib/game.ts";
import type { RawEvolution } from "./parsers/evolutions.ts";
import type { RawItems } from "./parsers/items.ts";
import type { RawLearnset } from "./parsers/level-up.ts";
import type { RawTrainer } from "./parsers/trainers.ts";
import type { RawArea } from "./parsers/wild.ts";

const ROOT = join(import.meta.dirname, "../..");
const read = async <T>(path: string) => JSON.parse(await readFile(join(ROOT, path), "utf8")) as T;

const game = await read<GameData>("data/extracted/game.json");
const reference = await read<Reference>("data/reference/pokeapi.json");
const rawItems = await read<RawItems>("data/extracted/items.json");

// "TM48 Round" → "Ice Punch"
const newMoves = Object.fromEntries(
  rawItems.tmChanges.map(({ from, to }) => [
    from.split(" ")[0]!.toLowerCase(),
    slugify(requireMove(to).name),
  ]),
);
const machineMoves = Object.fromEntries(
  Object.entries(reference.machineMoves).map(([id, move]) => [
    id,
    newMoves[id] ?? canonicalMove(move),
  ]),
);

const evolutions = buildEvolutions(await read<RawEvolution[]>("data/extracted/evolutions.json"));
const areas = buildAreas(
  await read<RawArea[]>("data/extracted/wild.json"),
  game,
  await read<AreaInfo>("data/curated/areas.json"),
  await read<ZoneInfo[]>("data/curated/zones.json"),
);
const specials = buildSpecials(await read<SpecialEncounter[]>("data/curated/specials.json"), game);
const species = reachableHeldItems(buildSpecies(game, reference), areas, specials, game);
const speciesName = new Map(species.map(({ id, name }) => [id, name]));
const battles = buildBattles(
  await read<BattleInfo[]>("data/curated/battles.json"),
  game,
  await read<RawTrainer[]>("data/extracted/trainers.json"),
);
const learnsets = buildLearnsets(
  await read<RawLearnset[]>("data/extracted/level-up.json"),
  game,
  reference,
);

const party = battles.flatMap((battle) => battle.variants.flatMap((variant) => variant.party));
const moves = buildMoves([
  ...Object.values(learnsets).flatMap((learnset) => learnset.levelUp.map(({ move }) => move)),
  ...Object.values(machineMoves),
  ...party.flatMap((member) => member.moves),
]);
const abilities = buildAbilities([
  ...species.flatMap((s) => [...s.abilities, ...(s.hiddenAbility ? [s.hiddenAbility] : [])]),
  ...party.flatMap((member) => member.abilities),
]);
const shops = buildShops(rawItems, game);
const machines = buildMachines(
  await read<CuratedMachine[]>("data/curated/machines.json"),
  machineMoves,
  moves,
);
const otherItems = buildItems(
  [
    ...shops
      .flatMap(({ stock }) => stock.map(({ item }) => item))
      .filter((id) => !(id in machineMoves)),
    ...party.flatMap((member) => (member.item ? [member.item] : [])),
    ...species.flatMap((s) => s.heldItems.map(({ item }) => item)),
  ],
  await read<CuratedItem[]>("data/curated/items.json"),
  evolutions,
  (id) => speciesName.get(id)!,
);

const items = [...machines, ...otherItems];
checkDates(items, areas);
const story = buildStory(await read<ChapterInfo[]>("data/curated/story.json"), areas, battles);

await mkdir(join(ROOT, "src/data"), { recursive: true });
const outputs = {
  species,
  evolutions,
  areas,
  battles,
  learnsets,
  moves,
  abilities,
  items,
  shops,
  specials,
  story,
  "machine-moves": machineMoves,
};
for (const [name, value] of Object.entries(outputs)) {
  await writeFile(join(ROOT, "src/data", `${name}.json`), `${JSON.stringify(value)}\n`);
  console.log(
    `${name.padEnd(14)} ${Array.isArray(value) ? value.length : Object.keys(value).length}`,
  );
}
