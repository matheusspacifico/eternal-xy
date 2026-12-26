import {
  calculate,
  Field,
  Generations,
  Move as CalcMove,
  Pokemon as CalcPokemon,
} from "@smogon/calc";
import { moveTypeFor, type Weather } from "../../../src/lib/game/matchup.ts";
import type { Move } from "../../../src/lib/game/model.ts";
import { effectiveness, type TypeName } from "../../../src/lib/game/type-chart.ts";
import { requireMove, requireSpecies } from "../lib/dex.ts";

/*
 * Plays a one-on-one fight turn by turn with Smogon's damage calculator. Both sides just attack:
 * no switching and no status moves. Damage is the average roll with misses counted in, tilted
 * slightly against you, so that a win doesn't hang on a lucky one.
 */

export const gen = Generations.get(6);

/** How far your hits fall short of the average, and theirs exceed it. Rolls vary by about 8%. */
const BAD_LUCK = 0.05;
/** More turns than this is a stalemate, not a win. */
const MAX_TURNS = 12;

type Stat = "atk" | "def" | "spa" | "spd" | "spe";
type Stages = Partial<Record<Stat, number>>;

export interface Attack {
  id: string;
  accuracy: number;
  /** Its type once Pixilate and the like have had their say. */
  type: TypeName;
  calc: CalcMove;
  /** What each use does to the user's and the target's own stats, when it always does. */
  user: Stages;
  target: Stages;
}

export interface Fighter {
  pokemon: CalcPokemon;
  /** What hits land on once it has attacked. Only Aegislash changes shape. */
  exposed: CalcPokemon;
  attacks: Attack[];
  /** Lowers your Attack as it comes out, or as it Mega Evolves. */
  intimidates: boolean;
}

type Build = ConstructorParameters<typeof CalcPokemon>[2];

export function makeFighter(
  speciesId: string,
  build: Build,
  moves: Move[],
  intimidates = build?.ability === "Intimidate",
): Fighter {
  const make = (name: string) =>
    // Without a gender the calculator assumes both sides are male, and Rivalry always pays off.
    new CalcPokemon(gen, name, { nature: "Serious", evs: {}, gender: "N", ...build });
  const aegislash = speciesId === "aegislash";
  const name = requireSpecies(speciesId).name;
  const pokemon = make(aegislash ? "Aegislash-Shield" : name);
  return {
    pokemon,
    exposed: aegislash ? make("Aegislash-Blade") : pokemon,
    attacks: moves.flatMap((move) => (move.category === "Status" ? [] : [toAttack(move, build)])),
    intimidates,
  };
}

function toAttack(move: Move, build: Build): Attack {
  const known = requireMove(move.name);
  // Sheer Force gives up every added effect for power, the sure ones too.
  const certain =
    known.secondary?.chance === 100 && build?.ability !== "Sheer Force" ? known.secondary : null;
  const sign = build?.ability === "Contrary" ? -1 : 1;
  const user = { ...(known.self?.boosts ?? certain?.self?.boosts) } as Stages;
  for (const stat of Object.keys(user) as Stat[]) user[stat]! *= sign;
  return {
    id: move.id,
    accuracy: hitChance(move, build),
    type: moveTypeFor(move, build?.ability?.toLowerCase().replaceAll(" ", "-")),
    calc: new CalcMove(gen, known.name, { ability: build?.ability }),
    user,
    target: (certain?.boosts ?? {}) as Stages,
  };
}

function hitChance({ accuracy, category }: Move, build: Build): number {
  if (accuracy === null || build?.ability === "No Guard") return 1;
  const eyes = build?.ability === "Compound Eyes" ? 1.3 : 1;
  const hustle = build?.ability === "Hustle" && category === "Physical" ? 0.8 : 1;
  const lens = build?.item === "Wide Lens" ? 1.1 : 1;
  return Math.min(1, (accuracy / 100) * eyes * hustle * lens);
}

/** The shape a fighter attacks in. */
const attacking = ({ exposed }: Fighter) => exposed;

const WEATHER = { sun: "Sun", rain: "Rain", sand: "Sand", hail: "Hail" } as const;

/** Moves that can't miss in one kind of weather. */
const SURE_IN: Record<string, Weather> = { blizzard: "hail", thunder: "rain", hurricane: "rain" };

const chanceToHit = ({ id, accuracy }: Attack, weather: Weather | null) =>
  weather && SURE_IN[id] === weather ? 1 : accuracy;

