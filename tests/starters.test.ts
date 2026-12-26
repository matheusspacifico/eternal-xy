import { describe, expect, it } from "vitest";
import { startersToMeet } from "../src/lib/battles/starters";
import { battlesWith, getBattle, getSpecies, species } from "../src/lib/data";

describe("starters that decide a team", () => {
  it("names the starters that bring a Pokémon into a battle", () => {
    const tower = getBattle("rival-tower");
    expect(startersToMeet(tower, "delphox")).toEqual(["Chespin"]);
    expect(startersToMeet(tower, "meowstic")).toEqual([]);
    expect(startersToMeet(getBattle("shauna-2"), "rapidash")).toEqual(["Chespin", "Fennekin"]);
  });

  it("never depends on who the rival is", () => {
    for (const { id } of species.filter((s) => !s.baseId)) {
      for (const { battle } of battlesWith(id)) {
        const starters = startersToMeet(battle, id);
        if (starters.length === 0) continue;
        for (const { starter, party } of battle.variants) {
          const there = party.some((m) => (getSpecies(m.species).baseId ?? m.species) === id);
          expect(there, `${id} in ${battle.id}`).toBe(starters.includes(getSpecies(starter!).name));
        }
      }
    }
  });
});
