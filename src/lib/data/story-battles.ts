import "server-only";

import { battles } from "@/lib/data";
import type { StoryBattle } from "@/lib/store/progress";

/** The battles that make up the journey, in order. Chateau rematches and post-game are extra. */
export const storyBattles: StoryBattle[] = battles
  .filter((battle) => battle.group !== "chateau" && battle.group !== "postgame")
  .map(({ id, chapter, optional }) => ({ id, chapter, optional: optional ?? false }));
