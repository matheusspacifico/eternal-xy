import type { TextLine } from "../lib/pdf.ts";

export interface RawPartyMember {
  name: string;
  level: number;
  ability: string;
  ivs: number;
  item: string | null;
  moves: string[];
}

export interface RawTrainer {
  title: string;
  place: string | null;
  page: number;
  party: RawPartyMember[];
  notes: string[];
}

const TITLE_SIZE = 20;

/**
 * Each party is a two-column table. The artwork above it shows the party running down the
 * left column and then down the right one, so members are read column by column.
 */
export function parseTrainers(lines: TextLine[]): RawTrainer[] {
  const trainers: RawTrainer[] = [];
  const pages = new Map<number, TextLine[]>();
  for (const line of lines) {
    pages.set(line.page, [...(pages.get(line.page) ?? []), line]);
  }

  for (const [page, pageLines] of pages) {
    const titles = pageLines.filter((l) => l.size > TITLE_SIZE).map((l) => l.text);
    const body = pageLines.filter((l) => l.size <= TITLE_SIZE);
    const starts = body.flatMap((line, i) =>
      body[i + 1]?.text.startsWith("Level:") ? [i] : [],
    );
    if (starts.length === 0) continue;

    const used = new Set<number>();
    const members = starts.map((start) => {
      const head = body[start]!;
      const field = (offset: number, label: string) => {
        const text = body[start + offset]?.text ?? "";
        if (!text.startsWith(`${label}:`)) {
          throw new Error(`Page ${page}: expected "${label}:" after ${head.text}, got "${text}"`);
        }
        used.add(start + offset);
        return text.slice(label.length + 1).trim();
      };
      used.add(start);
      const level = Number(field(1, "Level"));
      const ability = field(2, "Ability");
      const ivs = Number(field(3, "IVs"));
      const item = field(4, "Item");

      const moves: string[] = [];
      for (let i = start + 5; i < body.length && moves.length < 4; i++) {
        // Moves sit in the cell to the right; anything back at the margin is the next cell or a footnote.
        if (body[i]!.x < head.x + 40 || starts.includes(i)) break;
        moves.push(stripFootnote(body[i]!.text));
        used.add(i);
      }

      return {
        column: head.x > 250 ? 1 : 0,
        y: head.y,
        member: {
          name: stripFootnote(head.text),
          level,
          ability,
          ivs,
          item: item === "None" ? null : item,
          moves,
        } satisfies RawPartyMember,
      };
    });

    members.sort((a, b) => a.column - b.column || b.y - a.y);

    const [title, place] = titles;
    trainers.push({
      title: title!.replace(/:$/, "").trim(),
      place: place ?? null,
      page,
      party: members.map((m) => m.member),
      notes: joinNotes(body.filter((_, i) => !used.has(i)).map((l) => l.text)),
    });
  }

  return trainers;
}

function stripFootnote(text: string): string {
  return text.replace(/\*+$/, "").trim();
}

/** A footnote wraps over several lines; "*" or "This is a" starts a new one. */
function joinNotes(lines: string[]): string[] {
  const notes: string[] = [];
  for (const line of lines) {
    if (notes.length === 0 || /^\*|^This is a /.test(line)) notes.push(line.replace(/^\*/, ""));
    else notes[notes.length - 1] += ` ${line}`;
  }
  return notes;
}
