import { evolutionNeed } from "../../../src/lib/game/evolution-need.ts";
import type {
  Area,
  Evolution,
  Item,
  ItemCategory,
  ItemSource,
  Move,
} from "../../../src/lib/game/model.ts";
import { dex, slugify } from "../lib/dex.ts";
import { FIELD_ITEMS } from "../lib/field-items.ts";
import { plainWords } from "./wording.ts";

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

/**
 * "Use it to evolve Onix into Steelix or Scyther into Scizor." Written from the hack's own evolutions,
 * because the reference data still sends you off to trade.
 */
function evolutionUse(item: string, evolutions: Evolution[], nameOf: (id: string) => string) {
  const uses = evolutions
    .filter(({ method }) => {
      const need = evolutionNeed(method);
      return method.startsWith("Use ") && need.kind === "item" && need.name === item;
    })
    .map(({ from, to, method }) => {
      const gender = /\((male|female) only\)/.exec(method)?.[1];
      return `${gender ? `a ${gender} ` : ""}${nameOf(from)} into ${nameOf(to)}`;
    });
  if (uses.length === 0) return "";
  const last = uses.pop()!;
  return `Use it to evolve ${uses.length > 0 ? `${uses.join(", ")} or ` : ""}${last}.`;
}

export function buildItems(
  ids: Iterable<string>,
  curated: CuratedItem[],
  evolutions: Evolution[],
  nameOf: (id: string) => string,
): Item[] {
  const curatedById = new Map(curated.map((item) => [slugify(item.name), item]));

  return [...new Set([...ids, ...curatedById.keys()])]
    .map((id) => {
      const known = itemById.get(id);
      const field = fieldItemById.get(id);
      const extra = curatedById.get(id);
      const name = extra?.name ?? field?.name ?? known?.name;
      if (!name) throw new Error(`Unknown item id: ${id}`);

      const written =
        extra?.effect ?? field?.effect ?? plainWords(known?.shortDesc || known?.desc || "");
      const use = evolutionUse(name, evolutions, nameOf);
      const effect = [use && /^Evolves /.test(written) ? "" : written, use]
        .filter(Boolean)
        .join(" ");
      if (!effect) throw new Error(`Nothing says what ${name} does`);
      return {
        id,
        name,
        category: extra?.category ?? categoryOf(id),
        effect,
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

/** Nothing can be picked up in an area before the area opens. */
export function checkDates(items: Item[], areas: Area[]) {
  const opens = new Map(areas.map(({ name, chapter }) => [name, chapter]));
  for (const { name, sources } of items) {
    for (const { place, chapter } of sources) {
      if (chapter !== null && chapter < (opens.get(place) ?? 0)) {
        throw new Error(`${name} is dated chapter ${chapter}, but ${place} opens later`);
      }
    }
  }
}
