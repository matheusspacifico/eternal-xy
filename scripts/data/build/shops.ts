import type { Shop } from "../../../src/lib/game/model.ts";
import { itemId } from "../lib/dex.ts";
import type { GameData } from "../lib/game.ts";
import type { RawItems } from "../parsers/items.ts";

/** The PDF's shop headings, with where to find each shop and when it opens. */
const SHOPS: Record<string, Omit<Shop, "stock">> = {
  "Aquacorde Town Poké Ball Store": {
    place: "Aquacorde Town",
    counter: "Poké Ball shop",
    chapter: 1,
  },
  "Santalune City Mart": {
    place: "Santalune City",
    counter: "Right-hand Poké Mart clerk",
    chapter: 1,
  },
  "Stone Emporium": {
    place: "Lumiose City",
    counter: "Stone Emporium on Vernal Avenue",
    chapter: 2,
  },
  "Cyllage City": { place: "Cyllage City", counter: "Right-hand Poké Mart clerk", chapter: 2 },
  "Incense Stand (Coumarine City)": {
    place: "Coumarine City",
    counter: "Incense stand by the harbour",
    chapter: 4,
  },
  "Coumarine City Mart": {
    place: "Coumarine City",
    counter: "Right-hand Poké Mart clerk in the upper town",
    chapter: 4,
  },
  "Lumiose City, North Boulevard Poké Center": {
    place: "Lumiose City",
    counter: "Right-hand clerk in the North Boulevard Pokémon Center",
    chapter: 5,
  },
  "All Marts (Five badges onwards)": {
    place: "Every Poké Mart",
    counter: "Main counter, once you have five badges",
    chapter: 6,
  },
  "Laverre City Mart": {
    place: "Laverre City",
    counter: "Right-hand Poké Mart clerk",
    chapter: 6,
  },
  "Anistar City Mart": {
    place: "Anistar City",
    counter: "Right-hand Poké Mart clerk",
    chapter: 7,
  },
  "Snowbelle City Mart": {
    place: "Snowbelle City",
    counter: "Right-hand Poké Mart clerk",
    chapter: 8,
  },
};

/** What the hack put on sale, with prices from the game files: the PDF doesn't list them. */
export function buildShops(raw: RawItems, game: GameData): Shop[] {
  const headings = new Set(raw.shops.map(({ shop }) => shop));
  for (const known of Object.keys(SHOPS)) {
    if (!headings.has(known)) throw new Error(`The PDF no longer has a shop called "${known}"`);
  }
  // The PDF forgets this one. The marts sell it from the second badge on.
  const capsule = "Ability Capsule";
  const everyMart: Shop = {
    place: "Every Poké Mart",
    counter: "Main counter, once you have two badges",
    chapter: 3,
    stock: [{ item: itemId(capsule), price: game.prices[capsule]! }],
  };
  return raw.shops
    .map(({ shop, swaps }): Shop => {
      const info = SHOPS[shop];
      if (!info) throw new Error(`Unknown shop in the PDF: "${shop}"`);
      return {
        ...info,
        stock: swaps.map(({ to }) => {
          // "Charizardite Y (X)/Charizardite X (Y)" lists Eternal X's stone first.
          const name = to.split(" (X)")[0]!.replace(/^Cherish Balls$/, "Cherish Ball");
          const machine = /^TM\d+/.exec(name)?.[0];
          const price = game.prices[machine ?? name];
          if (!price) throw new Error(`No price for "${name}"`);
          return { item: machine ? machine.toLowerCase() : itemId(name), price };
        }),
      };
    })
    .concat(everyMart)
    .sort((a, b) => a.chapter - b.chapter);
}
