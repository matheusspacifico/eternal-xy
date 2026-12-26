"use client";

import type { JourneyChapter } from "@/lib/journey/journey-data";
import { useGuide } from "@/lib/store/guide-store";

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
