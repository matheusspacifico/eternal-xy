/** Shape of data/extracted/game.json, written by scripts/game/decode.ts. */
export interface GameSpecies {
  name: string;
  stats: [number, number, number, number, number, number];
  types: string[];
  /** Two regular slots, then the hidden one. Unused slots repeat the first. */
  abilities: [string, string, string];
  catchRate: number;
  growth: "slow" | "medium-slow" | "medium-fast" | "fast" | "erratic" | "fluctuating";
  friendship: number;
  heldItems: { item: string; rate: number }[];
  machines: string[];
}

export interface GamePartyMember {
  species: number;
  forme: number;
  level: number;
  /** More than one means the game picks at random. */
  abilities: string[];
  item: string | null;
  ivs: number;
  moves: string[];
}

export interface GameTrainer {
  id: number;
  class: string;
  name: string;
  format: "Single" | "Double" | "Triple" | "Rotation";
  items: string[];
  ai: number;
  party: GamePartyMember[];
}

export interface GameSlot {
  species: number;
  forme: number;
  levels: [number, number];
}

export interface GameHorde {
  rate: number;
  members: GameSlot[];
}

export type GameTableName =
  | "grass"
  | "yellow"
  | "purple"
  | "red"
  | "rough"
  | "surf"
  | "rockSmash"
  | "oldRod"
  | "goodRod"
  | "superRod";

export interface GameZone {
  index: number;
  place: string;
  tables: Partial<Record<GameTableName, (GameSlot & { rate: number })[]>> & {
    hordes?: GameHorde[];
  };
}

/** A Pokémon the game hands you, or one that stands on the map waiting to be fought. */
export interface GameSpecial {
  species: number;
  level: number;
  item: string | null;
}

export interface GameData {
  /** Keyed by National Dex number, or "number-forme" for alternate formes. */
  species: Record<string, GameSpecies>;
  levelUp: [level: number, move: string][][];
  evolutions: { method: number; parameter: number; into: string }[][];
  trainers: GameTrainer[];
  encounters: GameZone[];
  gifts: GameSpecial[];
  statics: GameSpecial[];
  prices: Record<string, number>;
}
