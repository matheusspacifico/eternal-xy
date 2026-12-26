import type { TextLine } from "../lib/pdf.ts";

export interface RawPokemonChanges {
  fastGroup: string[];
  mediumFastGroup: string[];
  suckerPunchLearners: string[];
}

/** Only the "All Versions" half applies to Legal; the stat tables after it are Rebalanced-only. */
export function parsePokemonChanges(lines: TextLine[]): RawPokemonChanges {
  const text = lines
    .filter((l) => l.page === 2 || l.page === 3)
    .map((l) => l.text)
    .join(" ");

  const between = (start: string, end: string) => {
    const from = text.indexOf(start);
    const to = text.indexOf(end, from);
    if (from < 0 || to < 0) throw new Error(`Could not find "${start}" … "${end}"`);
    return text.slice(from + start.length, to);
  };
  const names = (list: string) =>
    list
      .replace(/[.:•]/g, " ")
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean);

  // "*" marks Legal-only entries and "**" Rebalanced-only ones.
  const legalOnly = (list: string[]) =>
    list.filter((name) => !name.endsWith("**")).map((name) => name.replace(/\*$/, ""));

  return {
    fastGroup: legalOnly(names(between("Fast (800,000):", "*Legal versions only"))),
    mediumFastGroup: legalOnly(
      names(between("Medium Fast (1,000,000):", "**Rebalanced versions only")),
    ),
    suckerPunchLearners: names(
      between("The following Pokémon now learn Sucker Punch:", "Some Pokémon also have"),
    ),
  };
}
