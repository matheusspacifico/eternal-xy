/** Gen 6 type chart: Fairy exists, and Steel no longer resists Ghost or Dark. */
export const TYPES = [
  "Normal",
  "Fire",
  "Water",
  "Electric",
  "Grass",
  "Ice",
  "Fighting",
  "Poison",
  "Ground",
  "Flying",
  "Psychic",
  "Bug",
  "Rock",
  "Ghost",
  "Dragon",
  "Dark",
  "Steel",
  "Fairy",
] as const;

export type TypeName = (typeof TYPES)[number];

interface Matchups {
  /** Types this one hits for double damage. */
  strong: TypeName[];
  /** Types that take half damage from this one. */
  weak: TypeName[];
  /** Types this one cannot hurt. */
  none: TypeName[];
}

const ATTACKING: Record<TypeName, Matchups> = {
  Normal: { strong: [], weak: ["Rock", "Steel"], none: ["Ghost"] },
  Fire: {
    strong: ["Grass", "Ice", "Bug", "Steel"],
    weak: ["Fire", "Water", "Rock", "Dragon"],
    none: [],
  },
  Water: { strong: ["Fire", "Ground", "Rock"], weak: ["Water", "Grass", "Dragon"], none: [] },
  Electric: {
    strong: ["Water", "Flying"],
    weak: ["Electric", "Grass", "Dragon"],
    none: ["Ground"],
  },
  Grass: {
    strong: ["Water", "Ground", "Rock"],
    weak: ["Fire", "Grass", "Poison", "Flying", "Bug", "Dragon", "Steel"],
    none: [],
  },
  Ice: {
    strong: ["Grass", "Ground", "Flying", "Dragon"],
    weak: ["Fire", "Water", "Ice", "Steel"],
    none: [],
  },
  Fighting: {
    strong: ["Normal", "Ice", "Rock", "Dark", "Steel"],
    weak: ["Poison", "Flying", "Psychic", "Bug", "Fairy"],
    none: ["Ghost"],
  },
  Poison: {
    strong: ["Grass", "Fairy"],
    weak: ["Poison", "Ground", "Rock", "Ghost"],
    none: ["Steel"],
  },
  Ground: {
    strong: ["Fire", "Electric", "Poison", "Rock", "Steel"],
    weak: ["Grass", "Bug"],
    none: ["Flying"],
  },
  Flying: { strong: ["Grass", "Fighting", "Bug"], weak: ["Electric", "Rock", "Steel"], none: [] },
  Psychic: { strong: ["Fighting", "Poison"], weak: ["Psychic", "Steel"], none: ["Dark"] },
  Bug: {
    strong: ["Grass", "Psychic", "Dark"],
    weak: ["Fire", "Fighting", "Poison", "Flying", "Ghost", "Steel", "Fairy"],
    none: [],
  },
  Rock: {
    strong: ["Fire", "Ice", "Flying", "Bug"],
    weak: ["Fighting", "Ground", "Steel"],
    none: [],
  },
  Ghost: { strong: ["Psychic", "Ghost"], weak: ["Dark"], none: ["Normal"] },
  Dragon: { strong: ["Dragon"], weak: ["Steel"], none: ["Fairy"] },
  Dark: { strong: ["Psychic", "Ghost"], weak: ["Fighting", "Dark", "Fairy"], none: [] },
  Steel: {
    strong: ["Ice", "Rock", "Fairy"],
    weak: ["Fire", "Water", "Electric", "Steel"],
    none: [],
  },
  Fairy: {
    strong: ["Fighting", "Dragon", "Dark"],
    weak: ["Fire", "Poison", "Steel"],
    none: [],
  },
};

/** Damage multiplier of one attacking type against one defending type. */
export function typeMultiplier(attacking: TypeName, defending: TypeName): number {
  const { strong, weak, none } = ATTACKING[attacking];
  if (none.includes(defending)) return 0;
  if (strong.includes(defending)) return 2;
  if (weak.includes(defending)) return 0.5;
  return 1;
}

/** Damage multiplier against a Pokémon with one or two types, before abilities and items. */
export function effectiveness(attacking: TypeName, defending: readonly TypeName[]): number {
  return defending.reduce((total, type) => total * typeMultiplier(attacking, type), 1);
}
