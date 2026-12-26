import { describe, expect, it } from "vitest";
import { species } from "../src/lib/data";
import { defensiveProfile } from "../src/lib/game/matchup";
import { TYPES, type TypeName } from "../src/lib/game/type-chart";
import { describeWalls, findTyping, findWalls, sureAbility } from "../src/lib/game/type-tools";

const roster = species
  .toSorted((a, b) => a.num - b.num)
  .map((entry) => ({ ...entry, ability: sureAbility(entry) }));

/** Every way to pick up to `limit` types. */
function* pick(limit: number, from = 0): Generator<TypeName[]> {
  for (let i = from; i < TYPES.length; i++) {
    yield [TYPES[i]!];
    if (limit > 1) for (const rest of pick(limit - 1, i + 1)) yield [TYPES[i]!, ...rest];
  }
}

describe("who has a typing", () => {
  const names = (...types: TypeName[]) => findTyping(roster, types).map(({ name }) => name);

  it("knows formes and Mega Evolutions", () => {
    expect(names("Fire", "Electric")).toEqual(["Heat Rotom"]);
    expect(names("Normal", "Fighting")).toEqual(["Meloetta (Pirouette Forme)"]);
    expect(names("Fire", "Dragon")).toEqual(["Mega Charizard X", "Reshiram"]);
  });

  it("lists a Pokémon once when its formes share its types", () => {
    expect(names("Psychic")).toContain("Deoxys");
    expect(names("Psychic")).not.toContain("Deoxys (Speed Forme)");
    expect(names("Dragon", "Psychic")).toEqual(["Latias", "Latios"]);
  });

  it("only finds nobody for typings that nobody has", () => {
    const key = (types: TypeName[]) => types.toSorted().join("/");
    const existing = new Set(species.map(({ types }) => key(types)));
    for (const types of pick(2)) {
      expect(findTyping(roster, types).length > 0, key(types)).toBe(existing.has(key(types)));
    }
  });
});

describe("who resists a moveset", () => {
  it("counts an ability only when the Pokémon always has it", () => {
    const names = findWalls(roster, ["Ground", "Ice"]).map(({ name }) => name);
    expect(names).toEqual(expect.arrayContaining(["Shedinja", "Surskit", "Cryogonal"]));
    expect(names).toContain("Wash Rotom");
    // Levitate or Heatproof.
    expect(names).not.toContain("Bronzong");
  });

  it("tells the truth about every set of up to four types", () => {
    const defences = species.map((entry) => ({
      entry,
      hit: new Map(
        defensiveProfile({ types: entry.types, ability: sureAbility(entry) }).map(
          ({ type, multiplier }) => [type, multiplier],
        ),
      ),
    }));
    let sets = 0;
    for (const attacking of pick(4)) {
      sets++;
      const walls = defences.filter(({ hit }) => attacking.every((type) => hit.get(type)! < 1));
      const listed = findWalls(roster, attacking);
      const ids = new Set(listed.map(({ id }) => id));
      const missing = walls.filter(({ entry }) => !ids.has(entry.id) && !ids.has(entry.baseId!));
      expect(missing, `${attacking.join(", ")}: ${describeWalls(listed)}`).toEqual([]);
      expect(ids.size).toBeLessThanOrEqual(walls.length);
    }
    expect(sets).toBe(4047);
  });

  it("puts it in a sentence", () => {
    const say = (...names: string[]) =>
      describeWalls(names.map((name) => ({ ...roster[0]!, name })));
    expect(say()).toBe("Nothing in the game resists all of them.");
    expect(say("Surskit")).toBe("Only Surskit can resist all of them.");
    expect(say("Shedinja", "Surskit", "Cryogonal")).toBe(
      "Only Shedinja, Surskit and Cryogonal can resist all of them.",
    );
    expect(say("A", "B", "C", "D", "E")).toBe(
      "5 Pokémon resist all of them, for example A, B, C and D.",
    );
  });
});
