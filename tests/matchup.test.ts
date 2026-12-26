import { describe, expect, it } from "vitest";
import movesJson from "../src/data/moves.json";
import { defend, moveMatchup, moveTypeFor } from "../src/lib/game/matchup";
import type { Move } from "../src/lib/game/model";

const moves = new Map((movesJson as unknown as Move[]).map((move) => [move.id, move]));
const move = (id: string) => moves.get(id)!;

describe("defend", () => {
  it("applies ability immunities and says why", () => {
    const rotomWash = { types: ["Electric", "Water"], ability: "levitate" } as const;
    expect(defend("Ground", rotomWash)).toEqual({
      type: "Ground",
      multiplier: 0,
      because: "Levitate",
    });
    expect(defend("Grass", rotomWash).multiplier).toBe(2);
  });

  it("does not credit an ability for an immunity the types already give", () => {
    expect(defend("Ground", { types: ["Flying"], ability: "levitate" })).toEqual({
      type: "Ground",
      multiplier: 0,
    });
  });

  it("halves Fire and Ice through Thick Fat", () => {
    const venusaur = { types: ["Grass", "Poison"], ability: "thick-fat" } as const;
    expect(defend("Fire", venusaur).multiplier).toBe(1);
    expect(defend("Ice", venusaur).multiplier).toBe(1);
    expect(defend("Psychic", venusaur).multiplier).toBe(2);
  });

  it("softens super-effective hits through Filter only", () => {
    const aggron = { types: ["Steel"], ability: "filter" } as const;
    expect(defend("Fighting", aggron).multiplier).toBe(1.5);
    expect(defend("Water", aggron).multiplier).toBe(1);
  });

  it("makes Dry Skin immune to Water and more afraid of Fire", () => {
    const heliolisk = { types: ["Electric", "Normal"], ability: "dry-skin" } as const;
    expect(defend("Water", heliolisk).multiplier).toBe(0);
    expect(defend("Fire", heliolisk).multiplier).toBe(1.25);
  });

  it("handles Air Balloon and Iron Ball", () => {
    expect(defend("Ground", { types: ["Steel"], item: "air-balloon" })).toEqual({
      type: "Ground",
      multiplier: 0,
      because: "Air Balloon",
    });
    const groundedSkarmory = { types: ["Steel", "Flying"], item: "iron-ball" } as const;
    expect(defend("Ground", groundedSkarmory).multiplier).toBe(1);
    const groundedLevitator = {
      types: ["Steel", "Psychic"],
      ability: "levitate",
      item: "iron-ball",
    } as const;
    expect(defend("Ground", groundedLevitator).multiplier).toBe(2);
  });

  it("lets only super-effective hits through Wonder Guard", () => {
    const shedinja = { types: ["Bug", "Ghost"], ability: "wonder-guard" } as const;
    expect(defend("Water", shedinja).multiplier).toBe(0);
    expect(defend("Fire", shedinja).multiplier).toBe(2);
  });

  it("shrugs off ability names that no Pokémon has", () => {
    for (const ability of ["constructor", "toString", "__proto__", ""]) {
      expect(defend("Fire", { types: ["Grass"], ability }).multiplier).toBe(2);
      expect(moveTypeFor(move("hyper-voice"), ability)).toBe("Normal");
    }
  });
});

