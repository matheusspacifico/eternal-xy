import "server-only";

import { levelRange, opponentsOf } from "@/lib/battles/opponents";
import { baseSpecies, getArea, getBattle, wildLocations, type WildLocation } from "@/lib/data";
import { specialsFor } from "@/lib/data/specials";
import { impliedWins, story } from "@/lib/data/story-battles";
import { typesToBring } from "@/lib/game/battle-analysis";
import { CHAPTERS } from "@/lib/game/chapters";
import type { Battle, BattleFormat, PlaceKind, Rival, Starter } from "@/lib/game/model";
import type { TypeName } from "@/lib/game/type-chart";
import { stopId } from "@/lib/journey/stop-id";

export interface JourneyVariant {
  id: string;
  rival: Rival | null;
  starter: Starter | null;
  /** "Level 35 to 36". */
  levels: string;
  party: { name: string; sprite: number }[];
  /** The most useful attacking types, three at most. */
  bring: TypeName[];
}

export interface JourneyBattle {
  type: "battle";
  id: string;
  name: string;
  role: string;
  place: string;
  isGym: boolean;
  art: string | null;
  badge: string | null;
  specialty: TypeName | null;
  format: BattleFormat;
  optional: boolean;
  /** You use a borrowed Pokémon, so your own team doesn't matter. */
  lent: boolean;
  implies: string[];
  variants: JourneyVariant[];
}

export interface JourneyPlace {
  type: "place";
  /** What links to this place lead to; null when the road came through here before. */
  id: string | null;
  name: string;
  subtitle: string | null;
  kind: PlaceKind;
  href: string | null;
  note: string | null;
  gets: string[];
  optional: boolean;
  /** Species you can meet here now and couldn't get anywhere earlier. */
  newSpecies: number;
}

export interface JourneyChapter {
  number: number;
  title: string;
  span: string;
  stops: (JourneyPlace | JourneyBattle)[];
}

export function buildJourney(): JourneyChapter[] {
  const places = story.flatMap(({ stops }) => stops.filter((stop) => "place" in stop));
  return story.map(({ chapter, stops }) => {
    const { title, span } = CHAPTERS[chapter - 1]!;
    return {
      number: chapter,
      title,
      span,
      stops: stops.map((stop) => {
        if ("battle" in stop) return describeBattle(getBattle(stop.battle));
        const isFirstVisit = places.find(({ place }) => place === stop.place) === stop;
        const area = stop.area ? getArea(stop.area) : null;
        return {
          type: "place",
          id: isFirstVisit ? stopId(stop.place) : null,
          name: stop.place,
          subtitle: area?.subtitle ?? null,
          kind: stop.kind,
          href: area ? `/areas/${area.id}` : null,
          note: stop.note,
          gets: stop.gets,
          optional: stop.optional,
          newSpecies: area ? countNewSpecies(area.id, chapter) : 0,
        };
      }),
    };
  });
}

/** The first place to find one in the wild, unless you could have been given one by then. */
export function firstFind(id: string): WildLocation | undefined {
  const first = wildLocations(id)[0];
  if (!first) return undefined;
  const { area, chapter } = first;
  const { stops } = story.find((part) => part.chapter === chapter)!;
  const here = stops.findIndex((stop) => "place" in stop && stop.area === area.id);
  const passed = stops.slice(0, Math.max(here, 0)).flatMap((s) => ("place" in s ? [s.place] : []));
  const wasOffered = specialsFor(id).some(
    (special) =>
      special.chapter < chapter || (special.chapter === chapter && passed.includes(special.place)),
  );
  return wasOffered ? undefined : first;
}

function countNewSpecies(areaId: string, chapter: number): number {
  return baseSpecies.filter(({ id }) => {
    const first = firstFind(id);
    return first?.area.id === areaId && first.chapter === chapter;
  }).length;
}

/** A battle as the journey and the battles list show it. */
export function describeBattle(battle: Battle): JourneyBattle {
  return {
    type: "battle",
    id: battle.id,
    name: battle.name,
    role: battle.role,
    place: battle.place,
    isGym: battle.group === "gym",
    art: battle.art ?? null,
    badge: battle.badge ?? null,
    specialty: battle.specialty ?? null,
    format: battle.format,
    optional: battle.optional ?? false,
    lent: battle.lent ?? false,
    implies: impliedWins(battle.id),
    variants: battle.variants.map(({ id, rival, starter, party }) => {
      const opponents = opponentsOf(party, battle.format);
      return {
        id,
        rival,
        starter,
        levels: levelRange(party),
        party: opponents.map(({ species, mega }) => {
          const { name, sprite } = mega ?? species;
          return { name, sprite };
        }),
        bring: typesToBring(opponents),
      };
    }),
  };
}
