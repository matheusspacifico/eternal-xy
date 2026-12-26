import { describe, expect, it } from "vitest";
import { GET } from "../src/app/team.json/route";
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
