import { WEATHER_ABILITY } from "./battle-analysis.ts";
import { defend, moveMatchup, type Defender, type Matchup } from "./matchup.ts";
import type { Move } from "./model.ts";
import { dependability, expectedHits } from "./move-traits.ts";
import { TYPES, type TypeName } from "./type-chart.ts";

export type TeamMove = Pick<
  Move,
  "id" | "name" | "type" | "category" | "power" | "hits" | "traits"
>;

/** A Pokémon on either side of a battle, reduced to what a matchup needs. */
export interface Fighter extends Defender {
  name: string;
  sprite: number;
  moves: TeamMove[];
}

export interface BestHit {
  move: TeamMove;
  matchup: Matchup;
  /** Power with everything counted in, to tell equal multipliers apart. */
  strength: number;
}

/** Hidden Power's type depends on IVs the guide doesn't know, so nothing counts it. */
export const isTypeUnknown = ({ id }: TeamMove) => id === "hidden-power";

/** The moves whose damage can be worked out. */
export function attacksOf({ moves }: Fighter): TeamMove[] {
  return moves.filter((move) => move.category !== "Status" && !isTypeUnknown(move));
}

/** False for moves that only work in special cases. They are named when nothing else does damage. */
const isDependable = ({ id }: TeamMove) => dependability(id) >= 0.5;

/** Moves with computed power still need a place in the ranking; most land around here. */
const TYPICAL_POWER = 60;

/** Acrobatics hits twice as hard from empty hands, and a Flying Gem is used up first. */
function powerOf({ id, power }: TeamMove, { item }: Fighter): number {
  if (id === "acrobatics" && (!item || item === "flying-gem")) return 110;
  return power ?? TYPICAL_POWER;
}

/** The attacker's strongest option, weighing everything the guide knows except stats. */
export function bestHit(
  attacker: Fighter,
  defender: Defender,
  reliability: (moveId: string) => number = dependability,
): BestHit | null {
  const hits = attacksOf(attacker).map((move) => {
    const matchup = moveMatchup(move, defender, attacker.ability);
    const fixed = move.traits?.includes("fixed");
    const sameType = !fixed && attacker.types.includes(matchup.type) ? 1.5 : 1;
    const power = powerOf(move, attacker) * expectedHits(move, attacker.ability);
    // Aerilate and its kin strengthen the Normal moves they change. Normalize doesn't.
    const boost = matchup.type !== move.type && attacker.ability !== "normalize" ? 1.3 : 1;
    const strength = power * boost * reliability(move.id) * sameType * matchup.multiplier;
    return { move, matchup, strength };
  });
  const usable = hits.filter(({ move, strength }) => strength > 0 && isDependable(move));
  const [best] = (usable.length > 0 ? usable : hits).sort((a, b) => b.strength - a.strength);
  return best ?? null;
}

export interface Exchange {
  deals: BestHit | null;
  takes: BestHit | null;
}

/** Weather does nothing while one of these is out. No opponent has them. */
const CANCELS_WEATHER = ["cloud-nine", "air-lock"];

export function exchange(mine: Fighter, theirs: Fighter): Exchange {
  const ability = mine.ability ?? "";
  // The weather falls on both of you: theirs if their team brings any, or else yours.
  const weather = CANCELS_WEATHER.includes(ability)
    ? null
    : (theirs.weather ?? WEATHER_ABILITY[ability] ?? null);
  return {
    deals: bestHit(mine, { ...theirs, weather }),
    // What a move costs its user doesn't make its hit any softer.
    takes: bestHit(theirs, { ...mine, weather }, () => 1),
  };
}

/** Above zero the exchange favours you; below zero it favours them. */
export function advantage({ deals, takes }: Exchange): number {
  const step = (hit: BestHit | null) => {
    const multiplier = hit?.matchup.multiplier ?? 0;
    return multiplier === 0 ? -2.5 : Math.log2(multiplier);
  };
  return step(deals) - step(takes);
}

/** Who should face an opponent: the position of the best exchange, if anyone can hurt it. */
export function bestAnswer(exchanges: Exchange[]): number | undefined {
  const [best] = exchanges
    .flatMap(({ deals, takes }, index) =>
      deals && deals.matchup.multiplier > 0
        ? [
            {
              index,
              sure: isDependable(deals.move),
              score: advantage({ deals, takes }),
              edge: deals.strength - (takes?.strength ?? 0),
            },
          ]
        : [],
    )
    .sort((a, b) => Number(b.sure) - Number(a.sure) || b.score - a.score || b.edge - a.edge);
  return best?.index;
}

export interface Weakness {
  type: TypeName;
  weak: number[];
  resist: number[];
}

/** Attacking types that threaten the team as a whole, most dangerous first. */
export function sharedWeaknesses(team: Defender[]): Weakness[] {
  return TYPES.map((type) => {
    const multipliers = team.map((member) => defend(type, member).multiplier);
    const pick = (test: (m: number) => boolean) =>
      multipliers.flatMap((m, i) => (test(m) ? [i] : []));
    return {
      type,
      weak: pick((m) => m > 1),
      resist: pick((m) => m < 1),
      damage: multipliers.reduce((sum, m) => sum + m, 0),
    };
  })
    .filter(({ weak, resist }) => weak.length >= 2 && weak.length > resist.length)
    .sort((a, b) => b.damage - a.damage)
    .map(({ type, weak, resist }) => ({ type, weak, resist }));
}

/** Defending types that nobody on the team can hit for double damage. */
export function coverageGaps(team: Fighter[]): TypeName[] {
  return TYPES.filter((type) =>
    team.every((member) =>
      attacksOf(member).every(
        (move) => moveMatchup(move, { types: [type] }, member.ability).multiplier < 2,
      ),
    ),
  );
}
