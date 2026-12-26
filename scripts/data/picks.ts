/**
 * Works out which catchable Pokémon do well against each boss and writes src/data/picks.json.
 * Run it after build.ts. The duels are independent, so they are spread over all CPU cores.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import type { Battle, Pick } from "../../src/lib/game/model.ts";
import { battlesToPlan, findPicks, type PickData } from "./build/picks.ts";

const DATA = join(import.meta.dirname, "../../src/data");
const read = <T>(name: string) => JSON.parse(readFileSync(join(DATA, `${name}.json`), "utf8")) as T;

const data: PickData = {
  species: read("species"),
  areas: read("areas"),
  items: read("items"),
  moves: read("moves"),
  evolutions: read("evolutions"),
  learnsets: read("learnsets"),
  specials: read("specials"),
  story: read("story"),
  machineMoves: read("machine-moves"),
};
const jobs = battlesToPlan(read<Battle[]>("battles"), data.story).flatMap((battle) =>
  battle.variants.map((variant) => ({ key: `${battle.id}/${variant.id}`, battle, variant })),
);

/** Results by "battle/variant". */
type Results = Record<string, Pick[]>;

if (isMainThread) {
  const workers = Math.min(availableParallelism(), jobs.length);
  const parts = await Promise.all(
    Array.from(
      { length: workers },
      (_, index) =>
        new Promise<Results>((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), { workerData: { index, workers } });
          worker.once("message", resolve);
          worker.once("error", reject);
        }),
    ),
  );
  const found: Results = Object.assign({}, ...parts);
  // Keep story order, so a rebuild only changes lines whose picks changed.
  const ordered = Object.fromEntries(jobs.map(({ key }) => [key, found[key]!]));
  writeFileSync(join(DATA, "picks.json"), `${JSON.stringify(ordered)}\n`);
  console.log(`picks          ${jobs.length}`);
} else {
  const { index, workers } = workerData as { index: number; workers: number };
  const results: Results = {};
  for (const { key, battle, variant } of jobs.filter((_, i) => i % workers === index)) {
    results[key] = findPicks(battle, variant.party, data, variant.starter);
  }
  parentPort!.postMessage(results);
}
