import "server-only";

import { getSpecies } from "@/lib/data";
import type { Battle } from "@/lib/game/model";

/**
 * What you must have started with to meet a Pokémon in a battle, by name. Empty when it is there
 * whatever you chose. Who your rival is never decides it: a test makes sure of that.
 */
export function startersToMeet(battle: Battle, speciesId: string): string[] {
  const versions = battle.variants.filter(({ party }) =>
    party.some(({ species }) => (getSpecies(species).baseId ?? species) === speciesId),
  );
  if (versions.length === battle.variants.length) return [];
  return [...new Set(versions.map(({ starter }) => getSpecies(starter!).name))];
}
