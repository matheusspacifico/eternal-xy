"use client";

import type { JourneyBattle, JourneyChapter, JourneyVariant } from "@/lib/journey/journey-data";
import { useGuide, type GuideState } from "@/lib/store/guide-store";

/** Your version of a rival battle, or the only version of any other. */
export function pickVariant(
  battle: JourneyBattle,
  { rival, starter }: Pick<GuideState, "rival" | "starter">,
): JourneyVariant {
  return (
    battle.variants.find(
      (variant) =>
        (!variant.rival || variant.rival === rival) &&
        (!variant.starter || variant.starter === starter),
    ) ?? battle.variants[0]!
  );
}

export function useJourney(chapters: JourneyChapter[]) {
  const { state, ready } = useGuide();
  const battles = chapters.flatMap((chapter) =>
    chapter.stops.flatMap((stop) =>
      stop.type === "battle" ? [{ battle: stop, chapter: chapter.number }] : [],
    ),
  );
  const beaten = new Set(state.beaten);
  const next = battles.find(({ battle }) => !battle.optional && !beaten.has(battle.id)) ?? null;
  return { state, ready, battles, beaten, next };
}

export function describeLevels([low, high]: [number, number]): string {
  return low === high ? `Level ${low}` : `Level ${low} to ${high}`;
}
