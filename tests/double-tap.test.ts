import type { MouseEvent } from "react";
import { expect, it, vi } from "vitest";
import { dropDoubleTap, noteMove } from "../src/components/journey/double-tap";

function isDropped(timeStamp: number): boolean {
  const event = { timeStamp, preventDefault: vi.fn(), stopPropagation: vi.fn() };
  dropDoubleTap(event as unknown as MouseEvent);
  return event.stopPropagation.mock.calls.length > 0;
}

it("drops taps for half a second after the journey moved on", () => {
  expect(isDropped(900)).toBe(false);
  vi.spyOn(performance, "now").mockReturnValue(1000);
  noteMove();
  expect([1120, 1499, 1600].map(isDropped)).toEqual([true, true, false]);
});
