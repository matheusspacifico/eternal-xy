import "server-only";

import { baseSpecies, battles, evolutions, getLearnset, wildLocations } from "@/lib/data";
import { items } from "@/lib/data/items";
import { specialsFor } from "@/lib/data/specials";
import { POSTGAME } from "@/lib/game/chapters";
import type { Evolution } from "@/lib/game/model";

/** The Day Care stands on Route 7. */
const BREEDING_CHAPTER = 2;
/** The Move Reminder lives in Dendemille Town. */
const MOVE_REMINDER_CHAPTER = 7;

/** The strongest gym or league Pokémon per chapter: roughly the level your team has by then. */
const levelCaps = Array.from({ length: POSTGAME - 1 }, (_, i) =>
  Math.max(
    ...battles
      .filter((b) => b.chapter === i + 1 && (b.group === "gym" || b.group === "league"))
      .flatMap((b) => b.variants.flatMap(({ party }) => party.map((member) => member.level))),
  ),
);

function chapterForLevel(level: number): number {
  const chapter = levelCaps.findIndex((cap) => cap >= level);
  return chapter < 0 ? POSTGAME : chapter + 1;
}

const itemChapters = new Map(
  items.flatMap(({ name, sources }) => {
    const chapters = sources.flatMap(({ chapter }) => (chapter === null ? [] : [chapter]));
    return chapters.length > 0 ? [[name, Math.min(...chapters)] as const] : [];
  }),
);

/** The first chapter in which an evolution is realistic, once you own the previous stage. */
function evolutionChapter({ from, method }: Evolution): number {
  const level = /^Level (\d+)/.exec(method);
  if (level) return chapterForLevel(Number(level[1]));

  const item = /(?:Use|holding) an? (.+?)(?: during| at| \(|$)/.exec(method);
  if (item) return itemChapters.get(item[1]!) ?? 1;

  const move = /knowing (.+)$/.exec(method);
  if (move) {
    const id = move[1]!.toLowerCase().replace(/[^a-z]+/g, "-");
    const levels = getLearnset(from)
      .levelUp.filter((entry) => entry.move === id)
      .map((entry) => entry.level);
    const natural = levels.filter((l) => l > 1);
    if (natural.length > 0) return chapterForLevel(Math.min(...natural));
    if (levels.length > 0) return MOVE_REMINDER_CHAPTER;
  }
  return method.includes("Route 13") ? 5 : 1;
}

/**
 * The first chapter each species can be on your team, by any route: caught, given, evolved or
 * hatched. Repeats until nothing improves, because a late catch can make its whole family early.
 */
function computeFirstChapters(): Map<string, number> {
  const first = new Map<string, number>();
  for (const { id } of baseSpecies) {
    const chapters = [
      ...wildLocations(id).map(({ chapter }) => chapter),
      ...specialsFor(id).map(({ chapter }) => chapter),
    ];
    first.set(id, chapters.length > 0 ? Math.min(...chapters) : Infinity);
  }

  for (let changed = true; changed; ) {
    changed = false;
    const improve = (id: string, chapter: number) => {
      if (chapter >= first.get(id)!) return;
      first.set(id, chapter);
      changed = true;
    };
    for (const evolution of evolutions) {
      improve(evolution.to, Math.max(first.get(evolution.from)!, evolutionChapter(evolution)));
      improve(evolution.from, Math.max(first.get(evolution.to)!, BREEDING_CHAPTER));
    }
  }
  return first;
}

const firstChapters = computeFirstChapters();

/** null when the guide knows no way to get it. */
export function firstChapter(id: string): number | null {
  const chapter = firstChapters.get(id);
  return chapter === undefined || chapter === Infinity ? null : chapter;
}
