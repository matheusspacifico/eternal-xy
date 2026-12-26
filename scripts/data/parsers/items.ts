import type { TextLine } from "../lib/pdf.ts";

export interface RawSwap {
  from: string;
  to: string;
}

export interface RawItems {
  tmChanges: RawSwap[];
  shops: { shop: string; swaps: RawSwap[] }[];
  general: string[];
  heldItems: string[];
}

/** Bullet text starts at x=90 and the items listed under a bullet at x=108. */
const BULLET_INDENT = 100;

export function parseItems(lines: TextLine[]): RawItems {
  const result: RawItems = { tmChanges: [], shops: [], general: [], heldItems: [] };

  for (const line of lines.filter((l) => l.size < 20)) {
    const isBullet = line.text.startsWith("•");
    const text = line.text.replace(/^•\s*/, "");
    // An unbulleted line at the first indent, or one starting mid-sentence, is a wrap.
    const isWrap = !isBullet && (line.x < BULLET_INDENT || /^[a-z(]/.test(text));
    const swap = /^(.+?)\s*=>\s*(.+)$/.exec(text);

    if (line.page === 1) {
      if (swap) result.tmChanges.push({ from: swap[1]!, to: swap[2]! });
      else pushText(result.general, text, isWrap);
    } else if (line.page <= 3) {
      if (swap) {
        const shop = result.shops.at(-1);
        if (!shop) throw new Error(`Swap before any shop heading: ${text}`);
        shop.swaps.push({ from: swap[1]!, to: swap[2]! });
      } else if (text.startsWith("(")) {
        result.general.push(text.replace(/^\(|\)$/g, ""));
      } else {
        result.shops.push({ shop: text.replace(/:$/, ""), swaps: [] });
      }
    } else if (!text.startsWith("Wild Hold Items")) {
      pushText(result.heldItems, text, isWrap);
    }
  }
  return result;
}

function pushText(target: string[], text: string, isWrap: boolean) {
  if (isWrap && target.length > 0) target[target.length - 1] += ` ${text}`;
  else target.push(text);
}
