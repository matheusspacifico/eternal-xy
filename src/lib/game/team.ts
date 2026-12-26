import { defend, moveMatchup, type Defender, type Matchup } from "./matchup.ts";
import type { Move } from "./model.ts";
import { TYPES, type TypeName } from "./type-chart.ts";

export type TeamMove = Pick<Move, "id" | "name" | "type" | "category" | "power">;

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

/** Moves with computed power still need a place in the ranking; most land around here. */
const TYPICAL_POWER = 60;

/** The attacker's strongest option, weighing power, type matchup and the same-type bonus. */
export function bestHit(attacker: Fighter, defender: Defender): BestHit | null {
  let best: (BestHit & { strength: number }) | null = null;
  for (const move of attacker.moves) {
    if (move.category === "Status") continue;
    const matchup = moveMatchup(move, defender, attacker.ability);
    const sameType = attacker.types.includes(matchup.type) ? 1.5 : 1;
    const strength = (move.power ?? TYPICAL_POWER) * matchup.multiplier * sameType;
    if (!best || strength > best.strength) best = { move, matchup, strength };
  }
  return best && { move: best.move, matchup: best.matchup };
}

export interface Exchange {
  deals: BestHit | null;
  takes: BestHit | null;
}

export function exchange(mine: Fighter, theirs: Fighter): Exchange {
  return { deals: bestHit(mine, theirs), takes: bestHit(theirs, mine) };
}

/** Above zero the exchange favours you; below zero it favours them. */
export function advantage({ deals, takes }: Exchange): number {
  const step = (hit: BestHit | null) => {
    const multiplier = hit?.matchup.multiplier ?? 0;
    return multiplier === 0 ? -2.5 : Math.log2(multiplier);
  };
  return step(deals) - step(takes);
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
      member.moves.every(
        (move) =>
          move.category === "Status" ||
          moveMatchup(move, { types: [type] }, member.ability).multiplier < 2,
      ),
    ),
  );
}
