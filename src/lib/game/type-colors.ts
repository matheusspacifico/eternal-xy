import type { TypeName } from "./type-chart.ts";

/**
 * Background colours for type labels. Each one has at least 4.5:1 contrast with the text
 * colour paired with it, which tests/type-colors.test.ts enforces.
 */
export const TYPE_COLORS: Record<TypeName, { background: string; text: "white" | "ink" }> = {
  Normal: { background: "#74776c", text: "white" },
  Fire: { background: "#c8421a", text: "white" },
  Water: { background: "#2166c2", text: "white" },
  Electric: { background: "#f4c20d", text: "ink" },
  Grass: { background: "#38802f", text: "white" },
  Ice: { background: "#86d3d8", text: "ink" },
  Fighting: { background: "#9e2a3a", text: "white" },
  Poison: { background: "#8b3f9f", text: "white" },
  Ground: { background: "#c99a4b", text: "ink" },
  Flying: { background: "#a3b4ee", text: "ink" },
  Psychic: { background: "#d0356e", text: "white" },
  Bug: { background: "#67760f", text: "white" },
  Rock: { background: "#7a6733", text: "white" },
  Ghost: { background: "#5b4a8a", text: "white" },
  Dragon: { background: "#4b3ad0", text: "white" },
  Dark: { background: "#46382f", text: "white" },
  Steel: { background: "#557585", text: "white" },
  Fairy: { background: "#f0a3c6", text: "ink" },
};

export const TEXT_COLORS = { white: "#ffffff", ink: "#101b28" } as const;
