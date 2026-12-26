import { describe, expect, it } from "vitest";
import { getLearnset } from "../src/lib/data";
import { formesWithOwnMoves } from "../src/lib/data/forme-moves";

describe("formes with moves of their own", () => {
  const ids = (id: string) => formesWithOwnMoves(id).map((group) => group.map((f) => f.id));

  it("finds female Meowstic, who learns Extrasensory", () => {
    expect(ids("meowstic")).toEqual([["meowstic-f"]]);
    const learns = (id: string) => getLearnset(id).levelUp.some((m) => m.move === "extrasensory");
    expect([learns("meowstic"), learns("meowstic-f")]).toEqual([false, true]);
  });

  it("keeps formes with the same list together", () => {
    expect(ids("gourgeist")).toEqual([["gourgeist-small", "gourgeist-large", "gourgeist-super"]]);
  });

  it("ignores forms that only last for a battle, and lists that differ only in order", () => {
    expect(ids("charizard")).toEqual([]);
    expect(ids("aegislash")).toEqual([]);
    expect(ids("rotom")).toEqual([]);
  });
});