describe("moveMatchup", () => {
  it("makes Freeze-Dry super effective on Water", () => {
    const freezeDry = move("freeze-dry");
    expect(moveMatchup(freezeDry, { types: ["Water"] }).multiplier).toBe(2);
    expect(moveMatchup(freezeDry, { types: ["Water", "Ground"] }).multiplier).toBe(4);
    expect(moveMatchup(freezeDry, { types: ["Water", "Ice"] }).multiplier).toBe(1);
  });

  it("combines both types of Flying Press", () => {
    const flyingPress = move("flying-press");
    expect(moveMatchup(flyingPress, { types: ["Grass"] }).multiplier).toBe(2);
    expect(moveMatchup(flyingPress, { types: ["Ghost"] }).multiplier).toBe(0);
    expect(moveMatchup(flyingPress, { types: ["Dark"] }).multiplier).toBe(2);
  });

  it("turns Normal moves into the type of a skin ability", () => {
    const hyperVoice = move("hyper-voice");
    expect(moveMatchup(hyperVoice, { types: ["Dragon"] }, "pixilate")).toEqual({
      type: "Fairy",
      multiplier: 2,
    });
    expect(moveMatchup(hyperVoice, { types: ["Ghost"] }, "pixilate").multiplier).toBe(1);
  });

  it("leaves moves that settle their own type alone", () => {
    for (const id of ["hidden-power", "judgment", "natural-gift", "techno-blast", "weather-ball"]) {
      expect(moveTypeFor(move(id), "pixilate"), id).toBe("Normal");
    }
  });

  it("applies Filter and Solid Rock to the complete type multiplier", () => {
    const aggron = { types: ["Steel"], ability: "filter" } as const;
    expect(moveMatchup(move("flying-press"), aggron).multiplier).toBe(1);
    const tirtouga = { types: ["Water", "Rock"], ability: "solid-rock" } as const;
    expect(moveMatchup(move("freeze-dry"), tirtouga).multiplier).toBe(1.5);
  });

  it("stops ball moves with Bulletproof and sound moves with Soundproof", () => {
    const chesnaught = { types: ["Grass", "Fighting"], ability: "bulletproof" } as const;
    expect(moveMatchup(move("sludge-bomb"), chesnaught)).toEqual({
      type: "Poison",
      multiplier: 0,
      because: "Bulletproof",
    });
    expect(moveMatchup(move("sludge-wave"), chesnaught).multiplier).toBe(2);
    const exploud = { types: ["Normal"], ability: "soundproof" } as const;
    expect(moveMatchup(move("boomburst"), exploud).multiplier).toBe(0);
    expect(moveMatchup(move("body-slam"), exploud).multiplier).toBe(1);
  });

  it("lets Mold Breaker and its kin ignore the target's ability, but not its item", () => {
    const eelektross = { types: ["Electric"], ability: "levitate" } as const;
    for (const ability of ["mold-breaker", "teravolt", "turboblaze"]) {
      expect(moveMatchup(move("earthquake"), eelektross, ability).multiplier).toBe(2);
    }
    const balloon = { types: ["Steel"], item: "air-balloon" } as const;
    expect(moveMatchup(move("earthquake"), balloon, "mold-breaker").multiplier).toBe(0);
  });

  it("lets Scrappy hit Ghost types with Normal and Fighting moves only", () => {
    const chandelure = { types: ["Ghost", "Fire"] } as const;
    expect(moveMatchup(move("drain-punch"), chandelure, "scrappy").multiplier).toBe(1);
    expect(moveMatchup(move("double-edge"), chandelure, "scrappy").multiplier).toBe(1);
    expect(
      moveMatchup(move("drain-punch"), { types: ["Ghost", "Dark"] }, "scrappy").multiplier,
    ).toBe(2);
    expect(moveMatchup(move("earthquake"), { types: ["Flying"] }, "scrappy").multiplier).toBe(0);
    expect(moveMatchup(move("shadow-ball"), chandelure, "scrappy").multiplier).toBe(2);
  });

  it("doubles resisted hits through Tinted Lens, going by type alone", () => {
    expect(moveMatchup(move("bug-buzz"), { types: ["Fire"] }, "tinted-lens").multiplier).toBe(1);
    expect(moveMatchup(move("bug-buzz"), { types: ["Grass"] }, "tinted-lens").multiplier).toBe(2);
    const snorlax = { types: ["Normal"], ability: "thick-fat" } as const;
    expect(moveMatchup(move("heat-wave"), snorlax, "tinted-lens").multiplier).toBe(0.5);
  });

  it("gives fixed damage no type multiplier, only immunities", () => {
    expect(moveMatchup(move("seismic-toss"), { types: ["Dark"] }).multiplier).toBe(1);
    expect(moveMatchup(move("seismic-toss"), { types: ["Psychic"] }).multiplier).toBe(1);
    expect(moveMatchup(move("seismic-toss"), { types: ["Ghost"] }).multiplier).toBe(0);
    expect(
      moveMatchup(move("fissure"), { types: ["Electric"], ability: "levitate" }).multiplier,
    ).toBe(0);
  });
});
