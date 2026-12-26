import "server-only";

import {
  baseSpecies,
  battles,
  evolutions,
  getArea,
  getLearnset,
  getSpecies,
  wildLocations,
} from "@/lib/data";
import { items } from "@/lib/data/items";
import { specialsFor } from "@/lib/data/specials";
import { POSTGAME } from "@/lib/game/chapters";
import { evolutionNeed } from "@/lib/game/evolution-need";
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

/** Items also come from the wild Pokémon that hold them. */
const itemChapters = new Map(
  items.flatMap(({ id, name, sources }) => {
    const holders = baseSpecies.filter((s) => s.heldItems.some((held) => held.item === id));
    const chapters = [
      ...sources.flatMap(({ chapter }) => chapter ?? []),
      ...holders.flatMap((s) => wildLocations(s.id).map(({ chapter }) => chapter)),
    ];
    return chapters.length > 0 ? [[name, Math.min(...chapters)] as const] : [];
  }),
);

/** The first chapter in which an evolution is realistic, once you own the previous stage. */
function evolutionChapter({ from, method }: Evolution): number {
  const need = evolutionNeed(method);
  switch (need.kind) {
    case "level":
      return chapterForLevel(need.level);
    case "item":
      return itemChapters.get(need.name) ?? 1;
    case "move": {
      const levels = getLearnset(from)
        .levelUp.filter((entry) => entry.move === need.id && entry.level > 1)
        .map((entry) => entry.level);
      return levels.length > 0 ? chapterForLevel(Math.min(...levels)) : MOVE_REMINDER_CHAPTER;
    }
    case "route-13":
      return getArea("route-13").chapter;
    case "nothing":
      return 1;
  }
}

/** Pokémon that are always male, or have no gender, only breed with a Ditto. */
export function needsDitto(id: string): boolean {
  return !getSpecies(id).femaleEighths;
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

  for (let changed = true; changed;) {
    changed = false;
    const improve = (id: string, chapter: number) => {
      if (chapter >= first.get(id)!) return;
      first.set(id, chapter);
      changed = true;
    };
    for (const evolution of evolutions) {
      improve(evolution.to, Math.max(first.get(evolution.from)!, evolutionChapter(evolution)));
      const partner = needsDitto(evolution.to) ? first.get("ditto")! : BREEDING_CHAPTER;
      improve(evolution.from, Math.max(first.get(evolution.to)!, BREEDING_CHAPTER, partner));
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
