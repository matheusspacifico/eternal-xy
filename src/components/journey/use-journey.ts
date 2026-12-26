"use client";

import { chooseVariant } from "@/lib/battles/variant";
import type { JourneyBattle, JourneyChapter } from "@/lib/journey/journey-data";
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

/** The team to expect in a battle, whether it is certain yet, and the page about it. */
export function useVariant({ id, variants }: JourneyBattle) {
  const { state } = useGuide();
  const { variant, open } = chooseVariant(variants, state);
  const isKnown = open.length === 0;
  const href = `/battles/${id}` + (isKnown && variants.length > 1 ? `/${variant.id}` : "");
  return { variant, isKnown, href };
}

export function describeLevels([low, high]: [number, number]): string {
  return low === high ? `Level ${low}` : `Level ${low} to ${high}`;
}
