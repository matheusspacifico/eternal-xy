import { calculate, Generations, Move as CalcMove, Pokemon as CalcPokemon } from "@smogon/calc";
import { tableAccess } from "../../../src/lib/game/access.ts";
import { evolutionNeed } from "../../../src/lib/game/evolution-need.ts";
import type {
  Area,
  Battle,
  Evolution,
  Item,
  Learnset,
  Move,
  PartyMember,
  Pick,
  SpecialEncounter,
  Species,
  StoryChapter,
} from "../../../src/lib/game/model.ts";
import { effectiveness, type TypeName } from "../../../src/lib/game/type-chart.ts";
import { requireAbility, requireMove, requireSpecies } from "../lib/dex.ts";

/*
 * For every boss, plays out one-on-one duels between its party and everything you could own by
 * then, using Smogon's damage calculator. It is an estimate: your Pokémon are assumed to be at
 * the boss's top level with average IVs, no EVs, no item, and the best moves they can know.
 */

const PICKS_SHOWN = 6;
/** Move Reminder moves only count once you have been to Dendemille Town. */
const MOVE_REMINDER_CHAPTER = 7;

/** Moves that cost you the turn after, your own Pokémon, or that only work under some condition. */
const UNRELIABLE = new Set([
  "final-gambit",
  "return",
  "frustration",
  "overheat",
  "draco-meteor",
  "leaf-storm",
  "psycho-boost",
  "eruption",
  "water-spout",
  "hyper-beam",
  "giga-impact",
  "blast-burn",
  "frenzy-plant",
  "hydro-cannon",
  "rock-wrecker",
  "roar-of-time",
  "self-destruct",
  "explosion",
  "focus-punch",
  "dream-eater",
  "last-resort",
  "belch",
  "synchronoise",
  "future-sight",
  "doom-desire",
  "solar-beam",
  "sky-attack",
  "skull-bash",
  "razor-wind",
  "fly",
  "dig",
  "dive",
  "bounce",
  "phantom-force",
  "shadow-force",
  "freeze-shock",
  "ice-burn",
  "fake-out",
  "sucker-punch",
  "snore",
]);
/** Nobody needs to be told that Arceus is strong, and hunting one down isn't advice. */
const LEGENDARY = new Set([
  ...["articuno", "zapdos", "moltres", "mewtwo", "mew", "raikou", "entei", "suicune", "lugia"],
  ...["ho-oh", "celebi", "regirock", "regice", "registeel", "latias", "latios", "kyogre"],
  ...["groudon", "rayquaza", "jirachi", "deoxys", "uxie", "mesprit", "azelf", "dialga", "palkia"],
  ...["heatran", "regigigas", "giratina", "cresselia", "phione", "manaphy", "darkrai", "shaymin"],
  ...["arceus", "victini", "cobalion", "terrakion", "virizion", "tornadus", "thundurus"],
  ...["reshiram", "zekrom", "landorus", "kyurem", "keldeo", "meloetta", "genesect", "xerneas"],
  ...["yveltal", "zygarde", "diancie", "hoopa", "volcanion"],
]);
/** Abilities that make a Pokémon far worse than its stats suggest. */
const CRIPPLING = new Set(["truant", "slow-start", "defeatist"]);

const gen = Generations.get(6);

/** Aegislash attacks in Blade Forme and is hit in Shield Forme; the calculator has a name for that. */
function calcName(id: string): string {
  return id === "aegislash" ? "Aegislash-Both" : requireSpecies(id).name;
}

export interface PickData {
  species: Species[];
  areas: Area[];
  items: Item[];
  moves: Move[];
  evolutions: Evolution[];
  learnsets: Record<string, Learnset>;
  specials: SpecialEncounter[];
  story: StoryChapter[];
  machineMoves: Record<string, string>;
}

interface Origin {
  from: string;
  place: string;
}

/** Battles worth advising on: the story's, unless you are handed the Pokémon you fight with. */
export function battlesToPlan(battles: Battle[], story: StoryChapter[]): Battle[] {
  const inStory = new Set(
    story.flatMap(({ stops }) => stops.flatMap((s) => ("battle" in s ? [s.battle] : []))),
  );
  return battles.filter((battle) => inStory.has(battle.id) && !battle.lent);
}

