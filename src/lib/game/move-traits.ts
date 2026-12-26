import type { Move } from "./model.ts";

/** Fail unless something else happens first, or take your own Pokémon down with them. */
const CONDITIONAL = new Set([
  "belch",
  "bide",
  "counter",
  "dream-eater",
  "explosion",
  "fake-out",
  "final-gambit",
  "fling",
  "focus-punch",
  "last-resort",
  "metal-burst",
  "mirror-coat",
  "natural-gift",
  "self-destruct",
  "snore",
  "spit-up",
  "synchronoise",
]);

/** Take two turns, cost you the next one, get weaker with use, or can be made to miss. */
const DEMANDING = new Set([
  "blast-burn",
  "bounce",
  "dig",
  "dive",
  "doom-desire",
  "draco-meteor",
  "eruption",
  "fly",
  "freeze-shock",
  "frenzy-plant",
  "future-sight",
  "giga-impact",
  "hydro-cannon",
  "hyper-beam",
  "ice-burn",
  "leaf-storm",
  "overheat",
  "phantom-force",
  "psycho-boost",
  "razor-wind",
  "roar-of-time",
  "rock-wrecker",
  "shadow-force",
  "skull-bash",
  "sky-attack",
  "solar-beam",
  "sucker-punch",
  "water-spout",
]);

/** How much of a move's power you can count on, turn after turn. */
export function dependability(moveId: string): number {
  if (CONDITIONAL.has(moveId)) return 0.1;
  if (DEMANDING.has(moveId)) return 0.5;
  return 1;
}

/** Strikes to expect from one use. Moves that hit two to five times average three. */
export function expectedHits({ hits }: Pick<Move, "hits">, ability?: string | null): number {
  if (!hits) return 1;
  const [fewest, most] = hits;
  return fewest === most || ability === "skill-link" ? most : 3;
}
