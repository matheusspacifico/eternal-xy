import type { MouseEvent } from "react";

let movedAt = -Infinity;

/** Call when a press changes the page so that something else ends up under your finger. */
export function noteMove() {
  movedAt = performance.now();
}

/** Whether this is the second tap of a double tap, which lands on whatever has moved there. */
export const isDoubleTap = (event: MouseEvent) => event.timeStamp - movedAt <= 500;

/** Drops the second tap of a double tap, so that it can't press whatever has moved there. */
export function dropDoubleTap(event: MouseEvent) {
  if (!isDoubleTap(event)) return;
  event.preventDefault();
  event.stopPropagation();
}
