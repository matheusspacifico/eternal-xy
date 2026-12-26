import { defend, moveTypeFor, type Defender } from "./matchup.ts";
import type { Move, PartyMember, Species } from "./model.ts";
import { TYPES, type TypeName } from "./type-chart.ts";

/** A party member with its ids resolved, as the analysis and the pages need it. */
export interface Opponent {
  member: PartyMember;
  species: Species;
  mega: Species | null;
  moves: Move[];
}

/** The form you fight: the AI Mega Evolves as soon as the holder comes out. */
export function battleForm({ member, species, mega }: Opponent): Defender {
  if (mega) return { types: mega.types, ability: mega.abilities[0] };
  // When the game picks the ability at random, plan for the plain type chart.
  const ability = member.abilities.length === 1 ? member.abilities[0] : null;
  return { types: species.types, ability, item: member.item };
}

export interface AttackRating {
  type: TypeName;
  /** One multiplier per opponent, in party order. */
  multipliers: number[];
  /** Opponents hit for more than normal damage. */
  strongAgainst: number;
}

/**
 * What one matchup adds to a type's usefulness. You bring a type for what it beats and switch
 * out of its bad matchups, so a strong hit counts for more than a resisted one costs.
 */
function weigh(multiplier: number): number {
  if (multiplier === 0) return -0.75;
  if (multiplier < 1) return multiplier <= 0.25 ? -0.6 : -0.35;
  if (multiplier === 1) return 0;
  return multiplier >= 3 ? 2.2 : 1;
}

/** Every attacking type against the whole party, most useful first. */
export function rateAttacks(party: Opponent[]): AttackRating[] {
  const rated = TYPES.map((type) => {
    const multipliers = party.map((opponent) => defend(type, battleForm(opponent)).multiplier);
    return {
      type,
      multipliers,
      strongAgainst: multipliers.filter((m) => m > 1).length,
      total: multipliers.reduce((sum, m) => sum + weigh(m), 0),
    };
  });
  return rated
    .sort((a, b) => b.total - a.total || b.strongAgainst - a.strongAgainst)
    .map(({ type, multipliers, strongAgainst }) => ({ type, multipliers, strongAgainst }));
}

/** Up to three attacking types worth bringing. Fewer when nothing else hits anyone hard. */
export function typesToBring(party: Opponent[]): TypeName[] {
  return rateAttacks(party)
    .filter(({ strongAgainst }) => strongAgainst > 0)
    .slice(0, 3)
    .map(({ type }) => type);
}

export interface Threat {
  type: TypeName;
  /** Indexes into the party of everyone with a damaging move of this type. */
  from: number[];
}

/** The attacking types you will face, most common first. */
export function listThreats(party: Opponent[]): Threat[] {
  const threats = new Map<TypeName, Set<number>>();
  party.forEach((opponent, i) => {
    const { ability } = battleForm(opponent);
    for (const move of opponent.moves) {
      if (move.category === "Status") continue;
      const type = moveTypeFor(move, ability);
      threats.set(type, (threats.get(type) ?? new Set()).add(i));
    }
  });
  return [...threats]
    .map(([type, from]) => ({ type, from: [...from] }))
    .sort((a, b) => b.from.length - a.from.length || TYPES.indexOf(a.type) - TYPES.indexOf(b.type));
}

export interface Warning {
  label: string;
  /** What to do about it, or what it means. */
  advice: string;
  entries: { opponent: number; because: string }[];
}

interface WarningRule {
  label: string;
  advice: string;
  items?: string[];
  abilities?: string[];
  moves?: string[];
}

/** The patterns that lose battles when you do not see them coming, worst first. */
const RULES: WarningRule[] = [
  {
    label: "Punishes super-effective hits",
    advice: "Knock it out in one hit or use neutral moves: a survivor gets +2 Attack and Sp. Atk.",
    items: ["weakness-policy"],
  },
  {
    label: "Survives one hit from full HP",
    advice: "Deal a little damage first, or use a move that hits more than once.",
    items: ["focus-sash"],
    abilities: ["sturdy"],
  },
  {
    label: "Puts you to sleep",
    advice: "Lead with something you can spare. Grass types are immune to powders and Spore.",
    moves: ["spore", "sleep-powder", "lovely-kiss", "hypnosis", "yawn"],
  },
  {
    label: "Gets stronger every turn",
    advice: "Attack straight away. Each free turn makes the rest of the fight harder.",
    moves: [
      "swords-dance",
      "nasty-plot",
      "dragon-dance",
      "quiver-dance",
      "shell-smash",
      "calm-mind",
      "cosmic-power",
      "bulk-up",
      "coil",
      "curse",
      "work-up",
      "agility",
      "rock-polish",
    ],
    abilities: ["speed-boost", "moxie"],
  },
  {
    label: "Can move before you",
    advice: "Being faster doesn't help against these.",
    moves: [
      "sucker-punch",
      "aqua-jet",
      "quick-attack",
      "fake-out",
      "ice-shard",
      "shadow-sneak",
      "vacuum-wave",
    ],
    abilities: ["prankster", "gale-wings"],
  },
  {
    label: "Faster than it looks",
    advice: "Choice Scarf adds 50% Speed but locks it into one move, so switch into that move.",
    items: ["choice-scarf"],
  },
  {
    label: "Changes the weather or field",
    advice: "Weather from an ability lasts 5 turns in Gen 6, or 8 with the matching rock.",
    abilities: ["drought", "drizzle", "snow-warning", "sand-stream"],
    moves: ["rain-dance", "sunny-day", "trick-room", "tailwind", "sticky-web", "spikes"],
  },
  {
    label: "Hurts you for touching it",
    advice: "Use special moves or physical moves that don't make contact.",
    items: ["rocky-helmet"],
    abilities: ["iron-barbs", "rough-skin", "flame-body", "static"],
  },
  {
    label: "Stops you from switching",
    advice: "Only Flying types, Ghost types and Pokémon with Levitate can leave.",
    abilities: ["arena-trap"],
  },
];

export function listWarnings(
  party: Opponent[],
  nameOf: (kind: "item" | "ability" | "move", id: string) => string,
): Warning[] {
  return RULES.flatMap((rule) => {
    const entries = party.flatMap((opponent, i) => {
      const { member, mega } = opponent;
      // A Mega Evolution trades the listed ability for its own on the first turn.
      const abilities = mega ? [...member.abilities, mega.abilities[0]!] : member.abilities;
      const reasons = [
        ...(rule.items?.includes(member.item ?? "") ? [nameOf("item", member.item!)] : []),
        ...abilities
          .filter((id) => rule.abilities?.includes(id))
          .map((id) => nameOf("ability", id)),
        ...member.moves.filter((id) => rule.moves?.includes(id)).map((id) => nameOf("move", id)),
      ];
      return reasons.length > 0 ? [{ opponent: i, because: reasons.join(", ") }] : [];
    });
    return entries.length > 0 ? [{ label: rule.label, advice: rule.advice, entries }] : [];
  });
}
