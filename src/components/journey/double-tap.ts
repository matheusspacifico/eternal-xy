import type { MouseEvent } from "react";

let movedAt = -Infinity;

/** Call when a press moves the journey along, which puts something else under your finger. */
export function noteMove() {
  movedAt = performance.now();
}

/** Drops the second tap of a double tap, so that it can't press whatever has moved there. */
export function dropDoubleTap(event: MouseEvent) {
  if (event.timeStamp - movedAt > 500) return;
  event.preventDefault();
  event.stopPropagation();
}
