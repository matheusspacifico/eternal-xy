import { describe, expect, it } from "vitest";
import {
  abilities,
  areas,
  battles,
  findMove,
  findSpecies,
  getArea,
  getBattle,
  getLearnset,
  getSpecies,
  machineMoves,
  species,
} from "../src/lib/data";
import { findItem } from "../src/lib/data/items";

const tables = areas.flatMap((area) =>
  area.sections.flatMap((section) =>
    section.tables.map((table) => ({
      name: `${area.id} / ${section.name ?? "-"} / ${table.method}`,
      table,
    })),
  ),
);
const parties = battles.flatMap((battle) =>
  battle.variants.map((variant) => ({ name: `${battle.id} / ${variant.id}`, ...variant })),
);

describe("wild encounters", () => {
  it("covers every area in the creator's document", () => {
    expect(areas).toHaveLength(37);
  });

  it.each(tables)("$name adds up to 100%", ({ table }) => {
    expect(table.encounters.reduce((sum, { rate }) => sum + rate, 0)).toBe(100);
  });

  it("only mentions known species", () => {
    for (const { table } of tables) {
      for (const id of table.encounters.flatMap((encounter) => encounter.species)) {
        expect(findSpecies(id), id).toBeDefined();
      }
    }
  });

  it("puts every legendary with a 1% rate above the rest of its table", () => {
    const xerneas = getArea("route-21").sections[0]!.tables.find(
      (t) => t.method === "Purple Flowers",
    )!;
    const highest = Math.max(
      ...xerneas.encounters.filter((e) => e.rate > 1).map((e) => e.levels[1]),
    );
    expect(xerneas.encounters.find((e) => e.species[0] === "xerneas")!.levels[0]).toBeGreaterThan(
      highest,
    );
  });
});

describe("battles", () => {
  it.each(parties)("$name has a complete, resolvable party", ({ party }) => {
    expect(party.length).toBeGreaterThan(0);
    for (const member of party) {
      expect(findSpecies(member.species), member.species).toBeDefined();
      if (member.item) expect(findItem(member.item), member.item).toBeDefined();
      expect(member.moves.length).toBeGreaterThan(0);
      for (const move of member.moves) expect(findMove(move), move).toBeDefined();
    }
  });

  it("knows Clemont's Rotom is the Wash form, which the document never says", () => {
    const rotom = getBattle("clemont").variants[0]!.party.find((m) =>
      m.species.startsWith("rotom"),
    )!;
    expect(rotom.species).toBe("rotom-wash");
    expect(getSpecies(rotom.species).types).toEqual(["Electric", "Water"]);
  });

  it("resolves mega stones to the right forme", () => {
    const megaOf = (battle: string) =>
      getBattle(battle)
        .variants[0]!.party.map((m) => m.mega)
        .filter(Boolean);
    expect(megaOf("malva")).toEqual(["charizard-mega-y"]);
    expect(megaOf("drasna")).toEqual(["charizard-mega-x"]);
  });

  it("has six rival teams per rival battle", () => {
    for (const battle of battles.filter((b) => b.role === "Rival")) {
      expect(battle.variants).toHaveLength(6);
    }
  });
});

describe("species", () => {
  it("lists all 721, plus the formes that play differently", () => {
    expect(species.filter((s) => !s.baseId)).toHaveLength(721);
    expect(species.filter((s) => s.megaStone)).toHaveLength(30);
  });

  it("marks level-up moves the hack added", () => {
    const moonblast = getLearnset("clefable").levelUp.find((m) => m.move === "moonblast");
    expect(moonblast).toEqual({ level: 1, move: "moonblast", added: true });
  });

  it("knows every ability it mentions", () => {
    const known = new Set(abilities.map((a) => a.id));
    for (const s of species) {
      for (const id of [...s.abilities, ...(s.hiddenAbility ? [s.hiddenAbility] : [])]) {
        expect(known.has(id), `${s.name}: ${id}`).toBe(true);
      }
    }
  });

  it("teaches the hack's new TM moves", () => {
    expect(machineMoves.tm51).toBe("sucker-punch");
    expect(getLearnset("pangoro").machines).toContain("tm51");
  });
});
