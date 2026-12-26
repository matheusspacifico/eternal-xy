import type { MoveTrait } from "./model.ts";
import { effectiveness, TYPES, type TypeName } from "./type-chart.ts";

export type Weather = "sun" | "rain" | "sand" | "hail";

export interface Defender {
  types: readonly TypeName[];
  /** Ability id, e.g. "thick-fat". */
  ability?: string | null;
  /** Held item id, e.g. "air-balloon". */
  item?: string | null;
  /** The weather it is hit in. */
  weather?: Weather | null;
}

export interface Matchup {
  type: TypeName;
  multiplier: number;
  /** What moved the multiplier away from the plain type chart. */
  because?: string;
}

const ABILITY_IMMUNITY: Record<string, { type: TypeName; name: string }> = {
  levitate: { type: "Ground", name: "Levitate" },
  "flash-fire": { type: "Fire", name: "Flash Fire" },
  "water-absorb": { type: "Water", name: "Water Absorb" },
  "storm-drain": { type: "Water", name: "Storm Drain" },
  "dry-skin": { type: "Water", name: "Dry Skin" },
  "volt-absorb": { type: "Electric", name: "Volt Absorb" },
  "lightning-rod": { type: "Electric", name: "Lightning Rod" },
  "motor-drive": { type: "Electric", name: "Motor Drive" },
  "sap-sipper": { type: "Grass", name: "Sap Sipper" },
};

const ABILITY_SCALE: Record<string, { types: TypeName[]; by: number; name: string }> = {
  "thick-fat": { types: ["Fire", "Ice"], by: 0.5, name: "Thick Fat" },
  heatproof: { types: ["Fire"], by: 0.5, name: "Heatproof" },
  "dry-skin": { types: ["Fire"], by: 1.25, name: "Dry Skin" },
};

const SUPER_EFFECTIVE_GUARD: Record<string, string> = {
  filter: "Filter",
  "solid-rock": "Solid Rock",
};

const TRAIT_IMMUNITY: Record<string, { trait: MoveTrait; name: string }> = {
  bulletproof: { trait: "ball", name: "Bulletproof" },
  soundproof: { trait: "sound", name: "Soundproof" },
};

interface WeatherEffect {
  name: string;
  scale: Partial<Record<TypeName, number>>;
}

/** Sand and hail change no type's damage. */
const WEATHER_EFFECT: Partial<Record<Weather, WeatherEffect>> = {
  sun: { name: "Sun", scale: { Fire: 1.5, Water: 0.5 } },
  rain: { name: "Rain", scale: { Fire: 0.5, Water: 1.5 } },
};

/** Attackers with one of these hit as if the target had no ability. */
const IGNORES_ABILITIES = new Set(["mold-breaker", "teravolt", "turboblaze"]);

/** Ids can come from an edited save, and every object answers to names like "constructor". */
function lookUp<T>(table: Record<string, T>, id: string | null | undefined): T | undefined {
  return id && Object.hasOwn(table, id) ? table[id] : undefined;
}

/**
 * What one attacking type does to a Pokémon once its ability, held item and the weather are counted.
 * One-use items such as type-resist berries are left out: they change a single hit, so the
 * interface lists them as warnings instead of folding them into the number.
 */
export function defend(attacking: TypeName, defender: Defender): Matchup {
  const matchup = applyDefences(attacking, effectiveness(attacking, defender.types), defender);
  return applyWeather(matchup, defender);
}

function applyWeather(matchup: Matchup, { weather }: Defender): Matchup {
  const effect = weather ? WEATHER_EFFECT[weather] : undefined;
  const scale = effect?.scale[matchup.type];
  if (!scale || matchup.multiplier === 0) return matchup;
  return { ...matchup, multiplier: matchup.multiplier * scale, because: effect.name };
}

