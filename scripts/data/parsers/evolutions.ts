import type { TextLine } from "../lib/pdf.ts";

export interface RawEvolution {
  from: string;
  to: string;
  method: string;
}

export function parseEvolutions(lines: TextLine[]): RawEvolution[] {
  const evolutions: RawEvolution[] = [];
  for (const { text } of lines) {
    if (text.startsWith("Rebalanced only")) break;
    const match = /^(.+?)\s*=>\s*(.+?):\s*(.+)$/.exec(text);
    if (match) evolutions.push({ from: match[1]!, to: match[2]!, method: match[3]! });
  }
  return evolutions;
}
