"use client";

import { cn } from "@/lib/cn";
import { toggle, updateGuide, useGuide } from "@/lib/store/guide-store";

interface CaughtToggleProps {
  speciesId: string;
  name: string;
  /** Says what the ball means beside it, where there is room. */
  labelled?: boolean;
}

/** A Poké Ball that fills in once you have caught the Pokémon. */
export function CaughtToggle({ speciesId, name, labelled = false }: CaughtToggleProps) {
  const { state, ready } = useGuide();
  const caught = state.caught.includes(speciesId);

  return (
    <button
      type="button"
      aria-pressed={caught}
      aria-label={labelled ? undefined : `${name} caught`}
      title={caught ? "Caught. Tap to undo." : "Mark as caught"}
      disabled={!ready}
      onClick={() =>
        updateGuide((guide) => ({ ...guide, caught: toggle(guide.caught, speciesId) }))
      }
      className={cn(
        "shrink-0 place-items-center hover:bg-sunken",
        labelled
          ? "flex min-h-10 items-center gap-2 rounded-md px-2 font-bold"
          : "grid size-10 rounded-full",
      )}
    >
      <BallIcon filled={caught} />
      {labelled && (
        <span>
          {caught ? "Caught" : "Mark as caught"}
          <span className="sr-only">: {name}</span>
        </span>
      )}
    </button>
  );
}

export function BallIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-6", className)}>
      <circle cx="12" cy="12" r="9.5" fill={filled ? "#ffffff" : "none"} />
      {filled && <path d="M2.500 12a9.500 9.500 0 0 1 19 0Z" fill="var(--sign-town-rim)" />}
      <g fill="none" stroke={filled ? "#13202f" : "var(--muted)"} strokeWidth="2">
        <circle cx="12" cy="12" r="9.500" />
        <path d="M2.500 12h6.300M15.200 12h6.300" />
        <circle cx="12" cy="12" r="3.200" fill={filled ? "#ffffff" : "none"} />
      </g>
    </svg>
  );
}
