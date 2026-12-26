import { describe, expect, it } from "vitest";
import { GET } from "../src/app/search.json/route";
import { battles } from "../src/lib/data";
import { story } from "../src/lib/data/story-battles";
import { search, type SearchEntry } from "../src/lib/search/search";

const entry = (kind: SearchEntry["kind"], name: string, terms?: string): SearchEntry => ({
  kind,
  name,
  href: `/${kind}/${name}`,
  terms,
});

const entries = [
  entry("Pokémon", "Flabébé"),
  entry("Pokémon", "Farfetch'd"),
  entry("Pokémon", "Gyarados"),
  entry("Pokémon", "Mega Charizard X"),
  entry("Pokémon", "Charizard"),
  entry("Item", "Charizardite X"),
  entry("Move", "Earthquake"),
  entry("Move", "Calm Mind"),
  entry("Area", "Route 2"),
  entry("Area", "Route 22"),
  entry("Battle", "Your rival", "Rival Route 22 Calem Serena"),
  entry("Battle", "Viola", "Gym Leader Santalune City Gym"),
];
const names = (query: string) => search(entries, query).map((result) => result.name);

describe("search", () => {
  it("ignores accents and apostrophes", () => {
    expect(names("flabebe")).toEqual(["Flabébé"]);
    expect(names("farfetchd")).toEqual(["Farfetch'd"]);
  });

  it("puts exact names before longer ones", () => {
    expect(names("route 2").slice(0, 2)).toEqual(["Route 2", "Route 22"]);
    expect(names("charizard")[0]).toBe("Charizard");
  });

  it("matches words in any order", () => {
    expect(names("x char")).toContain("Mega Charizard X");
  });

  it("forgives one typo", () => {
    expect(names("gyrados")).toEqual(["Gyarados"]);
    expect(names("earthqauke")).toEqual(["Earthquake"]);
  });

  it("finds battles by their extra terms, after what is found by name", () => {
    expect(names("route 22").slice(0, 2)).toEqual(["Route 22", "Your rival"]);
    expect(names("gym")).toEqual(["Viola"]);
    expect(names("viola gym")).toEqual(["Viola"]);
  });

  it("puts an extra term before a name that takes a typo", () => {
    expect(names("calem")).toEqual(["Your rival", "Calm Mind"]);
  });

  it("returns nothing for an empty query", () => {
    expect(names("  ")).toEqual([]);
  });
});

describe("search index", async () => {
  const index = (await GET().json()) as SearchEntry[];
  const found = (query: string) => search(index, query);

  it("has one entry per address", () => {
    const addresses = index.map(({ href }) => href);
    expect(new Set(addresses).size).toBe(addresses.length);
  });

  it.each(["Calem", "Serena", "rival"])("finds every battle against your rival by %s", (query) => {
    const hrefs = found(query).map(({ href }) => href);
    expect(hrefs.slice(0, 6).every((href) => href.startsWith("/battles/rival-"))).toBe(true);
  });

  it("finds battles by role and place", () => {
    expect(found("elite four").map(({ name }) => name)).toEqual([
      "Malva",
      "Siebold",
      "Drasna",
      "Wikstrom",
    ]);
    expect(found("gym")[0]).toMatchObject({ kind: "Battle", name: "Viola" });
    expect(found("battle chateau")).toHaveLength(
      battles.filter(({ group }) => group === "chateau").length,
    );
  });

  it("finds every place on the journey by name", () => {
    const places = story.flatMap(({ stops }) =>
      stops.flatMap((s) => ("place" in s ? s.place : [])),
    );
    for (const place of places) expect(found(place)[0], place).toMatchObject({ name: place });
  });

  it("opens the journey for places without a page of their own", () => {
    expect(found("Lysandre Café")[0]!.href).toBe("/#lysandre-cafe");
  });
});