export function findPicks(battle: Battle, party: PartyMember[], data: PickData): Pick[] {
  const level = Math.max(...party.map((member) => member.level));
  const moveById = new Map(data.moves.map((move) => [move.id, move]));
  const bosses = party.map((member) => {
    const species = requireSpecies(member.mega ?? member.species);
    const pokemon = new CalcPokemon(gen, calcName(member.mega ?? member.species), {
      level: member.level,
      ability: member.mega
        ? species.abilities["0"]
        : requireAbility(member.abilities[0]!).name,
      item: member.item ? data.items.find((item) => item.id === member.item)!.name : undefined,
      nature: "Serious",
      evs: {},
    });
    return { member, pokemon, moves: toCalcMoves(member.moves, moveById, false) };
  });

  const contenders = [...ownedBefore(battle, level, data)].flatMap(([id, origin]) => {
    if (LEGENDARY.has(id)) return [];
    const species = data.species.find((s) => s.id === id)!;
    const ability = species.abilities.find((a) => !CRIPPLING.has(a));
    if (!ability) return [];
    const moves = toCalcMoves(knownMoves(id, battle.chapter, level, data), moveById, true);
    if (moves.length === 0) return [];

    const mine = new CalcPokemon(gen, calcName(id), {
      level,
      ability: requireAbility(ability).name,
      nature: "Serious",
      evs: {},
      ivs: { hp: 15, atk: 15, def: 15, spa: 15, spd: 15, spe: 15 },
    });
    const duels = bosses.map((boss) => duel(mine, moves, boss.pokemon, boss.moves));
    const beats = duels.flatMap((result, i) => (result.margin > 0 ? [i] : []));
    if (beats.length === 0) return [];

    const pick: Pick = {
      species: id,
      beats,
      move: mostCommon(beats.map((i) => duels[i]!.move)),
      ...origin,
    };
    const margin = duels.reduce((sum, { margin }) => sum + Math.max(-2, Math.min(3, margin)), 0);
    return [{ pick, score: beats.length * 3 + margin }];
  });

  const families = new Set<string>();
  return contenders
    .sort((a, b) => b.score - a.score)
    .filter(({ pick }) => !families.has(pick.from) && families.add(pick.from))
    .slice(0, PICKS_SHOWN)
    .map(({ pick }) => pick);
}

interface NamedMove {
  id: string;
  accuracy: number;
  calc: CalcMove;
}

function toCalcMoves(ids: string[], moves: Map<string, Move>, strict: boolean): NamedMove[] {
  return ids.flatMap((id) => {
    const move = moves.get(id)!;
    if (move.category === "Status" || (strict && UNRELIABLE.has(id))) return [];
    const calc = new CalcMove(gen, requireMove(move.name).name);
    return [{ id, accuracy: (move.accuracy ?? 100) / 100, calc }];
  });
}

/** Only this many moves per matchup go through the full calculator. */
const CANDIDATE_MOVES = 4;

/** Average share of the target's HP one use of the best move takes, misses included. */
function bestAttack(attacker: CalcPokemon, defender: CalcPokemon, moves: NamedMove[]) {
  const promising = moves
    .map((move) => ({ move, promise: estimate(attacker, defender, move) }))
    .sort((a, b) => b.promise - a.promise)
    .slice(0, CANDIDATE_MOVES);

  let best = { id: "", share: 0 };
  for (const { move } of promising) {
    const { damage } = calculate(gen, attacker, defender, move.calc);
    const rolls = (Array.isArray(damage) ? damage.flat() : [damage]) as number[];
    const average = rolls.reduce((sum, roll) => sum + roll, 0) / rolls.length;
    const share = (average * move.accuracy) / defender.maxHP();
    if (share > best.share) best = { id: move.id, share };
  }
  return best;
}

/** Quick ranking from power, types and stats, to skip moves that can't be the best one. */
function estimate(attacker: CalcPokemon, defender: CalcPokemon, { calc, accuracy }: NamedMove) {
  const [attack, defense] =
    calc.category === "Physical"
      ? [attacker.stats.atk, defender.stats.def]
      : [attacker.stats.spa, defender.stats.spd];
  const type = calc.type as TypeName;
  const sameType = attacker.types.includes(calc.type) ? 1.5 : 1;
  const matchup = effectiveness(type, defender.types as TypeName[]);
  return (calc.bp || 60) * sameType * matchup * accuracy * (attack / defense);
}

