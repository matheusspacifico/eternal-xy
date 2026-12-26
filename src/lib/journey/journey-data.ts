import "server-only";

import { levelRange, opponentsOf } from "@/lib/battles/opponents";
import { baseSpecies, getArea, getBattle, wildLocations } from "@/lib/data";
import { specialsFor } from "@/lib/data/specials";
import { impliedWins, story } from "@/lib/data/story-battles";
import { typesToBring } from "@/lib/game/battle-analysis";
import { CHAPTERS } from "@/lib/game/chapters";
import type {
  Battle,
  BattleFormat,
  PlaceKind,
  Rival,
  SpecialEncounter,
  Starter,
} from "@/lib/game/model";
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
      stops: stops.map((stop, i) => {
        if ("battle" in stop) return describeBattle(getBattle(stop.battle));
        const isFirstVisit = places.find(({ place }) => place === stop.place) === stop;
        const area = stop.area ? getArea(stop.area) : null;
        const passed = stops.slice(0, i).flatMap((s) => ("place" in s ? [s.place] : []));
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
          newSpecies: area ? countNewSpecies(area.id, chapter, passed) : 0,
        };
      }),
    };
  });
}

/** `passed` are the places you have been to in this chapter by now. */
function countNewSpecies(areaId: string, chapter: number, passed: string[]): number {
  const wasOffered = (special: SpecialEncounter) =>
    special.chapter < chapter || (special.chapter === chapter && passed.includes(special.place));
  return baseSpecies.filter(({ id }) => {
    const first = wildLocations(id)[0];
    const startsHere = first?.area.id === areaId && first.chapter === chapter;
    return startsHere && !specialsFor(id).some(wasOffered);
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
