import "server-only";

import { opponentsOf } from "@/lib/battles/opponents";
import { battles } from "@/lib/data";
import { battleForm } from "@/lib/game/battle-analysis";
import { CHAPTERS, chapterLabel, POSTGAME } from "@/lib/game/chapters";
import type { Battle, Rival, Starter } from "@/lib/game/model";
import type { Fighter } from "@/lib/game/team";
import type { StoryBattle } from "@/lib/store/progress";

/** An opponent as the page sends it. Its moves are ids, because team.json has the rest. */
export type PlannedOpponent = Omit<Fighter, "moves"> & { moves: string[] };

export interface PlannedBattle {
  id: string;
  label: string;
  variants: {
    id: string;
    rival: Rival | null;
    starter: Starter | null;
    party: PlannedOpponent[];
  }[];
}

export interface BattleGroup {
  label: string;
  battles: PlannedBattle[];
}

/** Every battle, under the headings the Battles page uses. */
export const battleGroups: BattleGroup[] = [
  ...CHAPTERS.map(({ number, title }) => ({
    label: `${chapterLabel(number)}: ${title}`,
    battles: planChapter(number),
  })),
  { label: "Battle Chateau", battles: battles.filter(isChateau).map(plan) },
  { label: chapterLabel(POSTGAME), battles: planChapter(POSTGAME) },
];

/** The order you meet them in, for working out which one is next: the story, then the extras. */
export const battleOrder: StoryBattle[] = battles.map(({ id, chapter, optional }) => ({
  id,
  chapter,
  optional: optional ?? false,
}));

function isChateau({ group }: Battle): boolean {
  return group === "chateau";
}

function planChapter(chapter: number): PlannedBattle[] {
  return battles.filter((battle) => battle.chapter === chapter && !isChateau(battle)).map(plan);
}

function plan({ id, name, role, place, format, variants }: Battle): PlannedBattle {
  // "Battle Chateau, first team" and the like tell apart the battles against one trainer.
  const detail = role.split(", ")[1];
  return {
    id,
    label: [name, detail, place].filter(Boolean).join(", "),
    variants: variants.map(({ id, rival, starter, party }) => ({
      id,
      rival,
      starter,
      party: opponentsOf(party, format).map((opponent) => {
        const { name, sprite } = opponent.mega ?? opponent.species;
        return { ...battleForm(opponent), name, sprite, moves: opponent.member.moves };
      }),
    })),
  };
}
