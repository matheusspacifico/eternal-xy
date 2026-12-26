import "server-only";

import { battles, getLearnset, machineByMove, species } from "@/lib/data";
import type { LevelUpMove, Species } from "@/lib/game/model";

export interface LevelLearner {
  species: Species;
  level: number;
  added: boolean;
}

export interface Learners {
  /** Learns it by levelling up, lowest level first. */
  byLevel: LevelLearner[];
  /** Only has it at level 1, so it takes a Move Reminder. */
  byReminder: LevelLearner[];
  byMachine: Species[];
}

/** Formes come right after their base form. Mega Evolutions last one battle and learn nothing. */
const learners = species.filter(({ megaStone }) => !megaStone).sort((a, b) => a.num - b.num);

/** A forme counts for what its base form doesn't learn at the same level. */
function levelEntries({ id, baseId }: Species, moveId: string): LevelUpMove[] {
  const entries = getLearnset(id).levelUp.filter(({ move }) => move === moveId);
  if (!baseId) return entries;
  const known = getLearnset(baseId).levelUp.filter(({ move }) => move === moveId);
  return entries.filter(({ level }) => !known.some((entry) => entry.level === level));
}

function usesMachine({ id, baseId }: Species, machine: string): boolean {
  const uses = (speciesId: string) => getLearnset(speciesId).machines.includes(machine);
  return uses(id) && !(baseId && uses(baseId));
}

export function learnersOf(moveId: string): Learners {
  const machine = machineByMove.get(moveId);
  const byLevel: LevelLearner[] = [];
  const byReminder: LevelLearner[] = [];

  for (const learner of learners) {
    const entries = levelEntries(learner, moveId);
    const natural = entries.filter((entry) => entry.level > 1);
    const added = entries.some((entry) => entry.added);
    if (natural.length > 0) {
      const level = Math.min(...natural.map((entry) => entry.level));
      byLevel.push({ species: learner, level, added });
    } else if (entries.length > 0) {
      byReminder.push({ species: learner, level: 1, added });
    }
  }
  byLevel.sort((a, b) => a.level - b.level || a.species.num - b.species.num);
  return {
    byLevel,
    byReminder,
    byMachine: machine ? learners.filter((learner) => usesMachine(learner, machine)) : [],
  };
}

export function isUsedByOpponent(moveId: string): boolean {
  return battles.some(({ variants }) =>
    variants.some(({ party }) => party.some(({ moves }) => moves.includes(moveId))),
  );
}
