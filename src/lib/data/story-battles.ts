import "server-only";

import storyJson from "@/data/story.json";
import { battles } from "@/lib/data";
import type { Battle, StoryChapter } from "@/lib/game/model";
import type { StoryBattle } from "@/lib/store/progress";

export const story = storyJson as StoryChapter[];

/** The battles that make up the journey, in order. Chateau rematches and post-game are extra. */
export const storyBattles: StoryBattle[] = battles
  .filter((battle) => battle.group !== "chateau" && battle.group !== "postgame")
  .map(({ id, chapter, optional }) => ({ id, chapter, optional: optional ?? false }));

/** The Elite Four can be fought in any order, so beating one says nothing about the others. */
const isEliteFour = (battle: Battle) => battle.role === "Elite Four";

/** Battles you must already have won if you won this one. */
export function impliedWins(id: string): string[] {
  const index = storyBattles.findIndex((battle) => battle.id === id);
  if (index < 0) return [];
  const target = battles.find((battle) => battle.id === id)!;
  return storyBattles.slice(0, index).flatMap((earlier) => {
    if (earlier.optional) return [];
    const battle = battles.find((b) => b.id === earlier.id)!;
    return isEliteFour(target) && isEliteFour(battle) ? [] : [earlier.id];
  });
}
