import { describe, expect, it } from "vitest";
import picksJson from "../src/data/picks.json";
import storyJson from "../src/data/story.json";
import {
  evolutionInto,
  getBattle,
  getLearnset,
  getSpecies,
  machineByMove,
  wildLocations,
} from "../src/lib/data";
import { getItem } from "../src/lib/data/items";
import { specials } from "../src/lib/data/specials";
import { gatesOn } from "../src/lib/game/access";
import { evolutionNeed } from "../src/lib/game/evolution-need";
import type { Pick, StoryChapter } from "../src/lib/game/model";

const picks = Object.entries(picksJson as Record<string, Pick[]>).flatMap(([key, list]) => {
  const [battleId, variantId] = key.split("/") as [string, string];
  const battle = getBattle(battleId);
  const { party } = battle.variants.find((variant) => variant.id === variantId)!;
  return list.map((pick) => ({ key, battle, party, pick }));
});

/** Every stop on the road in order, with the chapter it belongs to. */
const road = (storyJson as StoryChapter[]).flatMap(({ chapter, stops }) =>
  stops.map((stop) => ({
    chapter,
    battle: "battle" in stop ? stop.battle : null,
    place: "battle" in stop ? null : stop.place.split(",")[0]!,
  })),
);

/** Whether something dated to a chapter and a place is behind you when the battle starts. */
function isBehindYou(place: string, chapter: number | null, battleId: string): boolean {
  const here = road.findIndex((stop) => stop.battle === battleId);
  if (chapter === null || chapter > road[here]!.chapter) return false;
  if (chapter < road[here]!.chapter) return true;
  const at = road.findIndex((stop) => stop.chapter === chapter && stop.place === place);
  // A place this chapter doesn't lead to is a trip back, which you can make from its start.
  if (at < 0) return road.some((stop) => stop.place === place && stop.chapter < chapter);
  return at < here;
}

const hasItemBy = (id: string, battleId: string) =>
  getItem(id).sources.some(
    ({ place, detail, chapter }) =>
      isBehindYou(place, chapter, battleId) ||
      ((place === "Every Poké Mart" || detail.startsWith("Prize for beating")) &&
        chapter !== null &&
        chapter <= getBattle(battleId).chapter),
  );

function familyDownTo(species: string, from: string): string[] {
  const family = [species];
  while (family[0] !== from) family.unshift(evolutionInto(family[0]!)!.from);
  return family;
}

describe("suggested counters", () => {
  it("covers every story battle you fight with your own team", () => {
    expect(new Set(picks.map(({ key }) => key)).size).toBe(70);
  });

  it("only suggests what you can catch on the road so far", () => {
    for (const { key, battle, pick } of picks) {
      const wild = wildLocations(pick.from).some(
        ({ area, table }) =>
          area.name === pick.place &&
          isBehindYou(area.name, area.chapter, battle.id) &&
          gatesOn(area, table).every(({ place, chapter }) =>
            place ? isBehindYou(place, chapter, battle.id) : chapter <= battle.chapter,
          ),
      );
      const given = specials.some(
        (s) =>
          s.species === pick.from &&
          s.place === pick.place &&
          (s.after
            ? road.findIndex((stop) => stop.battle === s.after) <
              road.findIndex((stop) => stop.battle === battle.id)
            : isBehindYou(s.place, s.chapter, battle.id)),
      );
      expect(wild || given, `${key}: ${pick.from} from ${pick.place}`).toBe(true);
    }
  });

  it("only uses moves that can be learned by then", () => {
    for (const { key, battle, party, pick } of picks) {
      const level = Math.max(...party.map((member) => member.level));
      const { machines } = getLearnset(pick.species);
      const family = familyDownTo(pick.species, pick.from);
      for (const move of pick.moves) {
        // Only the stage you catch can come with moves from level 1.
        const natural = family.some((stage, i) =>
          getLearnset(stage).levelUp.some(
            (m) =>
              m.move === move && m.level <= level && (i === 0 || m.level > 1 || battle.chapter > 7),
          ),
        );
        const machine = machineByMove.get(move);
        const taught = machine && machines.includes(machine) && hasItemBy(machine, battle.id);
        expect(natural || taught, `${key}: ${pick.species} with ${move}`).toBe(true);
      }
      expect(pick.moves.length, key).toBeGreaterThan(0);
      expect(pick.moves.length, key).toBeLessThanOrEqual(4);
    }
  });

  it("only assumes evolutions that are possible at that level", () => {
    for (const { key, party, pick } of picks) {
      const level = Math.max(...party.map((member) => member.level));
      for (const stage of familyDownTo(pick.species, pick.from).slice(1)) {
        const need = evolutionNeed(evolutionInto(stage)!.method);
        if (need.kind === "level")
          expect(need.level, `${key}: ${stage}`).toBeLessThanOrEqual(level);
      }
    }
  });

  it("starts with the starter you chose, using only what it knows", () => {
    for (const starter of ["chespin", "fennekin", "froakie"]) {
      const first = picks.filter(({ key }) => key === `shauna-1/${starter}`);
      expect(first[0]?.pick.from).toBe(starter);
      for (const { pick } of first) {
        const known = getLearnset(pick.species).levelUp.filter(({ level }) => level <= 5);
        expect(known.map(({ move }) => move)).toEqual(expect.arrayContaining(pick.moves));
      }
    }
  });

  it("names an ability only when the Pokémon has two", () => {
    for (const { pick } of picks) {
      if (pick.ability) expect(getSpecies(pick.species).abilities).toContain(pick.ability);
      if (pick.ability) expect(getSpecies(pick.species).abilities.length).toBe(2);
    }
  });
});
