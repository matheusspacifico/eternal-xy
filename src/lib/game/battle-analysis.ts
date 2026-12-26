import { defend, moveTypeFor, type Defender, type Matchup } from "./matchup.ts";
import type { BattleFormat, Move, PartyMember, Species } from "./model.ts";
import { TYPES, type TypeName } from "./type-chart.ts";

export type Weather = "sun" | "rain" | "sand" | "hail";

/** A party member with its ids resolved, as the analysis and the pages need it. */
export interface Opponent {
  member: PartyMember;
  species: Species;
  mega: Species | null;
  moves: Move[];
  /** The weather you fight it in, when its own team brings it. See teamWeather. */
  weather: Weather | null;
}

/** The form you fight: the AI Mega Evolves as soon as the holder comes out. */
export function battleForm({ member, species, mega }: Omit<Opponent, "weather">): Defender {
  if (mega) return { types: mega.types, ability: mega.abilities[0] };
  // When the game picks the ability at random, plan for the plain type chart.
  const ability = member.abilities.length === 1 ? member.abilities[0] : null;
  return { types: species.types, ability, item: member.item };
}

export const WEATHER_ABILITY: Record<string, Weather> = {
  drought: "sun",
  drizzle: "rain",
  "sand-stream": "sand",
  "snow-warning": "hail",
};
const WEATHER_MOVE: Record<string, Weather> = {
  "sunny-day": "sun",
  "rain-dance": "rain",
  sandstorm: "sand",
  hail: "hail",
};

/** How many Pokémon a team sends out first. */
const LEADS: Record<BattleFormat, number> = {
  Single: 1,
  Double: 2,
  Triple: 3,
  Rotation: 3,
  Multi: 1,
};

/**
 * The weather each opponent fights in thanks to its own team's abilities: for everyone when a lead
 * brings it, and otherwise only while the one with the ability is out.
 */
export function teamWeather(
  party: Omit<Opponent, "weather">[],
  format: BattleFormat,
): (Weather | null)[] {
  const own = party.map((opponent) => WEATHER_ABILITY[battleForm(opponent).ability ?? ""] ?? null);
  const opening = own.slice(0, LEADS[format]).find((weather) => weather !== null) ?? null;
  return own.map((weather) => weather ?? opening);
}

const WEATHER_SCALE: Partial<Record<Weather, Partial<Record<TypeName, number>>>> = {
  sun: { Fire: 1.5, Water: 0.5 },
  rain: { Water: 1.5, Fire: 0.5 },
};

/** What an attacking type does to an opponent, with everything its team brings counted. */
export function hitOn(opponent: Opponent, type: TypeName): Matchup {
  const matchup = defend(type, battleForm(opponent));
  const scale = opponent.weather ? WEATHER_SCALE[opponent.weather]?.[type] : undefined;
  if (!scale || matchup.multiplier === 0) return matchup;
  return {
    type,
    multiplier: matchup.multiplier * scale,
    because: opponent.weather === "sun" ? "Sun" : "Rain",
  };
}

const WEATHER_WORDS: Partial<Record<Weather, string>> = {
  sun: "sun, which halves Water moves and makes Fire moves stronger",
  rain: "rain, which halves Fire moves and makes Water moves stronger",
};

/** Names the weather already counted in the numbers; null when none of it changes them. */
export function describeWeather(party: Opponent[]): string | null {
  const weather = party.map((opponent) => opponent.weather).find((w) => w && WEATHER_WORDS[w]);
  if (!weather) return null;
  const everyone = party.every((opponent) => opponent.weather === weather);
  const owner = party.find((opponent) => opponent.weather === weather)!;
  const whose = everyone ? "their" : `${(owner.mega ?? owner.species).name}'s`;
  return `${whose} ${WEATHER_WORDS[weather]}`;
}

export interface AttackRating {
  type: TypeName;
  /** One multiplier per opponent, in party order. */
  multipliers: number[];
  /** Opponents it hits hard. */
  strongAgainst: number;
}

/** Dry Skin's extra 25% on a neutral hit is nice to have, not a reason to bring Fire. */
const isStrong = (multiplier: number) => multiplier >= 1.5;

/**
 * What one matchup adds to a type's usefulness. You bring a type for what it beats and switch
 * out of its bad matchups, so a strong hit counts for more than a resisted one costs.
 */
function weigh(multiplier: number): number {
  if (multiplier === 0) return -0.75;
  if (multiplier < 1) return multiplier <= 0.25 ? -0.6 : -0.35;
  if (!isStrong(multiplier)) return multiplier - 1;
  return multiplier >= 3 ? 2.2 : 1;
}

