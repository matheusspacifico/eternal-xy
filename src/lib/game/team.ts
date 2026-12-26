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
    const power = (move.power ?? TYPICAL_POWER) * expectedHits(move, attacker.ability);
    const strength = power * reliability(move.id) * sameType * matchup.multiplier;
    return { move, matchup, strength };
  });
  const usable = hits.filter(({ move, strength }) => strength > 0 && isDependable(move));
  const [best] = (usable.length > 0 ? usable : hits).sort((a, b) => b.strength - a.strength);
  return best ? { move: best.move, matchup: best.matchup } : null;
}

export interface Exchange {
  deals: BestHit | null;
  takes: BestHit | null;
}

export function exchange(mine: Fighter, theirs: Fighter): Exchange {
  return {
    deals: bestHit(mine, theirs),
    // Their weather falls on you too. What a move costs its user doesn't make its hit any softer.
    takes: bestHit(theirs, { ...mine, weather: theirs.weather }, () => 1),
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
        ? [{ index, sure: isDependable(deals.move), score: advantage({ deals, takes }) }]
        : [],
    )
    .sort((a, b) => Number(b.sure) - Number(a.sure) || b.score - a.score);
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
