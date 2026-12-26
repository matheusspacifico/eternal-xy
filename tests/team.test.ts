import { describe, expect, it } from "vitest";
import movesJson from "../src/data/moves.json";
import type { Move } from "../src/lib/game/model";
import {
  advantage,
  bestAnswer,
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
const gameMoves = new Map((movesJson as unknown as Move[]).map((move) => [move.id, move]));
const known = (...ids: string[]) => ids.map((id) => gameMoves.get(id)!);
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
  { item: "leftovers" },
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

  it("counts the weather their team brings, in both directions", () => {
    const ninetales = fighter("Ninetales", ["Fire"], known("heat-wave"), { weather: "sun" });
    const blastoise = fighter("Blastoise", ["Water"], known("surf"));
    const { deals, takes } = exchange(blastoise, ninetales);
    expect(deals?.matchup).toEqual({ type: "Water", multiplier: 1, because: "Sun" });
    expect(takes?.matchup).toEqual({ type: "Fire", multiplier: 0.75, because: "Sun" });
  });

  it("counts every strike of a multi-hit move", () => {
    const heracross = fighter(
      "Mega Heracross",
      ["Bug", "Fighting"],
      known("rock-blast", "close-combat"),
    );
    const dragonite = fighter("Dragonite", ["Dragon", "Flying"], []);
    expect(bestHit({ ...heracross, ability: "skill-link" }, dragonite)?.move.name).toBe(
      "Rock Blast",
    );
  });

  it("falls back on a move with a catch only when nothing else does damage", () => {
    const golem = fighter("Golem", ["Rock", "Ground"], known("explosion", "rock-slide"));
    const hypno = fighter("Hypno", ["Psychic"], known("dream-eater", "psychic"));
    const surskit = fighter("Surskit", ["Bug", "Water"], []);
    expect(bestHit(golem, surskit)?.move.name).toBe("Rock Slide");
    expect(bestHit(hypno, breloom)?.move.name).toBe("Psychic");
    const sleepy = fighter("Hypno", ["Psychic"], known("dream-eater", "toxic"));
    expect(bestHit(sleepy, breloom)?.move.name).toBe("Dream Eater");
  });

  it("marks your two-turn moves down, but not a boss's", () => {
    const chandelure = fighter("Chandelure", ["Ghost", "Fire"], known("shadow-ball", "solar-beam"));
    const blastoise = fighter("Blastoise", ["Water"], known("surf"));
    expect(exchange(chandelure, blastoise).deals?.move.name).toBe("Shadow Ball");
    expect(exchange(blastoise, chandelure).takes?.move.name).toBe("Solar Beam");
  });

  it("leaves Hidden Power out, because its type is anyone's guess", () => {
    const jolteon = fighter("Jolteon", ["Electric"], known("hidden-power"));
    expect(bestHit(jolteon, breloom)).toBeNull();
    expect(coverageGaps([jolteon])).toHaveLength(18);
  });

  it("sends in whoever comes out ahead, with a move that works on its own", () => {
    const machoke = fighter("Machoke", ["Fighting"], known("karate-chop"));
    const sleepy = fighter("Hypno", ["Psychic"], known("dream-eater"));
    const pidgeot = fighter("Pidgeot", ["Normal", "Flying"], known("wing-attack"));
    const against = (...team: Fighter[]) => bestAnswer(team.map((mine) => exchange(mine, machoke)));
    expect(against(breloom, pidgeot)).toBe(1);
    expect(against(sleepy, breloom)).toBe(1);
    expect(against(sleepy)).toBe(0);
    expect(against(fighter("Wall", ["Normal"], known("recover")))).toBeUndefined();
  });

  it("finds weaknesses the team shares and nobody covers", () => {
    const team = [talonflame, fighter("Moltres", ["Fire", "Flying"], []), breloom];
    expect(sharedWeaknesses(team)[0]).toEqual({ type: "Rock", weak: [0, 1], resist: [2] });
    const covered = sharedWeaknesses([...team, fighter("Machoke", ["Fighting"], [])]);
    expect(covered.map(({ type }) => type)).not.toContain("Rock");
  });

  it("lists types the team can't hit hard", () => {
    const gaps = coverageGaps([talonflame]);
    expect(gaps).toContain("Water");
    expect(gaps).not.toContain("Grass");
  });

  it("doesn't take fixed damage for coverage", () => {
    const blissey = fighter("Blissey", ["Normal"], known("seismic-toss", "counter"));
    expect(coverageGaps([blissey])).toHaveLength(18);
  });
});
