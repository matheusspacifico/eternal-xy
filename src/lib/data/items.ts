import "server-only";

import itemsJson from "@/data/items.json";
import type { Item } from "@/lib/game/model";

export const items = itemsJson as Item[];

const byId = new Map(items.map((item) => [item.id, item]));

export const findItem = (id: string) => byId.get(id);

export function getItem(id: string): Item {
  const item = byId.get(id);
  if (!item) throw new Error(`No item with id "${id}"`);
  return item;
}
