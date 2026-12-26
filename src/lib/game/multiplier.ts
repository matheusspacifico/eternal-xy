/** How the guide writes and colours a damage multiplier. */

const FRACTIONS: Record<number, string> = {
  0.125: "⅛",
  0.25: "¼",
  0.5: "½",
};

export function formatMultiplier(value: number): string {
  return FRACTIONS[value] ?? `${Number(value.toFixed(2))}×`;
}

export function describeMultiplier(value: number): string {
  if (value === 0) return "no damage";
  if (value === 1) return "normal damage";
  if (value === 0.5) return "half damage";
  if (value === 0.25) return "a quarter of the damage";
  if (value === 2) return "double damage";
  if (value === 4) return "four times the damage";
  return `${Number(value.toFixed(2))} times the damage`;
}

export type Heat = "4" | "2" | "1" | "half" | "quarter" | "0";

/** Buckets in-between values (Filter's 1.5×, Dry Skin's 2.5×) with their nearest neighbour. */
export function heat(value: number): Heat {
  if (value === 0) return "0";
  if (value >= 3) return "4";
  if (value > 1) return "2";
  if (value === 1) return "1";
  if (value > 0.3) return "half";
  return "quarter";
}

export function heatStyle(value: number) {
  const level = heat(value);
  if (level === "1") return undefined;
  return { backgroundColor: `var(--hit-${level})`, color: `var(--hit-${level}-text)` };
}
