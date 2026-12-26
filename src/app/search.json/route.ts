import { areas, battles, moves, species } from "@/lib/data";
import { items } from "@/lib/data/items";
import { story } from "@/lib/data/story-battles";
import { stopId } from "@/lib/journey/stop-id";
import type { SearchEntry } from "@/lib/search/search";

/** What the game calls the battles listed here as "Your rival". */
const RIVAL_NAMES = ["Calem", "Serena"];

/** Towns and landmarks without a page of their own, which only the journey shows. */
const journeyPlaces = story.flatMap(({ chapter, stops }) =>
  stops.flatMap((stop) => ("place" in stop && !stop.area ? [{ place: stop.place, chapter }] : [])),
);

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
    ...journeyPlaces.map(({ place, chapter }) => ({
      kind: "Area" as const,
      name: place,
      href: `/#${stopId(place)}`,
      detail: `Journey, chapter ${chapter}`,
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
