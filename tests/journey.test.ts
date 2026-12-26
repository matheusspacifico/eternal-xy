import { describe, expect, it } from "vitest";
import { baseSpecies, wildLocations } from "../src/lib/data";
import { buildJourney } from "../src/lib/journey/journey-data";
import { stopId } from "../src/lib/journey/stop-id";

const places = buildJourney().flatMap(({ number, stops }) =>
  stops.flatMap((stop) => (stop.type === "place" ? [{ ...stop, chapter: number }] : [])),
);

describe("places on the road", () => {
  it("have one anchor per name, on the first stop there", () => {
    const seen = new Set<string>();
    for (const { name, id } of places) {
      expect(id, name).toBe(seen.has(name) ? null : stopId(name));
      seen.add(name);
    }
    const ids = places.flatMap(({ id }) => id ?? []);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeLessThan(places.length);
  });
});

describe("new Pokémon on the signs", () => {
  const firstSeenAt = (area: string, chapter: number) =>
    baseSpecies.filter(({ id }) => {
      const first = wildLocations(id)[0];
      return first?.area.id === area && first.chapter === chapter;
    });

  it.each([
    // From an earlier chapter, and from an earlier stop of the same one.
    { name: "Route 11", area: "route-11", chapter: 3, had: "torchic" },
    { name: "Connecting Cave", area: "connecting-cave", chapter: 2, had: "charmander" },
  ])("$name doesn't count $had, which you could already have", ({ name, area, chapter, had }) => {
    const seen = firstSeenAt(area, chapter);
    const sign = places.find((place) => place.name === name && place.chapter === chapter)!;
    expect(seen.map(({ id }) => id)).toContain(had);
    expect(sign.newSpecies).toBe(seen.length - 1);
  });
});
