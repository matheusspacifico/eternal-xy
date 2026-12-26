import { effectiveness, typeMultiplier, TYPES, type TypeName } from "./type-chart.ts";

export interface Defender {
  types: readonly TypeName[];
  /** Ability id, e.g. "thick-fat". */
  ability?: string | null;
  /** Held item id, e.g. "air-balloon". */
  item?: string | null;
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

/**
 * What one attacking type does to a Pokémon once its ability and held item are counted.
 * One-use items such as type-resist berries are left out: they change a single hit, so the
 * interface lists them as warnings instead of folding them into the number.
 */
export function defend(attacking: TypeName, defender: Defender): Matchup {
  const { ability, item } = defender;
  const grounded = item === "iron-ball";

  let multiplier = effectiveness(attacking, defender.types);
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

  const immunity = ability ? ABILITY_IMMUNITY[ability] : undefined;
  if (immunity?.type === attacking && !(ability === "levitate" && grounded)) {
    return multiplier === 0
      ? { type: attacking, multiplier }
      : { type: attacking, multiplier: 0, because: immunity.name };
  }

  const scale = ability ? ABILITY_SCALE[ability] : undefined;
  if (scale?.types.includes(attacking) && multiplier > 0) {
    multiplier *= scale.by;
    because = scale.name;
  }

  if (ability && SUPER_EFFECTIVE_GUARD[ability] && multiplier > 1) {
    multiplier *= 0.75;
    because = SUPER_EFFECTIVE_GUARD[ability];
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

export interface AttackingMove {
  id: string;
  type: TypeName;
  category: "Physical" | "Special" | "Status";
}

/** The type a move really has when this Pokémon uses it. */
export function moveTypeFor(move: AttackingMove, attackerAbility?: string | null): TypeName {
  if (attackerAbility === "normalize") return "Normal";
  if (move.type === "Normal" && attackerAbility && SKIN_ABILITY[attackerAbility]) {
    return SKIN_ABILITY[attackerAbility]!;
  }
  return move.type;
}

/** Damage multiplier of a specific move, including the two moves that bend the chart. */
export function moveMatchup(
  move: AttackingMove,
  defender: Defender,
  attackerAbility?: string | null,
): Matchup {
  const type = moveTypeFor(move, attackerAbility);
  const base = defend(type, defender);
  if (base.multiplier === 0) return base;

  // Freeze-Dry treats Water as a weakness instead of a resistance.
  if (move.id === "freeze-dry" && defender.types.includes("Water")) {
    return { type, multiplier: base.multiplier * 4, because: "Freeze-Dry" };
  }
  // Flying Press is Fighting and Flying at once.
  if (move.id === "flying-press") {
    const flying = defender.types.reduce((n, t) => n * typeMultiplier("Flying", t), 1);
    return { type, multiplier: base.multiplier * flying, because: "Flying Press" };
  }
  return base;
}
