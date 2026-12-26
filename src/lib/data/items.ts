import "server-only";

import itemsJson from "@/data/items.json";
import shopsJson from "@/data/shops.json";
import type { Item, Shop } from "@/lib/game/model";

export const items = itemsJson as Item[];

/** Counters whose stock the hack changed, in the order you reach them. */
export const shops = shopsJson as Shop[];

const byId = new Map(items.map((item) => [item.id, item]));

export const findItem = (id: string) => byId.get(id);

export function getItem(id: string): Item {
  const item = byId.get(id);
  if (!item) throw new Error(`No item with id "${id}"`);
  return item;
}

/** Items found, given or sold in a place, leaving out prizes from after the credits. */
export function itemsIn(place: string): { item: Item; detail: string; chapter: number | null }[] {
  return items.flatMap((item) =>
    item.sources
      .filter((source) => source.place === place)
      .map(({ detail, chapter }) => ({ item, detail, chapter })),
  );
}
