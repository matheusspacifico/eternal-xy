import { areas, battles, moves, species } from "@/lib/data";
import { items } from "@/lib/data/items";
import { story } from "@/lib/data/story-battles";
import { stopId } from "@/lib/journey/stop-id";
import { pokedexPath } from "@/lib/pokedex-path";
import type { SearchEntry } from "@/lib/search/search";

/** What the game calls the battles listed here as "Your rival". */
const RIVAL_NAMES = ["Calem", "Serena"];

/** Every stop on the journey, also found by what its sign says: "Poké Flute" is Parfum Palace. */
const signs = new Map<string, { chapter: number; terms: string }>();
for (const { chapter, stops } of story) {
  for (const stop of stops) {
    if (!("place" in stop)) continue;
    const first = signs.get(stop.place);
    const terms = [first?.terms, stop.note, ...stop.gets].filter(Boolean).join(" ");
    signs.set(stop.place, { chapter: first?.chapter ?? chapter, terms });
  }
}

/** The search index, fetched the first time the search box is touched. */
export function GET() {
  const entries: SearchEntry[] = [
    ...species.map((s) => ({
      kind: "Pokémon" as const,
      name: s.name,
      href: pokedexPath(s),
      types: s.types,
      sprite: s.sprite,
    })),
    ...areas.map((area) => ({
      kind: "Area" as const,
      name: area.name,
      href: `/areas/${area.id}`,
      detail: area.subtitle ?? undefined,
    })),
    ...[...signs].map(([place, { chapter, terms }]) => ({
      kind: "Area" as const,
      name: place,
      href: `/#${stopId(place)}`,
      detail: `Journey, chapter ${chapter}`,
      terms,
    })),
    ...battles.map(({ id, name, role, place, variants }) => ({
      kind: "Battle" as const,
      name,
      href: `/battles/${id}`,
      detail: `${role}, ${place}`,
      terms: [role, place, ...(variants.some(({ rival }) => rival) ? RIVAL_NAMES : [])].join(" "),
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
