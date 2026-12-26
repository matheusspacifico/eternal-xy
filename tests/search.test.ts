import { describe, expect, it } from "vitest";
import { search, type SearchEntry } from "../src/lib/search/search";

const entry = (kind: SearchEntry["kind"], name: string): SearchEntry => ({
  kind,
  name,
  href: `/${kind}/${name}`,
});

const entries = [
  entry("Pokémon", "Flabébé"),
  entry("Pokémon", "Farfetch'd"),
  entry("Pokémon", "Gyarados"),
  entry("Pokémon", "Mega Charizard X"),
  entry("Pokémon", "Charizard"),
  entry("Item", "Charizardite X"),
  entry("Move", "Earthquake"),
  entry("Area", "Route 2"),
  entry("Area", "Route 22"),
];
const names = (query: string) => search(entries, query).map((result) => result.name);

describe("search", () => {
  it("ignores accents and apostrophes", () => {
    expect(names("flabebe")).toEqual(["Flabébé"]);
    expect(names("farfetchd")).toEqual(["Farfetch'd"]);
  });

  it("puts exact names before longer ones", () => {
    expect(names("route 2")).toEqual(["Route 2", "Route 22"]);
    expect(names("charizard")[0]).toBe("Charizard");
  });

  it("matches words in any order", () => {
    expect(names("x char")).toContain("Mega Charizard X");
  });

  it("forgives one typo", () => {
    expect(names("gyrados")).toEqual(["Gyarados"]);
    expect(names("earthqauke")).toEqual(["Earthquake"]);
  });

  it("returns nothing for an empty query", () => {
    expect(names("  ")).toEqual([]);
  });
});
