import { describe, expect, it } from "vitest";
import { moves } from "../src/lib/data";
import { learnersOf } from "../src/lib/data/learners";

const byLevel = (move: string) =>
  learnersOf(move).byLevel.map(({ species, level }) => `${species.id} ${level}`);

describe("learners of a move", () => {
  it("lists a forme under its own name when its base form never learns the move", () => {
    expect(byLevel("freeze-shock")).toEqual(["kyurem-black 50"]);
    expect(byLevel("extrasensory")).toContain("meowstic-f 35");
    expect(byLevel("extrasensory").join()).not.toContain("meowstic 35");
    expect(learnersOf("earthquake").byMachine.map(({ id }) => id)).toContain("wormadam-sandy");
  });

  it("lists a forme only for what its base form doesn't learn at the same level", () => {
    expect(byLevel("kings-shield")).toEqual(["aegislash 52"]);
    expect(learnersOf("kings-shield").byReminder).toEqual([]);
    expect(byLevel("discharge").filter((entry) => entry.startsWith("rotom"))).toHaveLength(1);
  });

  it("leaves Mega Evolutions out", () => {
    for (const { id } of moves) {
      const learners = learnersOf(id);
      const byLevelling = [...learners.byLevel, ...learners.byReminder];
      const all = [...byLevelling.map(({ species }) => species), ...learners.byMachine];
      expect(all.filter(({ megaStone }) => megaStone)).toEqual([]);
    }
  });

  it("keeps a forme next to its base form", () => {
    const users = learnersOf("sucker-punch").byMachine.map(({ num }) => num);
    expect(users).toEqual([...users].sort((a, b) => a - b));
  });

  it("leaves no move without a learner", () => {
    const orphans = moves.filter(({ id }) => {
      const { byLevel, byReminder, byMachine } = learnersOf(id);
      return byLevel.length + byReminder.length + byMachine.length === 0;
    });
    expect(orphans.map(({ id }) => id)).toEqual([]);
  });
});
