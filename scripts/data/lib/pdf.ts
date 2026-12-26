import { readFile } from "node:fs/promises";
import { extractTextItems } from "unpdf";

export interface TextLine {
  text: string;
  /** Left edge of the first run, in PDF points. */
  x: number;
  /** Baseline of the first run, in PDF points from the bottom of the page. */
  y: number;
  size: number;
  page: number;
}

/** Superscripts ("1st Cave") sit a few points off the baseline; table rows are ~14pt apart. */
const SAME_LINE_TOLERANCE = 5;

/**
 * Reads a PDF as visual lines in reading order. Word writes each table cell as its own
 * run of text, so following the stream order keeps cells apart where sorting by y would
 * merge neighbouring columns into one line.
 */
export async function readPdfLines(path: string): Promise<TextLine[]> {
  const data = new Uint8Array(await readFile(path));
  const { items } = await extractTextItems(data);
  const lines: TextLine[] = [];

  items.forEach((pageItems, pageIndex) => {
    let current: TextLine | null = null;
    const flush = () => {
      if (current && current.text.trim()) {
        lines.push({ ...current, text: normalizeText(current.text) });
      }
      current = null;
    };

    for (const item of pageItems) {
      if (current && Math.abs(current.y - item.y) > SAME_LINE_TOLERANCE) flush();
      if (item.str) {
        current ??= {
          text: "",
          x: item.x,
          y: item.y,
          size: item.fontSize,
          page: pageIndex + 1,
        };
        current.text += item.str;
      }
      if (item.hasEOL) flush();
    }
    flush();
  });

  return lines;
}

/** Straightens typographic quotes and collapses runs of whitespace. */
export function normalizeText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
