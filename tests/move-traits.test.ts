import { describe, expect, it } from "vitest";
import movesJson from "../src/data/moves.json";
import type { Move } from "../src/lib/game/model";
import { dependability, expectedHits } from "../src/lib/game/move-traits";

const moves = new Map((movesJson as unknown as Move[]).map((move) => [move.id, move]));

describe("move traits", () => {
  it("counts every strike of a move that hits more than once", () => {
    expect(expectedHits(moves.get("rock-blast")!)).toBe(3);
    expect(expectedHits(moves.get("rock-blast")!, "skill-link")).toBe(5);
    expect(expectedHits(moves.get("bonemerang")!, "skill-link")).toBe(2);
    expect(expectedHits(moves.get("earthquake")!)).toBe(1);
  });

  it("knows what Bulletproof and Soundproof stop, and what ignores the chart", () => {
    expect(moves.get("sludge-bomb")!.traits).toEqual(["ball"]);
    expect(moves.get("hyper-voice")!.traits).toEqual(["sound"]);
    expect(moves.get("seismic-toss")!.traits).toEqual(["fixed"]);
    expect(moves.get("earthquake")!.traits).toBeUndefined();
  });

  it("trusts plain attacks over ones with a catch", () => {
    expect(dependability("earthquake")).toBe(1);
    expect(dependability("hyper-beam")).toBeLessThan(1);
    expect(dependability("dream-eater")).toBeLessThan(dependability("hyper-beam"));
  });
});
