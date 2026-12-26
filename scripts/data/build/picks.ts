import { gatesOn, tableAccess } from "../../../src/lib/game/access.ts";
import { ownWeather, teamWeather, WEATHER_ABILITY } from "../../../src/lib/game/battle-analysis.ts";
import { evolutionNeed } from "../../../src/lib/game/evolution-need.ts";
import type { Weather } from "../../../src/lib/game/matchup.ts";
import type {
  Area,
  Battle,
  EncounterTable,
  Evolution,
  Item,
  ItemSource,
  Learnset,
  Move,
  PartyMember,
  Pick,
  SpecialEncounter,
  Species,
  StoryChapter,
} from "../../../src/lib/game/model.ts";
import { dependability } from "../../../src/lib/game/move-traits.ts";
import { requireAbility } from "../lib/dex.ts";
import { duel, makeFighter, type Fighter } from "./duel.ts";

/*
 * For every boss, plays out one-on-one duels between its party and everything you could own by
 * then. It is an estimate: your Pokémon are assumed to be at the boss's top level with average
 * IVs, no EVs, no item, and the best four moves they can know.
 */

const PICKS_SHOWN = 6;
const MOVES_KNOWN = 4;
/** Move Reminder moves only count once you have been to Dendemille Town. */
const MOVE_REMINDER_CHAPTER = 7;
/** What a duel you can't win counts for. */
const LOST = -3;

/** Their power or type depends on something nobody can plan for. */
const UNPREDICTABLE = new Set(["return", "frustration", "hidden-power"]);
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
/** With 1 HP, a Rocky Helmet or a turn of Toxic ends it, which a damage calculator can't see. */
const TOO_FRAGILE = new Set(["shedinja"]);
/** Your rival waits halfway through Victory Road, so its later caves are still ahead. */
const STILL_AHEAD: Record<string, string[]> = {
  "rival-victory-road": ["Third cave", "Waterfall area", "Final cave"],
};
/** Abilities that make a Pokémon far worse than its stats suggest. */
const CRIPPLING = new Set(["truant", "slow-start", "defeatist", "zen-mode"]);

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

/** Battles worth advising on: the story's, unless you are handed the Pokémon you fight with. */
export function battlesToPlan(battles: Battle[], story: StoryChapter[]): Battle[] {
  const inStory = new Set(
    story.flatMap(({ stops }) => stops.flatMap((s) => ("battle" in s ? [s.battle] : []))),
  );
  return battles.filter((battle) => inStory.has(battle.id) && !battle.lent);
}

// --- Where you are when the battle starts ----------------------------------------------------

export interface Progress {
  chapter: number;
  /** Places of this chapter behind you. "Lumiose City, north half" counts as Lumiose City. */
  passed: Set<string>;
  /** Battles behind you. */
  won: Set<string>;
}

export function progressBefore(battleId: string, story: StoryChapter[]): Progress {
  const won = new Set<string>();
  const before = new Set<string>();
  for (const { chapter, stops } of story) {
    const here = stops.flatMap((stop) => ("battle" in stop ? [] : [stop.place.split(",")[0]!]));
    // Places this chapter doesn't lead to are a trip back, which you can make from its start.
    const passed = new Set([...before].filter((place) => !here.includes(place)));
    for (const stop of stops) {
      if (!("battle" in stop)) passed.add(stop.place.split(",")[0]!);
      else if (stop.battle === battleId) return { chapter, passed, won };
      else won.add(stop.battle);
    }
    for (const place of here) before.add(place);
  }
  throw new Error(`${battleId} is not on the journey`);
}

/** Earlier chapters are behind you. In this one, only the places you have passed are. */
function reached(
  { place, chapter }: { place: string | null; chapter: number | null },
  now: Progress,
): boolean {
  if (chapter === null || chapter > now.chapter) return false;
  return chapter < now.chapter || place === null || now.passed.has(place);
}

