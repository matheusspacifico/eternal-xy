import type { Item, ItemCategory, ItemSource, Move } from "../../../src/lib/game/model.ts";
import { dex, slugify } from "../lib/dex.ts";
import { FIELD_ITEMS } from "../lib/field-items.ts";
import { accent } from "./moves.ts";

export interface CuratedItem {
  name: string;
  category?: ItemCategory;
  effect?: string;
  sources?: ItemSource[];
  note?: string;
}

const itemById = new Map(
  dex.items
    .all()
    .filter((item) => item.gen <= 6)
    .map((item) => [slugify(item.name), item]),
);

const fieldItemById = new Map(
  Object.entries(FIELD_ITEMS).map(([name, effect]) => [slugify(name), { name, effect }]),
);

export function buildItems(ids: Iterable<string>, curated: CuratedItem[]): Item[] {
  const curatedById = new Map(curated.map((item) => [slugify(item.name), item]));

  return [...new Set([...ids, ...curatedById.keys()])]
    .map((id) => {
      const known = itemById.get(id);
      const field = fieldItemById.get(id);
      const extra = curatedById.get(id);
      const name = extra?.name ?? field?.name ?? known?.name;
      if (!name) throw new Error(`Unknown item id: ${id}`);
      return {
        id,
        name,
        category: extra?.category ?? categoryOf(id),
        effect: extra?.effect ?? field?.effect ?? accent(known?.shortDesc || known?.desc || ""),
        sources: extra?.sources ?? [],
        note: extra?.note ?? null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

function categoryOf(id: string): ItemCategory {
  const item = itemById.get(id);
  if (!item || fieldItemById.has(id)) return "other";
  if (item.megaStone) return "mega-stone";
  if (item.isBerry) return "berry";
  if (item.isGem) return "gem";
  return "held";
}

export interface CuratedMachine {
  id: string;
  sources: ItemSource[];
}

/** TMs and HMs as items: the move decides the name and effect, research decides the places. */
export function buildMachines(
  curated: CuratedMachine[],
  machineMoves: Record<string, string>,
  moves: Move[],
): Item[] {
  const missing = Object.keys(machineMoves).filter((id) => !curated.some((m) => m.id === id));
  if (missing.length > 0) throw new Error(`No location for ${missing.join(", ")}`);

  return curated.map(({ id, sources }) => {
    const move = moves.find((m) => m.id === machineMoves[id]);
    if (!move) throw new Error(`${id} teaches an unknown move`);
    return {
      id,
      name: `${id.toUpperCase()} ${move.name}`,
      category: "machine",
      effect: move.effect,
      sources,
      note: null,
    };
  });
}
