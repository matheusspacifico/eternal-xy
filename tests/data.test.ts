import { Dex } from "@pkmn/dex";
import { describe, expect, it } from "vitest";
import game from "../data/extracted/game.json";
import pdfChanges from "../data/extracted/pokemon-changes.json";
import {
  abilities,
  areas,
  battles,
  evolutionsFrom,
  familyRoot,
  findMove,
  findSpecies,
  getBattle,
  getLearnset,
  getSpecies,
  machineMoves,
  species,
} from "../src/lib/data";
import { firstChapter } from "../src/lib/data/availability";
import { findItem, getItem, items } from "../src/lib/data/items";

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
    const isLegendary = (id: string) =>
      Dex.forGen(6)
        .species.get(id)
        .tags.some((tag) => /Legendary|Mythical/.test(tag));
    const rare = tables.flatMap(({ name, table: { encounters } }) =>
      encounters
        .filter(({ species: [id], rate }) => rate === 1 && isLegendary(id!))
        .map((legendary) => ({ name, legendary, rest: encounters.filter((e) => e !== legendary) })),
    );
    expect(rare.length).toBeGreaterThan(0);
    for (const { name, legendary, rest } of rare) {
      const highest = Math.max(...rest.map(({ levels }) => levels[1]));
      expect(legendary.levels[0], `${name}: ${legendary.species[0]}`).toBeGreaterThan(highest);
    }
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

describe("items", () => {
  it("never sends you off to trade: nothing needs one in this hack", () => {
    for (const { name, effect } of items) expect(effect, name).not.toMatch(/\btraded?\b/);
    expect(getItem("protector").effect).toBe("Use it to evolve Rhydon into Rhyperior.");
  });

  it("quotes the shop prices the game charges", () => {
    const prices = game.prices as Record<string, number>;
    for (const { id, name, category, sources } of items) {
      const price = prices[category === "machine" ? id.toUpperCase() : name];
      for (const { place, detail } of sources) {
        // Details with two prices are about the Mega Stones that get cheaper with your style.
        const [quoted, second] = [...detail.matchAll(/₽([\d,]+)/g)].map(([, digits]) => digits!);
        if (!quoted || second) continue;
        expect(Number(quoted.replaceAll(",", "")), `${name}, ${place}`).toBe(price);
      }
    }
  });

  it("only lists what a wild Pokémon can really be carrying", () => {
    expect(getSpecies("snorlax").heldItems).toEqual([{ item: "sitrus-berry", rate: 100 }]);
    expect(getSpecies("linoone").heldItems).toEqual([]);
  });
});

describe("when you can have a Pokémon", () => {
  it("opens the roads that need no badge as soon as you can walk them", () => {
    expect(firstChapter("hawlucha")).toBe(2); // Route 10, before Grant
    expect(firstChapter("slowpoke")).toBe(3); // the grass at the start of Route 12
    expect(firstChapter("gible")).toBe(4); // Route 13, before Ramos
    expect(firstChapter("probopass")).toBe(4);
  });

  it("waits for a Ditto when the parent has no gender", () => {
    expect(firstChapter("magnemite")).toBe(firstChapter("ditto"));
    expect(firstChapter("voltorb")).toBe(firstChapter("ditto"));
  });
});

describe("the Notes page", () => {
  it("names every experience group the creator's PDF gets wrong", () => {
    const withDescendants = (id: string): string[] => [
      id,
      ...evolutionsFrom(id).flatMap(({ to }) => withDescendants(to)),
    ];
    const idOf = (name: string) => species.find((s) => s.name === name)!.id;
    const wrong = [
      ...pdfChanges.fastGroup.map((name) => [name, "fast"] as const),
      ...pdfChanges.mediumFastGroup.map((name) => [name, "medium-fast"] as const),
    ].flatMap(([name, group]) =>
      withDescendants(familyRoot(idOf(name))).filter((id) => getSpecies(id).growth !== group),
    );
    expect(wrong.sort()).toEqual(
      ["azumarill", "azurill", "breloom", "dunsparce", "marill", "shroomish", "sudowoodo"].sort(),
    );
  });
});
