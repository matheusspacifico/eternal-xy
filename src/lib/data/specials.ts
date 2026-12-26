import "server-only";

import specialsJson from "@/data/specials.json";
import type { SpecialEncounter } from "@/lib/game/model";

/** Starters, gifts, trades, fossils, one-time battles and ambushes: everything that isn't a wild table. */
export const specials = specialsJson as SpecialEncounter[];

export function specialsFor(id: string): SpecialEncounter[] {
  return specials.filter((special) => special.species === id);
}
