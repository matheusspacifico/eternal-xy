import "server-only";

import { baseSpecies, getLearnset, machineByMove } from "@/lib/data";
import type { Species } from "@/lib/game/model";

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

export function learnersOf(moveId: string): Learners {
  const machine = machineByMove.get(moveId);
  const byLevel: LevelLearner[] = [];
  const byReminder: LevelLearner[] = [];
  const byMachine: Species[] = [];

  for (const species of baseSpecies) {
    const { levelUp, machines } = getLearnset(species.id);
    const entries = levelUp.filter((entry) => entry.move === moveId);
    const natural = entries.filter((entry) => entry.level > 1);
    const added = entries.some((entry) => entry.added);
    if (natural.length > 0) {
      byLevel.push({ species, level: Math.min(...natural.map((entry) => entry.level)), added });
    } else if (entries.length > 0) {
      byReminder.push({ species, level: 1, added });
    }
    if (machine && machines.includes(machine)) byMachine.push(species);
  }
  byLevel.sort((a, b) => a.level - b.level || a.species.num - b.species.num);
  return { byLevel, byReminder, byMachine };
}
