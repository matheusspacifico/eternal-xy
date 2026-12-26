import { describe, expect, it } from "vitest";
import { TEXT_COLORS, TYPE_COLORS } from "../src/lib/game/type-colors";

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [
    number,
    number,
    number,
  ];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

describe("type colours", () => {
  it.each(Object.entries(TYPE_COLORS))("%s label text is readable", (_, { background, text }) => {
    expect(contrast(background, TEXT_COLORS[text])).toBeGreaterThanOrEqual(4.5);
  });
});
