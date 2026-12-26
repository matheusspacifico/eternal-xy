import {
  calculate,
  Field,
  Generations,
  Move as CalcMove,
  Pokemon as CalcPokemon,
} from "@smogon/calc";
import type { Weather } from "../../../src/lib/game/battle-analysis.ts";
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
/** Only this many moves per matchup go through the full calculator. */
const CANDIDATE_MOVES = 4;

type Stat = "atk" | "def" | "spa" | "spd" | "spe";
type Stages = Partial<Record<Stat, number>>;

export interface Attack {
  id: string;
  accuracy: number;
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
}

type Build = ConstructorParameters<typeof CalcPokemon>[2];

export function makeFighter(speciesId: string, build: Build, moves: Move[]): Fighter {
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
  };
}

function toAttack(move: Move, build: Build): Attack {
  const known = requireMove(move.name);
  const certain = known.secondary?.chance === 100 ? known.secondary : null;
  const sign = build?.ability === "Contrary" ? -1 : 1;
  const user = { ...(known.self?.boosts ?? certain?.self?.boosts) } as Stages;
  for (const stat of Object.keys(user) as Stat[]) user[stat]! *= sign;
  return {
    id: move.id,
    accuracy: (move.accuracy ?? 100) / 100,
    calc: new CalcMove(gen, known.name, { ability: build?.ability }),
    user,
    target: (certain?.boosts ?? {}) as Stages,
  };
}

/** The shape a fighter attacks in. */
const attacking = ({ exposed }: Fighter) => exposed;

const WEATHER = { sun: "Sun", rain: "Rain", sand: "Sand", hail: "Hail" } as const;

/** Average share of the target's HP one use takes. */
function share(from: Fighter, onto: CalcPokemon, attack: Attack, weather: Weather | null): number {
  const field = new Field(weather ? { weather: WEATHER[weather] } : {});
  const { damage } = calculate(gen, attacking(from), onto, attack.calc, field);
  // Moves that strike more than once come back as one list of rolls per strike.
  const strikes = (Array.isArray(damage) && Array.isArray(damage[0]) ? damage : [damage]) as (
    number | number[]
  )[];
  const total = strikes.reduce<number>((sum, rolls) => sum + mean([rolls].flat()), 0);
  return (total * attack.accuracy) / onto.maxHP();
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

interface Hit {
  attack: Attack;
  /** Against a target that is still untouched, and against one that isn't. */
  fresh: number;
  worn: number;
}

/** The first hit is weaker when a berry, Multiscale or a shield takes the edge off it. */
function measure(from: Fighter, onto: Fighter, attack: Attack, weather: Weather | null): Hit {
  const fresh = share(from, onto.pokemon, attack, weather);
  const worn = onto.exposed.clone();
  const softened = worn.hasAbility("Multiscale") || /Berry$/.test(worn.item ?? "");
  if (!softened && onto.exposed === onto.pokemon) return { attack, fresh, worn: fresh };
  worn.originalCurHP = worn.maxHP() - 1;
  if (softened && worn.item) worn.item = undefined;
  return { attack, fresh, worn: share(from, worn, attack, weather) };
}

/** Quick ranking from power, types and stats, to skip moves that can't be the best one. */
function promise(from: Fighter, onto: Fighter, { calc, accuracy }: Attack): number {
  const [attack, defense] =
    calc.category === "Physical"
      ? [attacking(from).stats.atk, onto.pokemon.stats.def]
      : [attacking(from).stats.spa, onto.pokemon.stats.spd];
  const sameType = from.pokemon.types.includes(calc.type) ? 1.5 : 1;
  const matchup = effectiveness(calc.type as TypeName, onto.pokemon.types as TypeName[]);
  return (calc.bp || 60) * calc.hits * sameType * matchup * accuracy * (attack / defense);
}

function bestHits(from: Fighter, onto: Fighter, weather: Weather | null): Hit[] {
  return from.attacks
    .map((attack) => ({ attack, worth: promise(from, onto, attack) }))
    .sort((a, b) => b.worth - a.worth)
    .slice(0, CANDIDATE_MOVES)
    .map(({ attack }) => measure(from, onto, attack, weather))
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

function strike(from: Side, onto: Side, { attack, fresh, worn }: Hit) {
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

  const endures = target.hasItem("Focus Sash") || target.hasAbility("Sturdy");
  if (onto.hp === 1 && dealt >= 1 && endures && calc.hits === 1) dealt = 0.99;
  dealt = Math.min(dealt, onto.hp);

  onto.hp -= dealt;
  onto.untouched = false;
  if (onto.hp > 0) {
    change(onto, attack.target);
    const matchup = effectiveness(calc.type as TypeName, target.types as TypeName[]);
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

function endTurn(side: Side) {
  const { pokemon } = side.fighter;
  const heals =
    pokemon.hasItem("Leftovers") || (pokemon.hasItem("Black Sludge") && pokemon.hasType("Poison"));
  if (heals) side.hp = Math.min(1, side.hp + 1 / 16);
  if (pokemon.hasAbility("Speed Boost")) change(side, { spe: 1 });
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
  const [strongest] = [...answers].sort((a, b) => b.worn - a.worn);

  for (let turn = 0; turn < MAX_TURNS && me.hp > 0 && them.hp > 0; turn++) {
    // A quick move that finishes you beats a strong one that comes too late.
    const finisher = answers.find((hit) => priorityOf(them, hit) > 0 && hit.worn >= me.hp);
    const answer = finisher ?? strongest;
    const haste = priorityOf(me, myHit) - priorityOf(them, answer);
    const iAmFirst = haste !== 0 ? haste > 0 : speedOf(me, weather) > speedOf(them, weather);

    if (iAmFirst) strike(me, them, myHit);
    if (answer && them.hp > 0 && me.hp > 0) strike(them, me, answer);
    if (!iAmFirst && me.hp > 0 && them.hp > 0) strike(me, them, myHit);
    if (me.hp > 0) endTurn(me);
    if (them.hp > 0) endTurn(them);
  }
  return them.hp <= 0 && me.hp > 0 ? 1 + 2 * me.hp : -1 - Math.max(0, them.hp);
}

/** How the fight goes with each of your better moves, by move id. */
export function duel(mine: Fighter, theirs: Fighter, weather: Weather | null): Map<string, number> {
  const answers = bestHits(theirs, mine, weather);
  return new Map(
    bestHits(mine, theirs, weather).map((hit) => [
      hit.attack.id,
      fight(mine, hit, theirs, answers, weather),
    ]),
  );
}
