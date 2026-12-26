import { describe, expect, it } from "vitest";
import {
  advantage,
  bestHit,
  coverageGaps,
  exchange,
  sharedWeaknesses,
  type Fighter,
  type TeamMove,
} from "../src/lib/game/team";
import type { TypeName } from "../src/lib/game/type-chart";

const move = (name: string, type: TypeName, power: number | null = 80): TeamMove => ({
  id: name.toLowerCase().replaceAll(" ", "-"),
  name,
  type,
  category: power === 0 ? "Status" : "Physical",
  power,
});
const fighter = (name: string, types: TypeName[], moves: TeamMove[], extra = {}): Fighter => ({
  name,
  sprite: 1,
  types,
  moves,
  ...extra,
});

const talonflame = fighter(
  "Talonflame",
  ["Fire", "Flying"],
  [move("Acrobatics", "Flying", 55), move("Flare Blitz", "Fire", 120), move("Roost", "Flying", 0)],
);
const breloom = fighter(
  "Breloom",
  ["Grass", "Fighting"],
  [move("Seed Bomb", "Grass"), move("Rock Tomb", "Rock", 60)],
);

describe("team matchups", () => {
  it("weighs power against effectiveness when picking a move", () => {
    // Flare Blitz: 120 × 2 beats Acrobatics: 55 × 4.
    expect(bestHit(talonflame, breloom)?.move.name).toBe("Flare Blitz");
  });

  it("never suggests a status move", () => {
    const wall = fighter("Wall", ["Normal"], [move("Recover", "Normal", 0)]);
    expect(bestHit(wall, breloom)).toBeNull();
  });

  it("spots a four-times weakness coming the other way", () => {
    const { takes } = exchange(talonflame, breloom);
    expect(takes?.move.name).toBe("Rock Tomb");
    expect(takes?.matchup.multiplier).toBe(4);
    expect(advantage(exchange(talonflame, breloom))).toBeLessThan(0);
  });

  it("respects the opponent's ability", () => {
    const digger = fighter("Digger", ["Ground"], [move("Earthquake", "Ground", 100)]);
    const floater = fighter("Floater", ["Electric"], [], { ability: "levitate" });
    expect(bestHit(digger, floater)?.matchup.multiplier).toBe(0);
  });

  it("finds weaknesses the team shares and nobody covers", () => {
    const team = [talonflame, fighter("Moltres", ["Fire", "Flying"], []), breloom];
    expect(sharedWeaknesses(team)[0]).toEqual({ type: "Rock", weak: [0, 1], resist: [2] });
  });

  it("lists types the team can't hit hard", () => {
    const gaps = coverageGaps([talonflame]);
    expect(gaps).toContain("Water");
    expect(gaps).not.toContain("Grass");
  });
});
