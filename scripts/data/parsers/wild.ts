import type { TextLine } from "../lib/pdf.ts";

export interface RawEncounter {
  /** Usually one name; mixed hordes list several ("Lugia & Ho-Oh"). */
  names: string[];
  rate: number;
}

export interface RawMethod {
  method: string;
  levels: string | null;
  requirement: string | null;
  encounters: RawEncounter[];
}

export interface RawSection {
  name: string | null;
  methods: RawMethod[];
}

export interface RawArea {
  title: string;
  page: number;
  sections: RawSection[];
  notes: string[];
}

const TITLE_SIZE = 16;

const METHODS = [
  "Tall Grass",
  "Shallow Water",
  "Rough Terrain",
  "Yellow Flowers",
  "Red Flowers",
  "Purple Flowers",
  "Grass",
  "Cave",
  "Building",
  "Snow",
  "Old Rod",
  "Good Rod",
  "Super Rod",
  "Surf",
  "Rock Smash",
  "Hordes",
];

const METHOD_START = new RegExp(`^(${METHODS.join("|")})\\s*(?=[(:]|[A-Z])`);

export function parseWild(lines: TextLine[]): RawArea[] {
  const areas: RawArea[] = [];
  let area: RawArea | null = null;
  let section: RawSection | null = null;
  let paragraph: string | null = null;

  const closeParagraph = () => {
    if (paragraph && section) section.methods.push(parseMethod(paragraph));
    paragraph = null;
  };

  // Page 1 is the introduction.
  for (const line of lines.filter((l) => l.page > 1)) {
    const { text } = line;
    if (/^\d+$/.test(text)) continue;

    if (line.size > TITLE_SIZE) {
      closeParagraph();
      area = { title: text, page: line.page, sections: [], notes: [] };
      section = { name: null, methods: [] };
      area.sections.push(section);
      areas.push(area);
    } else if (!area) {
      throw new Error(`Page ${line.page}: text before the first area: "${text}"`);
    } else if (text.startsWith("*")) {
      closeParagraph();
      area.notes.push(text.slice(1).trim());
    } else if (METHOD_START.test(text)) {
      closeParagraph();
      paragraph = text;
    } else if (/\(\d+%?\)/.test(text) && paragraph) {
      paragraph += ` ${text}`;
    } else {
      closeParagraph();
      section = { name: text, methods: [] };
      area.sections.push(section);
    }
  }
  closeParagraph();

  for (const a of areas) a.sections = a.sections.filter((s) => s.methods.length > 0);
  return areas;
}

function parseMethod(paragraph: string): RawMethod {
  const method = METHOD_START.exec(paragraph)![1]!;
  let rest = paragraph.slice(method.length).trim();

  let levels: string | null = null;
  let requirement: string | null = null;
  const head = /^\(level\s+([^);]+)(?:;\s*([^)]+))?\)/i.exec(rest);
  if (head) {
    levels = head[1]!.replace(/\s+/g, "");
    requirement = head[2]?.trim() ?? null;
    rest = rest.slice(head[0].length);
  }
  rest = rest.replace(/^\s*:/, "");

  const encounters: RawEncounter[] = [];
  const pattern = /(.+?)\s*\((\d+)%?\)/g;
  let consumed = 0;
  for (const match of rest.matchAll(pattern)) {
    const names = match[1]!
      .replace(/^[\s,]+/, "")
      .replace(/\*/g, "")
      .split(/\s*(?:,|&)\s*/)
      .filter(Boolean);
    encounters.push({ names, rate: Number(match[2]) });
    consumed = match.index + match[0].length;
  }
  const leftover = rest.slice(consumed).replace(/[\s,]/g, "");
  if (leftover) throw new Error(`Unparsed text in "${paragraph}": "${leftover}"`);

  return { method, levels, requirement, encounters };
}
