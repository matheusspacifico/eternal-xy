import "server-only";

import { opponentsOf } from "@/lib/battles/opponents";
import { baseSpecies, getArea, getBattle, wildLocations } from "@/lib/data";
import { impliedWins, story } from "@/lib/data/story-battles";
import { rateAttacks } from "@/lib/game/battle-analysis";
import { CHAPTERS } from "@/lib/game/chapters";
import type { Battle, PlaceKind, Rival, Starter } from "@/lib/game/model";
import type { TypeName } from "@/lib/game/type-chart";

export interface JourneyVariant {
  id: string;
  rival: Rival | null;
  starter: Starter | null;
  levels: [number, number];
  party: { name: string; sprite: number }[];
  /** The three most useful attacking types. */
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
  optional: boolean;
  /** You use a borrowed Pokémon, so your own team doesn't matter. */
  lent: boolean;
  implies: string[];
  variants: JourneyVariant[];
}

export interface JourneyPlace {
  type: "place";
  name: string;
  subtitle: string | null;
  kind: PlaceKind;
  href: string | null;
  note: string | null;
  gets: string[];
  optional: boolean;
  /** Species you can meet here now and nowhere earlier. */
  newSpecies: number;
}

export interface JourneyChapter {
  number: number;
  title: string;
  span: string;
  stops: (JourneyPlace | JourneyBattle)[];
}

export function buildJourney(): JourneyChapter[] {
  return story.map(({ chapter, stops }) => {
    const { title, span } = CHAPTERS[chapter - 1]!;
    return {
      number: chapter,
      title,
      span,
      stops: stops.map((stop) => {
        if ("battle" in stop) return describeBattle(getBattle(stop.battle));
        const area = stop.area ? getArea(stop.area) : null;
        return {
          type: "place",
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

function countNewSpecies(areaId: string, chapter: number): number {
  return baseSpecies.filter(({ id }) => {
    const first = wildLocations(id)[0];
    return first?.area.id === areaId && first.chapter === chapter;
  }).length;
}

function describeBattle(battle: Battle): JourneyBattle {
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
    optional: battle.optional ?? false,
    lent: battle.lent ?? false,
    implies: impliedWins(battle.id),
    variants: battle.variants.map(({ id, rival, starter, party }) => {
      const opponents = opponentsOf(party);
      const levels = party.map((member) => member.level);
      return {
        id,
        rival,
        starter,
        levels: [Math.min(...levels), Math.max(...levels)],
        party: opponents.map(({ species, mega }) => {
          const { name, sprite } = mega ?? species;
          return { name, sprite };
        }),
        bring: rateAttacks(opponents)
          .slice(0, 3)
          .map(({ type }) => type),
      };
    }),
  };
}
