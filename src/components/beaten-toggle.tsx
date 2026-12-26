"use client";

import { cn } from "@/lib/cn";
import { updateGuide, useGuide } from "@/lib/store/guide-store";

interface BeatenToggleProps {
  battleId: string;
  name: string;
  /** Battles you must have won to get here. Ticking this one off ticks those off too. */
  implies: string[];
  className?: string;
}

/** Adds a win and everything it implies, or takes back just that win. */
export function toggleWin(beaten: string[], id: string, implies: string[]): string[] {
  return beaten.includes(id)
    ? beaten.filter((other) => other !== id)
    : [...new Set([...beaten, ...implies, id])];
}

/** Marks a battle as won, which is what moves you along the journey. */
export function BeatenToggle({ battleId, name, implies, className }: BeatenToggleProps) {
  const { state, ready } = useGuide();
  const beaten = state.beaten.includes(battleId);

  return (
    <button
      type="button"
      aria-pressed={beaten}
      disabled={!ready}
      onClick={() =>
        updateGuide((guide) => ({ ...guide, beaten: toggleWin(guide.beaten, battleId, implies) }))
      }
      className={cn(
        "inline-flex min-h-10 items-center gap-2 rounded-md px-3 font-bold ring-2 ring-inset",
        beaten ? "bg-ink text-ground ring-ink" : "bg-panel ring-line hover:ring-link",
        className,
      )}
    >
      <CheckIcon checked={beaten} />
      {beaten ? "Beaten" : "Mark as beaten"}
      <span className="sr-only">: {name}</span>
    </button>
  );
}

export function CheckIcon({ checked }: { checked: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="size-5 shrink-0 fill-none stroke-current"
    >
      <circle cx="10" cy="10" r="8" strokeWidth="2" />
      {checked && (
        <path
          d="m6.200 10.300 2.600 2.600 5-5.400"
          strokeWidth="2.500"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