/** Positive when you win, larger when you win with turns to spare. */
function duel(
  mine: CalcPokemon,
  myMoves: NamedMove[],
  theirs: CalcPokemon,
  theirMoves: NamedMove[],
): { margin: number; move: string } {
  const attack = bestAttack(mine, theirs, myMoves);
  if (attack.share === 0) return { margin: -3, move: "" };
  const answer = bestAttack(theirs, mine, theirMoves);

  let turnsToWin = Math.ceil(1 / attack.share);
  const survivesOnce = theirs.hasItem("Focus Sash") || theirs.hasAbility("Sturdy");
  if (turnsToWin === 1 && survivesOnce) turnsToWin = 2;
  const turnsToLose = answer.share === 0 ? 10 : Math.ceil(1 / answer.share);

  const scarf = theirs.hasItem("Choice Scarf") ? 1.5 : 1;
  const first = mine.stats.spe > theirs.stats.spe * scarf;
  // Moving first turns a tie into a win.
  return { margin: turnsToLose - turnsToWin + (first ? 1 : 0), move: attack.id };
}

function mostCommon(ids: string[]): string {
  const count = (id: string) => ids.filter((other) => other === id).length;
  return [...ids].sort((a, b) => count(b) - count(a))[0]!;
}

function knownMoves(id: string, chapter: number, level: number, data: PickData): string[] {
  const { levelUp, machines } = data.learnsets[id]!;
  const buyable = new Set(
    data.items
      .filter((i) => i.category === "machine" && i.sources.some((s) => (s.chapter ?? 99) <= chapter))
      .map((item) => item.id),
  );
  return [
    ...new Set([
      ...levelUp
        .filter((m) => m.level <= level && (m.level > 1 || chapter > MOVE_REMINDER_CHAPTER))
        .map((m) => m.move),
      ...machines.filter((machine) => buyable.has(machine)).map((m) => data.machineMoves[m]!),
    ]),
  ];
}

/** Places you have passed when the battle starts. */
function placesBefore(battleId: string, story: StoryChapter[]): Set<string> {
  const places = new Set<string>();
  for (const stop of story.flatMap(({ stops }) => stops)) {
    if (!("battle" in stop)) places.add(stop.place);
    else if (stop.battle === battleId) break;
  }
  return places;
}

/** Everything that can be on your team when the battle starts, with where its family is caught. */
function ownedBefore(battle: Battle, level: number, data: PickData): Map<string, Origin> {
  const visited = placesBefore(battle.id, data.story);
  const owned = new Map<string, Origin>();

  for (const area of data.areas.filter(({ name }) => visited.has(name))) {
    for (const table of area.sections.flatMap(({ tables }) => tables)) {
      if (tableAccess(area, table).chapter > battle.chapter) continue;
      for (const { species, rate, levels } of table.encounters) {
        // Rare legendaries are a hunt of their own, not advice.
        if (rate < 4 || levels[0] > level) continue;
        for (const id of species) if (!owned.has(id)) owned.set(id, { from: id, place: area.name });
      }
    }
  }
  for (const { species, place, chapter } of data.specials) {
    const reached = chapter < battle.chapter || (chapter === battle.chapter && visited.has(place));
    if (reached && !owned.has(species)) owned.set(species, { from: species, place });
  }

  for (let grown = true; grown; ) {
    grown = false;
    for (const evolution of data.evolutions) {
      const origin = owned.get(evolution.from);
      if (!origin || owned.has(evolution.to)) continue;
      if (!canEvolve(evolution, battle.chapter, level, data)) continue;
      owned.set(evolution.to, origin);
      grown = true;
    }
  }
  return owned;
}

function canEvolve(
  { from, method }: Evolution,
  chapter: number,
  level: number,
  data: PickData,
): boolean {
  const need = evolutionNeed(method);
  switch (need.kind) {
    case "level":
      return need.level <= level;
    case "item":
      return isItemAvailable(need.name, chapter, data);
    case "move":
      return data.learnsets[from]!.levelUp.some(
        (m) => m.move === need.id && m.level > 1 && m.level <= level,
      );
    case "route-13":
      return chapter > 5;
    case "nothing":
      return true;
  }
}

function isItemAvailable(name: string, chapter: number, data: PickData): boolean {
  const item = data.items.find((i) => i.name === name);
  if (!item) return false;
  if (item.sources.some((source) => (source.chapter ?? 99) <= chapter)) return true;
  const holders = data.species
    .filter((s) => s.heldItems.some((held) => held.item === item.id && held.rate >= 50))
    .map((s) => s.id);
  return data.areas.some((area) =>
    area.sections.some(({ tables }) =>
      tables.some(
        (table) =>
          tableAccess(area, table).chapter <= chapter &&
          table.encounters.some(({ species }) => species.some((id) => holders.includes(id))),
      ),
    ),
  );
}
