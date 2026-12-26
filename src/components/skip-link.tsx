"use client";

import { focusPlace } from "@/lib/focus";

/** Moves focus instead of following the address, which would leave an extra step for Back. */
export function SkipLink() {
  const skip = (event: React.MouseEvent) => {
    event.preventDefault();
    const main = document.getElementById("main")!;
    main.scrollIntoView();
    focusPlace(main);
  };

  return (
    <a
      href="#main"
      onClick={skip}
      className="sr-only z-50 rounded-md bg-ink text-ground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-2"
    >
      Skip to content
    </a>
  );
}