/** Takes the type chart's answer and applies what the target holds and its ability, in that order. */
function applyDefences(attacking: TypeName, chart: number, defender: Defender): Matchup {
  const { ability, item } = defender;
  const grounded = item === "iron-ball";

  let multiplier = chart;
  let because: string | undefined;

  if (attacking === "Ground") {
    if (grounded && defender.types.includes("Flying")) {
      // Since Gen 5 this is a flat neutral hit, whatever the other type would add.
      multiplier = 1;
      because = "Iron Ball";
    }
    if (item === "air-balloon" && multiplier > 0) {
      return { type: attacking, multiplier: 0, because: "Air Balloon" };
    }
  }

  const immunity = lookUp(ABILITY_IMMUNITY, ability);
  if (immunity?.type === attacking && !(ability === "levitate" && grounded)) {
    return multiplier === 0
      ? { type: attacking, multiplier }
      : { type: attacking, multiplier: 0, because: immunity.name };
  }

  const scale = lookUp(ABILITY_SCALE, ability);
  if (scale?.types.includes(attacking) && multiplier > 0) {
    multiplier *= scale.by;
    because = scale.name;
  }

  const guard = lookUp(SUPER_EFFECTIVE_GUARD, ability);
  if (guard && multiplier > 1) {
    multiplier *= 0.75;
    because = guard;
  }

  if (ability === "wonder-guard" && multiplier <= 1 && multiplier > 0) {
    return { type: attacking, multiplier: 0, because: "Wonder Guard" };
  }

  return because ? { type: attacking, multiplier, because } : { type: attacking, multiplier };
}

/** The full 18-type defensive profile of a Pokémon. */
export function defensiveProfile(defender: Defender): Matchup[] {
  return TYPES.map((type) => defend(type, defender));
}

/** Abilities that turn Normal moves into another type (and power them up by 30% in Gen 6). */
const SKIN_ABILITY: Record<string, TypeName> = {
  aerilate: "Flying",
  pixilate: "Fairy",
  refrigerate: "Ice",
};

/** Moves that settle their own type, so abilities that change types leave them alone. */
const OWN_TYPE = new Set([
  "hidden-power",
  "judgment",
  "natural-gift",
  "techno-blast",
  "weather-ball",
]);

export interface AttackingMove {
  id: string;
  type: TypeName;
  category: "Physical" | "Special" | "Status";
  traits?: MoveTrait[];
}

/** The type a move really has when this Pokémon uses it. */
export function moveTypeFor(move: AttackingMove, attackerAbility?: string | null): TypeName {
  if (OWN_TYPE.has(move.id)) return move.type;
  if (attackerAbility === "normalize") return "Normal";
  if (move.type === "Normal") return lookUp(SKIN_ABILITY, attackerAbility) ?? "Normal";
  return move.type;
}

/** Damage multiplier of a specific move, including the moves and abilities that bend the chart. */
export function moveMatchup(
  move: AttackingMove,
  defender: Defender,
  attackerAbility?: string | null,
): Matchup {
  const type = moveTypeFor(move, attackerAbility);
  const target = IGNORES_ABILITIES.has(attackerAbility ?? "")
    ? { ...defender, ability: null }
    : defender;

  const immunity = lookUp(TRAIT_IMMUNITY, target.ability);
  if (immunity && move.traits?.includes(immunity.trait)) {
    return { type, multiplier: 0, because: immunity.name };
  }

  const chart = chartFor(move, type, target.types, attackerAbility);
  const matchup = applyDefences(type, chart, target);
  if (move.traits?.includes("fixed") && matchup.multiplier > 0) return { type, multiplier: 1 };
  const lens = attackerAbility === "tinted-lens" && chart < 1 ? 2 : 1;
  return applyWeather({ ...matchup, multiplier: matchup.multiplier * lens }, target);
}

/** The type chart's answer for a move. Scrappy and two moves rewrite it. */
function chartFor(
  move: AttackingMove,
  type: TypeName,
  types: readonly TypeName[],
  attackerAbility?: string | null,
): number {
  const without = (ignored: TypeName) => types.filter((other) => other !== ignored);

  // Freeze-Dry treats Water as a weakness instead of a resistance.
  if (move.id === "freeze-dry" && types.includes("Water")) {
    return 2 * effectiveness(type, without("Water"));
  }
  // Flying Press is Fighting and Flying at once.
  const second = move.id === "flying-press" ? effectiveness("Flying", types) : 1;
  const scrappy = attackerAbility === "scrappy" && (type === "Normal" || type === "Fighting");
  return second * effectiveness(type, scrappy ? without("Ghost") : types);
}
