import { areas, battles, moves, species } from "@/lib/data";
import { items } from "@/lib/data/items";
import type { SearchEntry } from "@/lib/search/search";

/** The search index, fetched the first time the search box is touched. */
export function GET() {
  const entries: SearchEntry[] = [
    ...species.map((s) => ({
      kind: "Pokémon" as const,
      name: s.name,
      href: `/pokedex/${s.baseId ?? s.id}${s.baseId ? `#${s.id}` : ""}`,
      types: s.types,
      sprite: s.sprite,
    })),
    ...areas.map((area) => ({
      kind: "Area" as const,
      name: area.name,
      href: `/areas/${area.id}`,
      detail: area.subtitle ?? undefined,
    })),
    ...battles.map((battle) => ({
      kind: "Battle" as const,
      name: battle.name,
      href: `/battles/${battle.id}`,
      detail: `${battle.role}, ${battle.place}`,
    })),
    ...moves.map((move) => ({
      kind: "Move" as const,
      name: move.name,
      href: `/moves/${move.id}`,
      types: [move.type],
    })),
    ...items.map((item) => ({
      kind: "Item" as const,
      name: item.name,
      href: `/items#${item.id}`,
      detail: item.sources[0]?.place,
    })),
  ];
  return Response.json(entries);
}
