import { Dex } from "@pkmn/dex";
import { describe, expect, it } from "vitest";
import { effectiveness, TYPES } from "../src/lib/game/type-chart";

const gen6 = Dex.forGen(6);

describe("type chart", () => {
  it("matches the Gen 6 data set for all 324 pairs", () => {
    // damageTaken codes: 0 neutral, 1 weak, 2 resists, 3 immune.
    const code = { 0: 1, 1: 2, 2: 0.5, 3: 0 } as const;
    for (const defending of TYPES) {
      const taken = gen6.types.get(defending).damageTaken;
      for (const attacking of TYPES) {
        expect(
          effectiveness(attacking, [defending]),
          `${attacking} against ${defending}`,
        ).toBe(code[taken[attacking] as 0 | 1 | 2 | 3]);
      }
    }
  });

  it("multiplies across two types", () => {
    expect(effectiveness("Ice", ["Dragon", "Flying"])).toBe(4);
    expect(effectiveness("Grass", ["Fire", "Flying"])).toBe(0.25);
    expect(effectiveness("Ground", ["Electric", "Flying"])).toBe(0);
  });
});