/** The area is behind you, and so is whatever hands you the rod or lifts the roadblock. */
function isTableReached(area: Area, table: EncounterTable, now: Progress): boolean {
  const entry = { place: area.name, chapter: area.chapter };
  return [entry, ...gatesOn(area, table)].every((gate) => reached(gate, now));
}

/** Every Poké Mart restocks with your badges, and a Gym Leader's prize is yours at once. */
function hasSource({ place, detail, chapter }: ItemSource, now: Progress): boolean {
  const atOnce = place === "Every Poké Mart" || detail.startsWith("Prize for beating");
  return reached({ place: atOnce ? null : place, chapter }, now);
}

// --- What you can own by then ----------------------------------------------------------------

export interface Origin {
  from: string;
  place: string;
  chapter: number;
  /** How often you meet it there, in percent. */
  rate: number;
  /** Every stage it goes through, with the levels at which it learns moves as that one. */
  stages: { id: string; since: number; until: number }[];
}

/** Everything that can be on your team when the battle starts, with where its family is caught. */
export function ownedBefore(
  now: Progress,
  level: number,
  data: PickData,
  starter: string | null = null,
): Map<string, Origin> {
  const owned = new Map<string, Origin>();
  for (const area of data.areas) {
    for (const table of area.sections.flatMap(({ tables }) => tables)) {
      if (!isTableReached(area, table, now)) continue;
      const { chapter } = tableAccess(area, table);
      for (const { species, rate, levels } of table.encounters) {
        // Rare legendaries are a hunt of their own, not advice.
        if (rate < 4 || levels[0] > level) continue;
        for (const id of species) {
          if (!owned.has(id)) {
            const stages = [{ id, since: levels[0], until: level }];
            owned.set(id, { from: id, place: area.name, chapter, rate, stages });
          }
        }
      }
    }
  }
  for (const { species, place, chapter, after, level: caught } of data.specials) {
    // You only ever had one of the three.
    if (starter && place === "Aquacorde Town" && species !== starter) continue;
    const yours = after ? now.won.has(after) : reached({ place, chapter }, now);
    if (!yours || owned.has(species)) continue;
    const stages = [{ id: species, since: parseInt(caught ?? "1"), until: level }];
    owned.set(species, { from: species, place, chapter, rate: 100, stages });
  }

  for (let grown = true; grown;) {
    grown = false;
    for (const evolution of data.evolutions) {
      const origin = owned.get(evolution.from);
      const wild = owned.get(evolution.to);
      // Raising a common one beats hunting for its rare evolution.
      if (!origin || (wild && (wild.from !== evolution.to || origin.rate < 2 * wild.rate)))
        continue;
      if (!canEvolve(evolution, origin, now, level, data)) continue;
      const need = evolutionNeed(evolution.method);
      const last = origin.stages.at(-1)!;
      const since = Math.max(last.since, need.kind === "level" ? need.level : 0);
      // An evolution by level ends the stage; one by item or friendship can wait.
      const until = need.kind === "level" ? since : level;
      const stages = [
        ...origin.stages.slice(0, -1),
        { ...last, until },
        { id: evolution.to, since, until: level },
      ];
      owned.set(evolution.to, { ...origin, stages });
      grown = true;
    }
  }
  return owned;
}

function canEvolve(
  { from, method }: Evolution,
  origin: Origin,
  now: Progress,
  level: number,
  data: PickData,
): boolean {
  const need = evolutionNeed(method);
  switch (need.kind) {
    case "level":
      return need.level <= level;
    case "item":
      return isItemReached(need.name, now, data);
    case "move":
      return data.learnsets[from]!.levelUp.some(
        (m) => m.move === need.id && m.level > 1 && m.level <= level,
      );
    case "route-13":
      return reached({ place: "Route 13", chapter: 4 }, now);
    case "nothing": {
      if (!method.includes("happiness")) return true;
      // Friendship takes a chapter of walking and battling together, or two from zero.
      const { friendship } = data.species.find((s) => s.id === from)!;
      return now.chapter - origin.chapter >= (friendship < 70 ? 2 : 1);
    }
  }
}

