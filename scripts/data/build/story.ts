import type { Area, Battle, PlaceKind, StoryChapter } from "../../../src/lib/game/model.ts";

/** One stop in data/curated/story.json: a battle, an area with a page, or any other place. */
type StopInfo =
  | { battle: string }
  | {
      area?: string;
      place?: string;
      kind?: PlaceKind;
      note?: string;
      gets?: string[];
      optional?: boolean;
    };

export interface ChapterInfo {
  chapter: number;
  stops: StopInfo[];
}

/** Fills in names and signs, and checks that the journey visits every area and story battle. */
export function buildStory(info: ChapterInfo[], areas: Area[], battles: Battle[]): StoryChapter[] {
  const areaById = new Map(areas.map((area) => [area.id, area]));
  const unvisited = new Set(areaById.keys());
  const storyBattles = battles.filter((b) => b.group !== "chateau" && b.group !== "postgame");
  const fought: string[] = [];

  const story = info.map(({ chapter, stops }) => ({
    chapter,
    stops: stops.map((stop) => {
      if ("battle" in stop) {
        fought.push(stop.battle);
        return stop;
      }
      const area = stop.area ? areaById.get(stop.area) : undefined;
      if (stop.area && !area) throw new Error(`The journey visits unknown area "${stop.area}"`);
      if (area) unvisited.delete(area.id);
      const place = stop.place ?? area?.name;
      const kind = stop.kind ?? area?.kind;
      if (!place || !kind) throw new Error(`Incomplete stop in chapter ${chapter}`);
      return {
        place,
        kind,
        area: area?.id ?? null,
        note: stop.note ?? null,
        gets: stop.gets ?? [],
        optional: stop.optional ?? false,
      };
    }),
  }));

  if (unvisited.size > 0) throw new Error(`The journey skips ${[...unvisited].join(", ")}`);
  const expected = storyBattles.map((battle) => battle.id).join();
  if (fought.join() !== expected)
    throw new Error("The journey's battles are missing or out of order");
  return story;
}
