export interface RawLearnset {
  index: number;
  name: string;
  moves: [level: number, move: string][];
}

/** Blocks look like "======\n460 Abomasnow\n======\n1 - Seed Bomb\n…". */
export function parseLevelUp(text: string): RawLearnset[] {
  const learnsets: RawLearnset[] = [];
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.trim();
    if (!line) continue;

    if (line === "======") {
      const heading = /^(\d+) (.+)$/.exec(lines[i + 1]?.trim() ?? "");
      if (!heading || lines[i + 2]?.trim() !== "======") {
        throw new Error(`Line ${i + 1}: malformed heading`);
      }
      learnsets.push({ index: Number(heading[1]), name: heading[2]!, moves: [] });
      i += 2;
      continue;
    }

    const move = /^(\d+) - (.+)$/.exec(line);
    if (!move || learnsets.length === 0) throw new Error(`Line ${i + 1}: unexpected "${line}"`);
    learnsets.at(-1)!.moves.push([Number(move[1]), move[2]!.replace(/\u2019/g, "'")]);
  }
  return learnsets;
}
