import { describe, expect, it } from "vitest";
import { impliedWins, storyBattles } from "../src/lib/data/story-battles";
import { findPosition, toggleWin, winUpTo } from "../src/lib/store/progress";

const journey = storyBattles.map(({ id }) => ({ id, implies: impliedWins(id) }));
const press = (beaten: string[], id: string) => toggleWin(beaten, id, impliedWins(id));
const nextAfter = (beaten: string[]) => findPosition(storyBattles, beaten).next;

describe("where you are", () => {
  it("is the first battle you can't skip", () => {
    expect(findPosition(storyBattles, [])).toEqual({ next: "shauna-1", chapter: 1 });
    expect(nextAfter(["shauna-1", "sycamore-1"])).toBe("viola");
    expect(nextAfter(press([], "aliana-2"))).toBe("mable-2");
  });

  it("ignores wins the guide doesn't know", () => {
    expect(nextAfter(["shauna-1", "brock"])).toBe("viola");
  });

  it("is the last chapter once everything is won", () => {
    const all = storyBattles.map(({ id }) => id);
    expect(findPosition(storyBattles, all)).toEqual({ next: null, chapter: 9 });
  });
});

describe("marking a battle as beaten", () => {
  it("also marks the ones you had to win first, but no optional ones", () => {
    const beaten = press(["shauna-1"], "mable-2");
    expect(beaten).toEqual(expect.arrayContaining(["viola", "aliana-2", "mable-2"]));
    expect(beaten).not.toContain("celosia-2");
    expect(new Set(beaten).size).toBe(beaten.length);
  });

  it("takes back only that battle", () => {
    expect(press(["shauna-1", "viola"], "shauna-1")).toEqual(["viola"]);
  });

  it("says nothing about the rest of the Elite Four until you beat the Champion", () => {
    expect(press([], "drasna")).not.toContain("malva");
    expect(press([], "diantha")).toEqual(
      expect.arrayContaining(["malva", "siebold", "drasna", "wikstrom"]),
    );
  });
});

describe("choosing the last battle you won", () => {
  const choose = (beaten: string[], last: string) => winUpTo(beaten, journey, last);

  it("fills in the way there", () => {
    expect(choose([], "viola")).toEqual(["shauna-1", "viola"]);
  });

  it("keeps Battle Chateau, post-game and earlier optional wins", () => {
    const extras = ["viola-chateau-1", "malva-looker", "celosia-2"];
    expect(choose(extras, "mable-2")).toEqual(expect.arrayContaining(extras));
  });

  it("takes back what comes later", () => {
    expect(choose(["shauna-1", "viola", "sycamore-1", "celosia-2"], "viola")).toEqual([
      "shauna-1",
      "viola",
    ]);
  });

  it("clears only the journey for none yet", () => {
    expect(choose(["shauna-1", "celosia-2", "viola-chateau-1", "malva-looker"], "")).toEqual([
      "viola-chateau-1",
      "malva-looker",
    ]);
  });
});