function isItemReached(name: string, now: Progress, data: PickData): boolean {
  const item = data.items.find((i) => i.name === name);
  if (!item) return false;
  if (item.sources.some((source) => hasSource(source, now))) return true;
  const holders = data.species
    .filter((s) => s.heldItems.some((held) => held.item === item.id && held.rate >= 50))
    .map((s) => s.id);
  return data.areas.some((area) =>
    area.sections.some(({ tables }) =>
      tables.some(
        (table) =>
          isTableReached(area, table, now) &&
          table.encounters.some(({ species }) => species.some((id) => holders.includes(id))),
      ),
    ),
  );
}

export function knownMoves(
  id: string,
  now: Progress,
  level: number,
  data: PickData,
  { stages }: Origin,
): string[] {
  const { machines } = data.learnsets[id]!;
  const owned = new Set(
    data.items
      .filter((i) => i.category === "machine" && i.sources.some((s) => hasSource(s, now)))
      .map((item) => item.id),
  );
  return [
    ...new Set([
      ...stages.flatMap(({ id: stage, since, until }, i) => {
        const known = data.learnsets[stage]!.levelUp;
        if (now.chapter > MOVE_REMINDER_CHAPTER)
          return known.filter((m) => m.level <= level).map((m) => m.move);
        const list = known.filter((m) => m.level <= until);
        // A wild one knows the last four moves up to its level; what it skipped is gone.
        const wild = i === 0 ? list.filter((m) => m.level <= since).slice(-4) : [];
        return [...wild, ...list.filter((m) => m.level >= since && m.level > 1)].map((m) => m.move);
      }),
      ...machines.filter((machine) => owned.has(machine)).map((m) => data.machineMoves[m]!),
    ]),
  ];
}

// --- The duels -------------------------------------------------------------------------------

interface Boss {
  fighter: Fighter;
  /** The weather it sets itself, and the weather its team fights in otherwise. */
  own: Weather | null;
  around: Weather | null;
}

export function findPicks(
  battle: Battle,
  party: PartyMember[],
  data: PickData,
  starter: string | null = null,
): Pick[] {
  const now = progressBefore(battle.id, data.story);
  const level = Math.max(...party.map((member) => member.level));
  const speciesById = new Map(data.species.map((s) => [s.id, s]));
  const moveById = new Map(data.moves.map((move) => [move.id, move]));
  const bosses = toBosses(battle, party, speciesById, moveById, data.items);

  const reachable = { ...data, areas: withoutLaterParts(data.areas, battle) };
  const contenders = [...ownedBefore(now, level, reachable, starter)].flatMap(([id, origin]) => {
    const { from, place } = origin;
    if (LEGENDARY.has(id) || TOO_FRAGILE.has(id)) return [];
    const { abilities } = speciesById.get(id)!;
    const moves = knownMoves(id, now, level, data, origin)
      .filter((move) => dependability(move) === 1 && !UNPREDICTABLE.has(move))
      .map((move) => moveById.get(move)!);

    const results = abilities
      .filter((ability) => !CRIPPLING.has(ability))
      .map((ability) => play(id, ability, level, moves, bosses))
      .sort((a, b) => b.score - a.score);
    const [best, other] = results;
    if (!best || best.beats.length === 0) return [];

    const { beats, ability } = best;
    // Worth naming when the other ability wins fewer duels, or cripples it.
    const known = best.moves.map((move) => moveById.get(move)!);
    const same = other ? play(id, other.ability, level, known, bosses).beats : [];
    const matters = beats.some((i) => !same.includes(i));
    const pick: Pick = {
      species: id,
      ability: abilities.length > 1 && matters ? ability : null,
      beats,
      moves: best.moves,
      from,
      place,
    };
    return [{ pick, score: best.score }];
  });

  const families = new Set<string>();
  return contenders
    .sort((a, b) => b.score - a.score)
    .filter(({ pick }) => !families.has(pick.from) && families.add(pick.from))
    .slice(0, PICKS_SHOWN)
    .map(({ pick }) => pick);
}