/** Average share of the target's HP one use takes. */
function share(from: Fighter, onto: CalcPokemon, attack: Attack, weather: Weather | null): number {
  const field = new Field(weather ? { weather: WEATHER[weather] } : {});
  const { damage } = calculate(gen, attacking(from), onto, attack.calc, field);
  // Moves that strike more than once come back as one list of rolls per strike.
  const strikes = (Array.isArray(damage) && Array.isArray(damage[0]) ? damage : [damage]) as (
    number | number[]
  )[];
  const total = strikes.reduce<number>((sum, rolls) => sum + mean([rolls].flat()), 0);
  return (total * chanceToHit(attack, weather)) / onto.maxHP();
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

interface Hit {
  attack: Attack;
  /** How often it lands, already counted in the numbers below. */
  chance: number;
  /** Against a target that is still untouched, and against one that isn't. */
  fresh: number;
  worn: number;
}

/** The first hit is weaker when a berry, Multiscale or a shield takes the edge off it. */
function measure(from: Fighter, onto: Fighter, attack: Attack, weather: Weather | null): Hit {
  const fresh = share(from, onto.pokemon, attack, weather);
  const chance = chanceToHit(attack, weather);
  const worn = onto.exposed.clone();
  const softened = worn.hasAbility("Multiscale") || /Berry$/.test(worn.item ?? "");
  if (!softened && onto.exposed === onto.pokemon) return { attack, chance, fresh, worn: fresh };
  worn.originalCurHP = worn.maxHP() - 1;
  if (softened && worn.item) worn.item = undefined;
  return { attack, chance, fresh, worn: share(from, worn, attack, weather) };
}

/** Every attack that does something to this target, in numbers. */
function hitsOn(onto: Fighter, from: Fighter, weather: Weather | null): Hit[] {
  return from.attacks
    .map((attack) => measure(from, onto, attack, weather))
    .filter(({ fresh, worn }) => Math.max(fresh, worn) > 0);
}

/** Someone standing in the ring: what is left of them, and what the fight has done to them. */
interface Side {
  fighter: Fighter;
  hp: number;
  untouched: boolean;
  hasAttacked: boolean;
  stages: Record<Stat, number>;
  enraged: boolean;
  ateSitrus: boolean;
  usedHerb: boolean;
  luck: number;
}

const enter = (fighter: Fighter, luck: number): Side => ({
  fighter,
  luck,
  hp: 1,
  untouched: true,
  hasAttacked: false,
  stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
  enraged: false,
  ateSitrus: false,
  usedHerb: false,
});

const factor = (stage: number) => (stage >= 0 ? (2 + stage) / 2 : 2 / (2 - stage));

function change(side: Side, by: Stages) {
  const drops = Object.values(by).some((amount) => amount < 0);
  const restores = drops && !side.usedHerb && side.fighter.pokemon.hasItem("White Herb");
  if (restores) side.usedHerb = true;
  for (const [stat, amount] of Object.entries(by) as [Stat, number][]) {
    if (restores && amount < 0) continue;
    side.stages[stat] = Math.max(-6, Math.min(6, side.stages[stat] + amount));
  }
}

function priorityOf({ fighter: { pokemon } }: Side, hit: Hit | undefined): number {
  if (!hit) return 0;
  const { priority, type } = hit.attack.calc;
  return priority + (type === "Flying" && pokemon.hasAbility("Gale Wings") ? 1 : 0);
}

const SPEED_WEATHER: Record<string, Weather> = {
  "Swift Swim": "rain",
  Chlorophyll: "sun",
  "Sand Rush": "sand",
};

function speedOf({ fighter: { pokemon }, stages }: Side, weather: Weather | null): number {
  const scarf = pokemon.hasItem("Choice Scarf") ? 1.5 : 1;
  const rush = weather && SPEED_WEATHER[pokemon.ability ?? ""] === weather ? 2 : 1;
  return pokemon.stats.spe * scarf * rush * factor(stages.spe);
}

function strike(from: Side, onto: Side, { attack, chance, fresh, worn }: Hit) {
  const { calc, accuracy } = attack;
  const user = from.fighter.pokemon;
  const target = onto.fighter.pokemon;
  const [power, guard]: [Stat, Stat] =
    calc.category === "Physical" ? ["atk", "def"] : ["spa", "spd"];

  // Aegislash is soft from its first attack on, everything else from the first hit it takes.
  const changesShape = onto.fighter.exposed !== target;
  const isFresh = changesShape ? !onto.hasAttacked : onto.untouched;
  const boosts = factor(from.stages[power]) / factor(onto.stages[guard]);
  let dealt = (isFresh ? fresh : worn) * boosts * from.luck;
  if (from.enraged) dealt *= 2;
  // Never count on them missing with a hit that would finish you.
  if (from.luck > 1 && dealt / chance >= onto.hp) dealt /= chance;

  const endures = target.hasItem("Focus Sash") || target.hasAbility("Sturdy");
  if (onto.hp === 1 && dealt >= 1 && endures && calc.hits === 1) dealt = 0.99;
  dealt = Math.min(dealt, onto.hp);

  onto.hp -= dealt;
  onto.untouched = false;
  if (onto.hp > 0) {
    change(onto, attack.target);
    const matchup = effectiveness(attack.type, target.types as TypeName[]);
    if (target.hasItem("Weakness Policy") && matchup > 1) onto.enraged = true;
    if (target.hasItem("Sitrus Berry") && !onto.ateSitrus && onto.hp <= 0.5) {
      onto.ateSitrus = true;
      onto.hp += 0.25;
    }
  }

  // What the attack costs, or gives back to, the one who used it.
  const exchange = target.maxHP() / user.maxHP();
  const part = ([share, of]: [number, number]) => (dealt * exchange * share) / of;
  const shielded = user.hasAbility("Magic Guard");
  if (calc.drain) from.hp = Math.min(1, from.hp + part(calc.drain));
  if (!shielded) {
    if (calc.recoil && !user.hasAbility("Rock Head")) from.hp -= part(calc.recoil);
    if (calc.hasCrashDamage) from.hp -= (1 - accuracy) / 2;
    if (user.hasItem("Life Orb")) from.hp -= 0.1;
    if (calc.flags.contact) {
      if (target.hasItem("Rocky Helmet")) from.hp -= 1 / 6;
      if (target.hasAbility("Rough Skin", "Iron Barbs")) from.hp -= 1 / 8;
    }
  }
  change(from, attack.user);
  from.hasAttacked = true;
}

/** Who hail and sand leave alone. */
const SAFE_IN: Partial<Record<Weather, { types: string[]; abilities: string[] }>> = {
  hail: { types: ["Ice"], abilities: ["Magic Guard", "Overcoat", "Ice Body", "Snow Cloak"] },
  sand: {
    types: ["Rock", "Ground", "Steel"],
    abilities: ["Magic Guard", "Overcoat", "Sand Veil", "Sand Rush", "Sand Force"],
  },
};

function endTurn(side: Side, weather: Weather | null) {
  const { pokemon } = side.fighter;
  const safe = weather && SAFE_IN[weather];
  if (
    safe &&
    !pokemon.types.some((type) => safe.types.includes(type)) &&
    !pokemon.hasAbility(...safe.abilities)
  ) {
    side.hp -= 1 / 16;
    if (side.hp <= 0) return;
  }
  const heals =
    pokemon.hasItem("Leftovers") || (pokemon.hasItem("Black Sludge") && pokemon.hasType("Poison"));
  if (heals) side.hp = Math.min(1, side.hp + 1 / 16);
  if (pokemon.hasAbility("Speed Boost")) change(side, { spe: 1 });
}

function intimidate(from: Side, onto: Side) {
  const { pokemon } = onto.fighter;
  if (!from.fighter.intimidates || pokemon.hasAbility("Clear Body", "Hyper Cutter")) return;
  // Defiant ends one stage up: +2 for the drop.
  change(onto, { atk: pokemon.hasAbility("Contrary", "Defiant") ? 1 : -1 });
  if (pokemon.hasAbility("Competitive")) change(onto, { spa: 2 });
}

/** Above zero when you win, and larger the more HP you have left. Below zero when you don't. */
function fight(
  mine: Fighter,
  myHit: Hit,
  theirs: Fighter,
  answers: Hit[],
  weather: Weather | null,
) {
  const me = enter(mine, 1 - BAD_LUCK);
  const them = enter(theirs, 1 + BAD_LUCK);
  const strongest = strongestOf(answers);
  intimidate(me, them);
  intimidate(them, me);

  for (let turn = 0; turn < MAX_TURNS && me.hp > 0 && them.hp > 0; turn++) {
    // A quick move that finishes you beats a strong one that comes too late.
    const finisher = answers.find((hit) => priorityOf(them, hit) > 0 && hit.worn >= me.hp);
    const answer = finisher ?? strongest;
    const haste = priorityOf(me, myHit) - priorityOf(them, answer);
    const iAmFirst = haste !== 0 ? haste > 0 : speedOf(me, weather) > speedOf(them, weather);

    if (iAmFirst) strike(me, them, myHit);
    if (answer && them.hp > 0 && me.hp > 0) strike(them, me, answer);
    if (!iAmFirst && me.hp > 0 && them.hp > 0) strike(me, them, myHit);
    if (me.hp > 0) endTurn(me, weather);
    if (them.hp > 0) endTurn(them, weather);
  }
  return them.hp <= 0 && me.hp > 0 ? 1 + 2 * me.hp : -1 - Math.max(0, them.hp);
}

/** With Protean it is hit back as the type of the move it used, not as its own. */
function retype(fighter: Fighter, attack: Attack | undefined): Fighter {
  if (!attack || !fighter.pokemon.hasAbility("Protean")) return fighter;
  const exposed = fighter.pokemon.clone();
  exposed.species = { ...exposed.species, types: [attack.calc.type] };
  exposed.types = [attack.calc.type];
  return { ...fighter, exposed };
}

const strongestOf = (hits: Hit[]): Hit | undefined => [...hits].sort((a, b) => b.worn - a.worn)[0];

/** How the fight goes with each of your attacks, by move id. */
export function duel(mine: Fighter, theirs: Fighter, weather: Weather | null): Map<string, number> {
  const usual = hitsOn(mine, theirs, weather);
  return new Map(
    hitsOn(theirs, mine, weather).map((hit) => {
      const me = retype(mine, hit.attack);
      const answers = me === mine ? usual : hitsOn(me, theirs, weather);
      const them = retype(theirs, strongestOf(answers)?.attack);
      const landed = them === theirs ? hit : measure(me, them, hit.attack, weather);
      return [hit.attack.id, fight(me, landed, them, answers, weather)];
    }),
  );
}
