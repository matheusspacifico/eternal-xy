"use client";

import { useRef, useState, type MouseEvent } from "react";
import { cn } from "@/lib/cn";
import { updateGuide, useGuide } from "@/lib/store/guide-store";
import { toggleWin } from "@/lib/store/progress";

interface BeatenToggleProps {
  battleId: string;
  name: string;
  /** Battles you must have won to get here. Ticking this one off ticks those off too. */
  implies: string[];
  className?: string;
}

/** What one press of the button did to the list of wins. */
interface Change {
  battleId: string;
  before: string[];
  after: string[];
}

let lastPress = -Infinity;

/**
 * Drops a second tap within half a second of a tick. For the journey, where a tick moves everything
 * along and puts another battle or a link under your finger.
 */
export function dropDoubleTap(event: MouseEvent) {
  if (event.timeStamp - lastPress > 500) return;
  event.preventDefault();
  event.stopPropagation();
}

/** Marks a battle as won, which is what moves you along the journey. */
export function BeatenToggle({ battleId, name, implies, className }: BeatenToggleProps) {
  const { state, ready } = useGuide();
  const button = useRef<HTMLButtonElement>(null);
  const [change, setChange] = useState<Change | null>(null);

  const beaten = state.beaten.includes(battleId);
  // The list this button's last press replaced, for as long as nothing else has changed it.
  const before =
    change?.battleId === battleId && change.after === state.beaten ? change.before : null;
  const alsoMarked = beaten && before ? state.beaten.length - before.length - 1 : 0;

  const press = ({ timeStamp }: MouseEvent) => {
    lastPress = timeStamp;
    const after = before ?? toggleWin(state.beaten, battleId, implies);
    updateGuide((guide) => ({ ...guide, beaten: after }));
    setChange({ battleId, before: state.beaten, after });
  };

  const undo = (event: MouseEvent) => {
    press(event);
    button.current?.focus();
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
      <button
        ref={button}
        type="button"
        aria-pressed={beaten}
        disabled={!ready}
        onClick={press}
        // The same width either way: in a long list, ticks far above must not move this button.
        className={cn(
          "inline-flex min-h-10 min-w-40 items-center justify-center gap-2 rounded-md px-3 font-bold ring-2 ring-inset",
          beaten ? "bg-ink text-ground ring-ink" : "bg-panel ring-line hover:ring-link",
        )}
      >
        <CheckIcon checked={beaten} />
        {beaten ? "Beaten" : "Mark as beaten"}
        <span className="sr-only">: {name}</span>
      </button>
      {/* Always there, so screen readers notice the text arriving, but out of the layout until then. */}
      <p role="status" className="text-sm text-muted empty:absolute">
        {alsoMarked > 0 && (
          <>
            Also marked the {alsoMarked === 1 ? "battle" : `${alsoMarked} battles`} before it.{" "}
            <button type="button" onClick={undo} className="link py-1 font-bold">
              Undo
            </button>
          </>
        )}
      </p>
    </div>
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
