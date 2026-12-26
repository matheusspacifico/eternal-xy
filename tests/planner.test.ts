import { describe, expect, it } from "vitest";
import { GET } from "../src/app/team.json/route";
import { storyBattles } from "../src/lib/data/story-battles";
import { findPosition } from "../src/lib/store/progress";
import { battleGroups, battleOrder } from "../src/lib/team/planned-battles";
import { unpack, type PackedTeamData } from "../src/lib/team/team-data";

const data = unpack((await GET().json()) as PackedTeamData);
const movesOf = (id: string) => data.species.get(id)!.moves.map((move) => move.id);

describe("the planner's data", () => {
  it("lets a Pokémon keep the moves of its earlier stages", () => {
    expect(movesOf("arcanine")).toEqual(expect.arrayContaining(["outrage", "heat-wave"]));
    expect(movesOf("jolteon")).toContain("bite");
    expect(movesOf("growlithe")).not.toContain("extreme-speed");
  });

  it("offers formes that fight differently, with their own types and moves", () => {
    expect(data.species.get("rotom-wash")).toMatchObject({
      name: "Wash Rotom",
      types: ["Electric", "Water"],
      baseId: "rotom",
    });
    expect(movesOf("rotom-wash")).toContain("hydro-pump");
    expect(movesOf("meowstic-f")).toContain("extrasensory");
    expect(movesOf("meowstic-f")).not.toContain("misty-terrain");
    expect(data.species.has("aegislash-blade")).toBe(false);
    expect(data.species.has("gyarados-mega")).toBe(false);
  });

  it("knows how often moves hit and what is special about them", () => {
    expect(data.moves.get("rock-blast")!.hits).toEqual([2, 5]);
    expect(data.moves.get("sludge-bomb")!.traits).toEqual(["ball"]);
  });
});

describe("the battle menu", () => {
  const planned = battleGroups.flatMap(({ battles }) => battles);

  it("has every battle once, each under a name of its own", () => {
    expect(planned).toHaveLength(battleOrder.length);
    expect(new Set(planned.map(({ id }) => id)).size).toBe(battleOrder.length);
    expect(new Set(planned.map(({ label }) => label)).size).toBe(battleOrder.length);
    expect(battleGroups.map(({ label }) => label).slice(-3)).toEqual([
      "Chapter 9: The Pokémon League",
      "Battle Chateau",
      "After the credits",
    ]);
  });

  it("only uses moves the planner's data has", () => {
    const parties = planned.flatMap(({ variants }) => variants.map(({ party }) => party));
    const used = parties.flatMap((party) => party.flatMap(({ moves }) => moves));
    expect(used.filter((id) => !data.moves.has(id))).toEqual([]);
  });

  it("goes on after the credits, and only then to the Chateau", () => {
    const story = storyBattles.map(({ id }) => id);
    expect(findPosition(battleOrder, story).next).toBe("rival-kiloude");
  });
});
