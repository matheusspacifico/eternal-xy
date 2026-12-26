import { describe, expect, it } from "vitest";
import { impliedWins, storyBattles } from "../src/lib/data/story-battles";
import { findPosition, pressBattle, toggleWin, winUpTo } from "../src/lib/store/progress";

const journey = storyBattles.map(({ id }) => ({ id, implies: impliedWins(id) }));
const toggle = (beaten: string[], id: string) => toggleWin(beaten, id, impliedWins(id));
const nextAfter = (beaten: string[]) => findPosition(storyBattles, beaten).next;

describe("where you are", () => {
  it("is the first battle you can't skip", () => {
    expect(findPosition(storyBattles, [])).toEqual({ next: "shauna-1", chapter: 1 });
    expect(nextAfter(["shauna-1", "sycamore-1"])).toBe("viola");
    expect(nextAfter(toggle([], "aliana-2"))).toBe("mable-2");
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
    const beaten = toggle(["shauna-1"], "mable-2");
    expect(beaten).toEqual(expect.arrayContaining(["viola", "aliana-2", "mable-2"]));
    expect(beaten).not.toContain("celosia-2");
    expect(new Set(beaten).size).toBe(beaten.length);
  });

  it("takes back only that battle", () => {
    expect(toggle(["shauna-1", "viola"], "shauna-1")).toEqual(["viola"]);
  });

  it("says nothing about the rest of the Elite Four until you beat the Champion", () => {
    expect(toggle([], "drasna")).not.toContain("malva");
    expect(toggle([], "diantha")).toEqual(
      expect.arrayContaining(["malva", "siebold", "drasna", "wikstrom"]),
    );
  });
});

describe("pressing a battle's button", () => {
  const wulfric = impliedWins("wulfric");

  it("says how many earlier battles it marked", () => {
    const { after, alsoMarked } = pressBattle(["shauna-1", "viola"], "wulfric", wulfric, null);
    expect(alsoMarked).toBe(wulfric.length - 2);
    expect(after).toHaveLength(wulfric.length + 1);
    expect(pressBattle(after, "wulfric", wulfric, null).alsoMarked).toBe(0);
  });

  it("puts back exactly what was there when pressed again straight after", () => {
    const before = ["viola", "viola-chateau-1", "shauna-1"];
    const tick = pressBattle(before, "wulfric", wulfric, null);
    expect(pressBattle(tick.after, "wulfric", wulfric, tick).after).toBe(before);

    const untick = pressBattle(["grant"], "grant", impliedWins("grant"), null);
    expect(untick.after).toEqual([]);
    expect(pressBattle(untick.after, "grant", impliedWins("grant"), untick).after).toEqual([
      "grant",
    ]);
  });

  it("takes back only that battle once something else has changed", () => {
    const tick = pressBattle([], "viola", ["shauna-1"], null);
    const later = [...tick.after, "malva-looker"];
    expect(pressBattle(later, "viola", ["shauna-1"], tick).after).toEqual([
      "shauna-1",
      "malva-looker",
    ]);
  });

  it("doesn't take back one battle when you press another", () => {
    const tick = pressBattle([], "shauna-1", [], null);
    expect(pressBattle(tick.after, "viola", ["shauna-1"], tick).after).toEqual([
      "shauna-1",
      "viola",
    ]);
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