function withoutLaterParts(areas: Area[], { id, place }: Battle): Area[] {
  const ahead = STILL_AHEAD[id];
  if (!ahead) return areas;
  return areas.map((area) =>
    area.name === place
      ? { ...area, sections: area.sections.filter(({ name }) => !ahead.includes(name!)) }
      : area,
  );
}

function toBosses(
  battle: Battle,
  party: PartyMember[],
  speciesById: Map<string, Species>,
  moveById: Map<string, Move>,
  items: Item[],
): Boss[] {
  const opponents = party.map((member) => ({
    member,
    species: speciesById.get(member.species)!,
    mega: member.mega ? speciesById.get(member.mega)! : null,
    moves: member.moves.map((move) => moveById.get(move)!),
  }));
  const around = teamWeather(opponents, battle.format);
  return opponents.map(({ member, species, mega, moves }, i) => {
    const ability = mega ? mega.abilities[0]! : member.abilities[0]!;
    const build = {
      level: member.level,
      ivs: allSix(member.ivs),
      ability: requireAbility(ability).name,
      item: items.find((item) => item.id === member.item)?.name,
    };
    return {
      fighter: makeFighter(
        (mega ?? species).id,
        build,
        moves,
        [ability, member.abilities[0]].includes("intimidate"),
      ),
      own: ownWeather(opponents[i]!),
      around: around[i]!,
    };
  });
}

const allSix = (iv: number) => ({ hp: iv, atk: iv, def: iv, spa: iv, spd: iv, spe: iv });

function play(id: string, ability: string, level: number, moves: Move[], bosses: Boss[]) {
  const mine = makeFighter(
    id,
    { level, ability: requireAbility(ability).name, ivs: allSix(15) },
    moves,
  );
  // Whoever comes in last decides the weather; the boss's own setter is given the benefit.
  const outcomes = bosses.map(({ fighter, own, around }) =>
    duel(mine, fighter, own ?? WEATHER_ABILITY[ability] ?? around),
  );

  const known = chooseMoves(outcomes);
  const answers = outcomes.map((margins) =>
    known.reduce(
      (best, move) => {
        const margin = margins.get(move) ?? LOST;
        return margin > best.margin ? { move, margin } : best;
      },
      { move: "", margin: LOST },
    ),
  );
  const beats = answers.flatMap(({ margin }, i) => (margin > 0 ? [i] : []));
  const wins = (move: string) => beats.filter((i) => answers[i]!.move === move).length;
  return {
    ability,
    beats,
    moves: known.filter((move) => wins(move) > 0).sort((a, b) => wins(b) - wins(a)),
    score: beats.length * 3 + answers.reduce((sum, { margin }) => sum + margin, 0),
  };
}

/** The four moves that do best against the whole team, added one at a time. */
function chooseMoves(outcomes: Map<string, number>[]): string[] {
  const candidates = [...new Set(outcomes.flatMap((margins) => [...margins.keys()]))];
  const total = (moves: string[]) =>
    outcomes.reduce(
      (sum, margins) => sum + Math.max(LOST, ...moves.map((move) => margins.get(move) ?? LOST)),
      0,
    );
  const chosen: string[] = [];
  while (chosen.length < MOVES_KNOWN) {
    const [next] = candidates
      .filter((move) => !chosen.includes(move))
      .map((move) => ({ move, worth: total([...chosen, move]) }))
      .sort((a, b) => b.worth - a.worth);
    if (!next || next.worth <= total(chosen)) break;
    chosen.push(next.move);
  }
  return chosen;
}
