import type { TypeName } from "./type-chart.ts";

/** HP, Attack, Defense, Sp. Atk, Sp. Def, Speed. */
export type Stats = [number, number, number, number, number, number];

export type GrowthRate =
  "slow" | "medium-slow" | "medium-fast" | "fast" | "erratic" | "fluctuating";

export interface Species {
  id: string;
  num: number;
  name: string;
  /** PokéAPI's numeric id, used to name image files. */
  sprite: number;
  types: TypeName[];
  stats: Stats;
  /** What a wild or gift Pokémon of this species can have in Eternal X. */
  abilities: string[];
  /** Only set when it differs from the regular abilities. Hordes are the way to find it. */
  hiddenAbility: string | null;
  /** The regular abilities in X/Y, when the hack changed them. */
  vanillaAbilities: string[] | null;
  /** Set on alternate formes: the species they belong to. */
  baseId: string | null;
  /** Set on Mega Evolutions: the stone that triggers them. */
  megaStone: string | null;
  growth: GrowthRate;
  /** Set when the hack moved this line to another growth group. */
  vanillaGrowth: GrowthRate | null;
  catchRate: number;
  /** Friendship on capture. 70 is normal; higher evolves sooner. */
  friendship: number;
  /** Eighths of the species that are female; null when genderless. */
  femaleEighths: number | null;
  weightKg: number;
  heldItems: HeldItem[];
}

export interface HeldItem {
  item: string;
  /** Chance in percent that a wild one carries it. */
  rate: number;
}

export interface LevelUpMove {
  level: number;
  move: string;
  /** Neither X/Y nor ORAS lets this Pokémon learn the move by level. */
  added?: true;
}

export interface Learnset {
  levelUp: LevelUpMove[];
  /** TM and HM ids. */
  machines: string[];
}

/**
 * What the matchup maths has to know about a move: Bulletproof stops "ball" moves, Soundproof stops
 * "sound" moves, and "fixed" damage ignores the type chart unless the target is immune.
 */
export type MoveTrait = "ball" | "sound" | "fixed";

export interface Move {
  id: string;
  name: string;
  type: TypeName;
  category: "Physical" | "Special" | "Status";
  power: number | null;
  /** null for moves that skip the accuracy check. */
  accuracy: number | null;
  pp: number;
  priority: number;
  /** Strikes per use, for the moves that hit more than once. */
  hits?: [fewest: number, most: number];
  traits?: MoveTrait[];
  effect: string;
  /** The long description, when it says more than the effect line. */
  detail: string | null;
}

export interface Ability {
  id: string;
  name: string;
  effect: string;
}

export interface Evolution {
  from: string;
  to: string;
  /** How to evolve in Eternal X. */
  method: string;
  /** The X/Y method, when the hack added a different one. */
  vanilla: string | null;
}

export interface Encounter {
  /** More than one species means a mixed horde. */
  species: string[];
  /** How many of each species a horde has. */
  counts?: number[];
  /** Which colour, sea, size… when the species comes in several. */
  forme?: string;
  rate: number;
  levels: [min: number, max: number];
}

export interface EncounterTable {
  method: string;
  levels: [min: number, max: number];
  requirement: string | null;
  encounters: Encounter[];
  /** What the creator's PDF says instead, when it disagrees with the game. */
  correction: string | null;
  /** The same for the levels alone. */
  documentedLevels: [min: number, max: number] | null;
}

export interface AreaSection {
  name: string | null;
  tables: EncounterTable[];
}

export interface PartyMember {
  species: string;
  /** The Mega Evolution its held stone triggers. */
  mega: string | null;
  level: number;
  /** More than one when the game picks at random. */
  abilities: string[];
  item: string | null;
  /** The same for all six stats, 0 to 31. */
  ivs: number;
  moves: string[];
  /** What the creator's PDF says instead, when it disagrees with the game. */
  correction: string | null;
}

export type PlaceKind = "route" | "town" | "landmark";

export interface Area {
  id: string;
  name: string;
  /** The French-flavoured road name, e.g. "Rivière Walk". */
  subtitle: string | null;
  kind: PlaceKind;
  chapter: number;
  sections: AreaSection[];
}

/** A Pokémon you could already have that should do well against a team. */
export interface Pick {
  species: string;
  /** Set when it needs this one of its two abilities to do as well as that. */
  ability: string | null;
  /** Opponents it should beat one on one, as positions in the party. */
  beats: number[];
  /** The moves it wins those with, most useful first. Four at most. */
  moves: string[];
  /** The stage you catch, which may be an earlier evolution. */
  from: string;
  /** Where you catch it. */
  place: string;
}

export type Rival = "calem" | "serena";
export type Starter = "chespin" | "fennekin" | "froakie";

/** Your rival's team depends on who the rival is and on the starter you picked. */
export interface BattleVariant {
  id: string;
  rival: Rival | null;
  starter: Starter | null;
  party: PartyMember[];
}

export interface Battle {
  id: string;
  name: string;
  role: string;
  group: "gym" | "flare" | "friend" | "league" | "chateau" | "postgame";
  place: string;
  specialty?: TypeName;
  badge?: string;
  /** File name of the trainer's portrait. */
  art?: string;
  chapter: number;
  /** The other half of a multi battle. */
  partner?: string;
  optional?: boolean;
  /** You use a borrowed Pokémon, so your own team doesn't matter. */
  lent?: boolean;
  /** What to know before walking in. */
  tip?: string;
  format: BattleFormat;
  /** Healing items the trainer can use during the battle. */
  healing: string[];
  /** One entry, unless the team depends on your choices. */
  variants: BattleVariant[];
  /** Footnotes from the creator's PDF. */
  notes: string[];
}

export type BattleFormat = "Single" | "Double" | "Triple" | "Rotation" | "Multi";

export type ItemCategory =
  "mega-stone" | "machine" | "evolution" | "held" | "berry" | "gem" | "fossil" | "key" | "other";

export interface ItemSource {
  /** Town, route or "Wild Pansear". */
  place: string;
  /** How you get it there: the shop, the person, the spot, the price. */
  detail: string;
  /** Chapter it first becomes available in; 10 is after the credits, null when it is down to luck. */
  chapter: number | null;
  /** True when the hack added this source, false when it is unchanged from X. */
  hack: boolean;
}

/** One counter whose stock the hack changed. */
export interface Shop {
  place: string;
  counter: string;
  chapter: number;
  stock: { item: string; price: number }[];
}

export interface Item {
  id: string;
  name: string;
  category: ItemCategory;
  effect: string;
  sources: ItemSource[];
  note: string | null;
}

export type SpecialKind = "starter" | "gift" | "trade" | "fossil" | "static" | "ambush";

/** A way to get a Pokémon that isn't a normal wild encounter. */
export interface SpecialEncounter {
  species: string;
  kind: SpecialKind;
  place: string;
  detail: string;
  /** "15", or "10 to 12" when it varies. */
  level: string | null;
  chapter: number;
  /** The battle you have to finish before you get it. */
  after?: string;
}

/** A place on the journey, with what to know and what to pick up there. */
export interface PlaceStop {
  place: string;
  kind: PlaceKind;
  /** Set when the place has its own page. */
  area: string | null;
  note: string | null;
  gets: string[];
  optional: boolean;
}

export interface BattleStop {
  battle: string;
}

export interface StoryChapter {
  chapter: number;
  stops: (PlaceStop | BattleStop)[];
}