/** Every attacking type against the whole party, most useful first. */
export function rateAttacks(party: Opponent[]): AttackRating[] {
  const rated = TYPES.map((type) => {
    const multipliers = party.map((opponent) => hitOn(opponent, type).multiplier);
    return {
      type,
      multipliers,
      strongAgainst: multipliers.filter(isStrong).length,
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

/** Every weather a team can set up, by ability or by move, the opponent's own first. */
function weathersAround(opponent: Opponent, party: Opponent[]): Weather[] {
  return [opponent, ...party].flatMap((member) =>
    [
      WEATHER_ABILITY[battleForm(member).ability ?? ""] ?? [],
      member.moves.flatMap(({ id }) => WEATHER_MOVE[id] ?? []),
    ].flat(),
  );
}

const WEATHER_BALL: Record<Weather, TypeName> = {
  sun: "Fire",
  rain: "Water",
  sand: "Rock",
  hail: "Ice",
};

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
      const [weather] = move.id === "weather-ball" ? weathersAround(opponent, party) : [];
      const type = weather ? WEATHER_BALL[weather] : moveTypeFor(move, ability);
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

type NameOf = (kind: "item" | "ability" | "move", id: string) => string;

interface WarningRule {
  label: string;
  advice: string;
  items?: string[];
  abilities?: string[];
  moves?: string[];
  /** For patterns that take more than having one thing. Returns the reasons to show. */
  when?: (opponent: Opponent, party: Opponent[], nameOf: NameOf) => string[];
}

/** Each halves the first super-effective hit of its type. */
const RESIST_BERRIES: Record<string, TypeName> = {
  "babiri-berry": "Steel",
  "charti-berry": "Rock",
  "chople-berry": "Fighting",
  "coba-berry": "Flying",
  "colbur-berry": "Dark",
  "haban-berry": "Dragon",
  "kasib-berry": "Ghost",
  "kebia-berry": "Poison",
  "occa-berry": "Fire",
  "passho-berry": "Water",
  "payapa-berry": "Psychic",
  "rindo-berry": "Grass",
  "roseli-berry": "Fairy",
  "shuca-berry": "Ground",
  "tanga-berry": "Bug",
  "wacan-berry": "Electric",
  "yache-berry": "Ice",
};

/** Moves that weaken their user, which Contrary turns into a boost. */
const WEAKENS_USER = ["close-combat", "draco-meteor", "leaf-storm", "overheat", "superpower"];

const WEATHER_SPEED: Record<string, Weather> = {
  chlorophyll: "sun",
  "sand-rush": "sand",
  "swift-swim": "rain",
};
const ONE_USE_ITEM = /-(berry|gem|herb)$|^(focus-sash|weakness-policy|air-balloon|red-card)$/;

/** The patterns that lose battles when you do not see them coming, worst first. */
const RULES: WarningRule[] = [
  {
    label: "Traps you and drains your HP",
    advice:
      "You can't switch for 4 or 5 turns and lose HP on each one. Ghost types can still leave, and so can anyone with U-turn, Volt Switch or Baton Pass.",
    moves: ["infestation", "magma-storm"],
  },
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
    label: "Takes half damage at full HP",
    advice: "Chip it with a weak hit first, then finish it in one blow.",
    abilities: ["multiscale"],
  },
  {
    label: "Halves one super-effective hit",
    advice:
      "The berry works once, on the first super-effective hit of that type, so don't count on a knockout with it.",
    when: (opponent, _, nameOf) => {
      const { item } = opponent.member;
      const type = item ? RESIST_BERRIES[item] : undefined;
      if (!type || defend(type, battleForm(opponent)).multiplier <= 1) return [];
      return [nameOf("item", item!), type];
    },
  },
  {
    label: "Throws your damage back",
    advice: "Counter answers physical moves only, so use special ones. Metal Burst answers both.",
    moves: ["counter", "metal-burst"],
  },
  {
    label: "Takes you down with it",
    advice: "Once it gets low, finish it with something you can spare.",
    moves: ["destiny-bond", "explosion"],
  },
  {
    label: "Has a one-hit knockout move",
    advice: "It lands 3 times in 10, and never on a Pokémon with Sturdy or a higher level.",
    moves: ["fissure"],
  },
  {
    label: "Puts you to sleep",
    advice: "Lead with something you can spare. Grass types are immune to powders and Spore.",
    moves: ["spore", "sleep-powder", "lovely-kiss", "hypnosis", "yawn", "sing"],
  },
  {
    label: "Gets stronger every turn",
    advice: "Attack straight away. Each free turn makes the rest of the fight harder.",
    moves: [
      "acid-armor",
      "agility",
      "belly-drum",
      "bulk-up",
      "calm-mind",
      "charge-beam",
      "coil",
      "cosmic-power",
      "cotton-guard",
      "defense-curl",
      "dragon-dance",
      "flame-charge",
      "growth",
      "hone-claws",
      "nasty-plot",
      "power-up-punch",
      "quiver-dance",
      "rock-polish",
      "shell-smash",
      "swords-dance",
      "tail-glow",
      "withdraw",
      "work-up",
    ],
    abilities: ["speed-boost", "moxie"],
    when: (opponent, _, nameOf) => {
      const { types, ability } = battleForm(opponent);
      const boosts =
        ability === "contrary" ? opponent.moves.filter(({ id }) => WEAKENS_USER.includes(id)) : [];
      // From a Ghost type, Curse hurts you instead.
      const curse = !types.includes("Ghost") && opponent.moves.some(({ id }) => id === "curse");
      return [
        ...(boosts.length > 0 ? [nameOf("ability", "contrary")] : []),
        ...boosts.map(({ id }) => nameOf("move", id)),
        ...(curse ? [nameOf("move", "curse")] : []),
      ];
    },
  },
  {
    label: "Can move before you",
    advice: "Being faster doesn't help against these.",
    abilities: ["prankster", "gale-wings"],
    when: ({ moves }) =>
      moves
        .filter(({ priority, category }) => priority > 0 && category !== "Status")
        .map(({ name }) => name),
  },
  {
    label: "Faster than it looks",
    advice: "Choice Scarf adds half its Speed again but locks it into one move.",
    items: ["choice-scarf"],
  },
  {
    label: "Can double its Speed",
    advice:
      "Swift Swim and Chlorophyll need the right weather and Unburden a used-up item. Tailwind lasts 4 turns.",
    moves: ["tailwind"],
    when: (opponent, party, nameOf) => {
      const { ability, item } = battleForm(opponent);
      const weather = WEATHER_SPEED[ability ?? ""];
      const ready = weather
        ? weathersAround(opponent, party).includes(weather)
        : ability === "unburden" && ONE_USE_ITEM.test(item ?? "");
      return ready ? [nameOf("ability", ability!)] : [];
    },
  },
  {
    label: "Reverses who goes first",
    advice: "In Trick Room the slowest Pokémon moves first, for 5 turns.",
    moves: ["trick-room"],
  },
  {
    label: "Changes type when it attacks",
    advice:
      "It becomes the type of the move it just used, so what hits it hard changes from turn to turn.",
    abilities: ["protean"],
  },
  {
    label: "Blocks ball and bomb moves",
    advice: "Shadow Ball, Sludge Bomb, Energy Ball, Seed Bomb, Focus Blast and Aura Sphere fail.",
    abilities: ["bulletproof"],
  },
  {
    label: "Turns your Fire moves against you",
    advice: "On a turn it uses Powder, your Fire move fails and costs you a quarter of your HP.",
    moves: ["powder"],
  },
  {
    label: "Halves your damage for a while",
    advice:
      "Reflect weakens physical moves and Light Screen special ones, for 5 turns, or 8 with Light Clay. Brick Break clears both.",
    moves: ["reflect", "light-screen"],
  },
  {
    label: "Changes the weather",
    advice:
      "It lasts 5 turns, or 8 with the matching rock. Sun strengthens Fire and halves Water, and rain does the opposite.",
    abilities: ["drought", "drizzle", "snow-warning", "sand-stream"],
    moves: ["sunny-day", "rain-dance", "hail"],
  },
  {
    label: "Strengthens its Electric moves",
    advice: "Electric Terrain adds 50% for 5 turns, for anyone touching the ground.",
    moves: ["electric-terrain"],
  },
  {
    label: "Punishes switching in",
    advice: "Once it is set up, switch as little as you can. Rapid Spin and Defog clear it.",
    moves: ["spikes", "stealth-rock", "sticky-web"],
  },
  {
    label: "Punishes contact",
    advice: "Use special moves or physical moves that don't make contact.",
    items: ["rocky-helmet"],
    abilities: ["iron-barbs", "rough-skin", "flame-body", "static"],
    moves: ["spiky-shield", "kings-shield"],
  },
  {
    label: "Stops you from switching",
    advice: "Only Flying types, Ghost types and Pokémon with Levitate can leave.",
    abilities: ["arena-trap"],
  },
];

export function listWarnings(party: Opponent[], nameOf: NameOf): Warning[] {
  return RULES.flatMap((rule) => {
    const entries = party.flatMap((opponent, i) => {
      const { member, mega } = opponent;
      // A Mega Evolution trades the listed ability for its own before anyone moves.
      const abilities = mega ? [mega.abilities[0]!] : member.abilities;
      const reasons = [
        ...(rule.items?.includes(member.item ?? "") ? [nameOf("item", member.item!)] : []),
        ...abilities
          .filter((id) => rule.abilities?.includes(id))
          .map((id) => nameOf("ability", id)),
        ...member.moves.filter((id) => rule.moves?.includes(id)).map((id) => nameOf("move", id)),
        ...(rule.when?.(opponent, party, nameOf) ?? []),
      ];
      return reasons.length > 0 ? [{ opponent: i, because: reasons.join(", ") }] : [];
    });
    return entries.length > 0 ? [{ label: rule.label, advice: rule.advice, entries }] : [];
  });
}
