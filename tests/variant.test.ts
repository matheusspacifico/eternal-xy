import { describe, expect, it } from "vitest";
import battlesJson from "../src/data/battles.json";
import storyJson from "../src/data/story.json";
import { chooseVariant, explainChoices } from "../src/lib/battles/variant";
import type { Battle, StoryChapter } from "../src/lib/game/model";
import { stopId } from "../src/lib/journey/stop-id";

const battles = battlesJson as unknown as Battle[];
const variantsOf = (id: string) => battles.find((battle) => battle.id === id)!.variants;

describe("choosing your rival's team", () => {
  const rival = variantsOf("rival-tower");
  const shauna = variantsOf("shauna-1");

  it("uses both choices once they are made", () => {
    const { variant, open } = chooseVariant(rival, { rival: "serena", starter: "froakie" });
    expect([variant.rival, variant.starter, open]).toEqual(["serena", "froakie", []]);
  });

  it("keeps the choice you made when the other is missing", () => {
    const starterOnly = chooseVariant(rival, { rival: null, starter: "froakie" });
    expect([starterOnly.variant.rival, starterOnly.variant.starter]).toEqual(["calem", "froakie"]);
    expect(starterOnly.open).toEqual(["rival"]);

    const rivalOnly = chooseVariant(rival, { rival: "serena", starter: null });
    expect([rivalOnly.variant.rival, rivalOnly.variant.starter]).toEqual(["serena", "chespin"]);
    expect(rivalOnly.open).toEqual(["starter"]);
  });

  it("only asks for what the team depends on", () => {
    expect(chooseVariant(shauna, { rival: null, starter: null }).open).toEqual(["starter"]);
    expect(chooseVariant(variantsOf("viola"), { rival: null, starter: null }).open).toEqual([]);
  });

  it("names the choices a team depends on", () => {
    expect(explainChoices(shauna[0]!)).toBe("The team depends on your starter.");
    expect(explainChoices(rival[0]!)).toBe("The team depends on your starter and your rival.");
  });
});

describe("journey anchors", () => {
  it("drops accents and punctuation", () => {
    expect(stopId("Lysandre Café")).toBe("lysandre-cafe");
    expect(stopId("Pokémon Village")).toBe("pokemon-village");
    expect(stopId("Lumiose City, north half")).toBe("lumiose-city-north-half");
  });

  it("never clashes with the anchor of a battle", () => {
    const places = (storyJson as StoryChapter[]).flatMap(({ stops }) =>
      stops.flatMap((stop) => ("place" in stop ? [stopId(stop.place)] : [])),
    );
    const battleIds = new Set(battles.map(({ id }) => id));
    expect(places.filter((id) => battleIds.has(id))).toEqual([]);
  });
});
