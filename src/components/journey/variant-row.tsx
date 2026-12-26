"use client";

import { BattleRow } from "@/components/journey/battle-row";
import { useVariant } from "@/components/journey/use-journey";
import type { JourneyBattle } from "@/lib/journey/journey-data";

/** The row of a battle whose team depends on your choices, which only the browser knows. */
export function VariantRow({ battle }: { battle: JourneyBattle }) {
  const team = useVariant(battle);
  return <BattleRow battle={battle} {...team} />;
}
