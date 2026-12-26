import { describe, expect, it } from "vitest";
import { defend, moveMatchup } from "../src/lib/game/matchup";

const move = (id: string, type: Parameters<typeof defend>[0]) =>
  ({ id, type, category: "Special" }) as const;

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
});

describe("moveMatchup", () => {
  it("makes Freeze-Dry super effective on Water", () => {
    const freezeDry = move("freeze-dry", "Ice");
    expect(moveMatchup(freezeDry, { types: ["Water"] }).multiplier).toBe(2);
    expect(moveMatchup(freezeDry, { types: ["Water", "Ground"] }).multiplier).toBe(4);
    expect(moveMatchup(freezeDry, { types: ["Water", "Ice"] }).multiplier).toBe(1);
  });

  it("combines both types of Flying Press", () => {
    const flyingPress = move("flying-press", "Fighting");
    expect(moveMatchup(flyingPress, { types: ["Grass"] }).multiplier).toBe(2);
    expect(moveMatchup(flyingPress, { types: ["Ghost"] }).multiplier).toBe(0);
    expect(moveMatchup(flyingPress, { types: ["Dark"] }).multiplier).toBe(2);
  });

  it("turns Normal moves into the type of a skin ability", () => {
    const hyperVoice = move("hyper-voice", "Normal");
    expect(moveMatchup(hyperVoice, { types: ["Dragon"] }, "pixilate")).toEqual({
      type: "Fairy",
      multiplier: 2,
    });
    expect(moveMatchup(hyperVoice, { types: ["Ghost"] }, "pixilate").multiplier).toBe(1);
  });
});
