import { Dex } from "@pkmn/dex";
import { describe, expect, it } from "vitest";
import { opponentsOf, warningsFor } from "../src/lib/battles/opponents";
import { battles, getBattle } from "../src/lib/data";
import {
  battleForm,
  describeWeather,
  listThreats,
  rateAttacks,
  typesToBring,
} from "../src/lib/game/battle-analysis";
import { defend } from "../src/lib/game/matchup";

const dex = Dex.forGen(6);
const teams = battles.flatMap((battle) =>
  battle.variants.map((variant) => ({
    name: `${battle.id}/${variant.id}`,
    party: opponentsOf(variant.party, battle.format),
  })),
);
const team = (id: string) => opponentsOf(getBattle(id).variants[0]!.party, getBattle(id).format);
const entries = (id: string, label: string) =>
  warningsFor(team(id))
    .find((warning) => warning.label === label)
    ?.entries.map((entry) => `${team(id)[entry.opponent]!.species.name}: ${entry.because}`) ?? [];

describe("what to watch for", () => {
  type DexMove = ReturnType<typeof dex.moves.get>;
  const raisesItself = ({ target, boosts, self, secondary }: DexMove) =>
    [target === "self" ? boosts : null, self?.boosts, secondary?.self?.boosts].some((change) =>
      Object.values(change ?? {}).some((stages) => stages > 0),
    ) && (secondary?.chance ?? 100) >= 70;

  // The rules name moves by hand; the reference data knows whether a name is missing.
  const patterns: [label: string, test: (move: DexMove) => unknown][] = [
    ["Can move before you", (m) => m.priority > 0 && m.category !== "Status"],
    ["Traps you and drains your HP", (m) => m.volatileStatus === "partiallytrapped"],
    ["Puts you to sleep", (m) => m.status === "slp" || m.id === "yawn"],
    ["Has a one-hit knockout move", (m) => m.ohko],
    ["Gets stronger every turn", raisesItself],
    ["Brings sun", (m) => m.id === "sunnyday"],
    ["Brings rain", (m) => m.id === "raindance"],
    ["Brings hail", (m) => m.id === "hail"],
    ["Brings a sandstorm", (m) => m.id === "sandstorm"],
    ["Strengthens its Electric moves", (m) => m.terrain],
    ["Reverses who goes first", (m) => m.pseudoWeather],
    ["Punishes switching in", (m) => /spikes|rock|web/.test(m.sideCondition ?? "")],
    ["Can double its Speed", (m) => m.sideCondition === "tailwind"],
    ["Weakens your damage for a while", (m) => ["reflect", "lightscreen"].includes(m.id)],
    ["Throws physical hits back", (m) => m.id === "counter"],
    ["Throws any hit back", (m) => m.id === "metalburst" || m.id === "mirrorcoat"],
    ["Takes you down with it", (m) => m.id === "destinybond"],
    ["Can blow itself up", (m) => m.selfdestruct === "always"],
  ];

  it.each(patterns)("%s: names everyone it should", (label, matches) => {
    for (const { name, party } of teams) {
      const warned = warningsFor(party).find((warning) => warning.label === label);
      party.forEach((opponent, i) => {
        for (const move of opponent.moves.filter(({ name }) => matches(dex.moves.get(name)))) {
          const entry = warned?.entries.find(({ opponent }) => opponent === i);
          expect(entry?.because, `${name}: ${opponent.species.name}`).toContain(move.name);
        }
      });
    }
  });

  it("warns Viola's challengers that they can't switch out", () => {
    expect(entries("viola", "Traps you and drains your HP")).toHaveLength(5);
  });

  it("forgets an ability the Mega Evolution loses", () => {
    expect(entries("wikstrom", "Survives one hit from full HP").join()).not.toContain("Aggron");
    expect(entries("clemont", "Punishes contact").join()).not.toContain("Ampharos");
  });

  it("names the type a resist berry covers", () => {
    expect(entries("siebold", "Halves one super-effective hit")).toContain(
      "Gyarados: Wacan Berry, Electric",
    );
  });

  it("only says an ability doubles Speed when something sets it off", () => {
    expect(entries("siebold", "Can double its Speed")).toEqual([
      "Kingdra: Swift Swim",
      "Ludicolo: Swift Swim",
    ]);
    expect(entries("korrina", "Can double its Speed")).toEqual(["Hawlucha: Unburden"]);
    expect(entries("viola", "Can double its Speed")).toEqual([]); // Surskit's Swift Swim, no rain
  });
});

describe("weather a team brings itself", () => {
  it("halves Water against Malva, whose Ninetales opens with Drought", () => {
    const party = team("malva");
    expect(party.map(({ weather }) => weather)).toEqual(Array(6).fill("sun"));
    const water = party.map((opponent) => defend("Water", battleForm(opponent)));
    expect(water).toEqual(Array(6).fill({ type: "Water", multiplier: 1, because: "Sun" }));
    expect(typesToBring(party)).not.toContain("Water");
  });

  it("counts Siebold's rain, which starts with his second Pokémon in a Triple Battle", () => {
    expect(team("siebold").every(({ weather }) => weather === "rain")).toBe(true);
  });

  it("keeps Diantha's sand to Tyranitar, who doesn't lead", () => {
    const names = team("diantha")
      .filter(({ weather }) => weather)
      .map(({ species }) => species.name);
    expect(names).toEqual(["Tyranitar"]);
  });

  it("says so, but only when it changes the numbers", () => {
    const said = (id: string) =>
      describeWeather(team(id).map(({ species, weather }) => ({ name: species.name, weather })));
    expect(said("malva")).toMatch(/^their sun, which halves Water/);
    expect(said("siebold")).toMatch(/^their rain, which halves Fire/);
    expect(said("diantha")).toBeNull();
    expect(said("viola")).toBeNull();
  });

  it("knows Weather Ball turns to Fire on a team with Sunny Day", () => {
    const party = team("ramos-chateau-2");
    const victreebel = party.findIndex(({ species }) => species.id === "victreebel");
    expect(listThreats(party).find(({ type }) => type === "Fire")?.from).toContain(victreebel);
  });
});

describe("types to bring", () => {
  it("doesn't count Dry Skin's extra quarter as a strong hit", () => {
    const fire = rateAttacks(team("clemont")).find(({ type }) => type === "Fire")!;
    expect(fire.multipliers).toContain(1.25);
    expect(fire.strongAgainst).toBe(2);
    expect(typesToBring(team("clemont"))[0]).not.toBe("Fire");
  });

  it("never recommends a type that hits nobody hard", () => {
    for (const { name, party } of teams) {
      const ratings = new Map(rateAttacks(party).map((rating) => [rating.type, rating]));
      for (const type of typesToBring(party)) {
        expect(ratings.get(type)!.strongAgainst, `${name}: ${type}`).toBeGreaterThan(0);
      }
    }
  });
});
