import type {
  Area,
  AreaSection,
  Encounter,
  EncounterTable,
  PlaceKind,
} from "../../../src/lib/game/model.ts";
import { requireSpecies, slugify } from "../lib/dex.ts";
import type { GameData, GameHorde, GameSlot, GameTableName } from "../lib/game.ts";
import type { RawArea, RawMethod } from "../parsers/wild.ts";
import { gameSpeciesId, speciesId } from "./species.ts";

/** `subtitle` is only for the one place name the PDF misspells. */
export type AreaInfo = Record<string, { kind: PlaceKind; chapter: number; subtitle?: string }>;

/** Ties one of the game's encounter tables to a place in the guide. */
export interface ZoneInfo {
  zone: number;
  area: string;
  section?: string;
  /** What the PDF calls the section, when the guide words it differently. */
  docSection?: string;
  labels?: Partial<Record<GameTableName, string>>;
  /** The files have horde slots here, but the creator says these routes cannot start hordes. */
  unusedHordes?: true;
}

const METHOD_LABELS: Record<GameTableName, string> = {
  grass: "Grass",
  yellow: "Yellow Flowers",
  purple: "Purple Flowers",
  red: "Red Flowers",
  rough: "Rough Terrain",
  surf: "Surf",
  rockSmash: "Rock Smash",
  oldRod: "Old Rod",
  goodRod: "Good Rod",
  superRod: "Super Rod",
};

/** Species whose formes are worth telling apart in the wild, by Dex number, in forme order. */
const FORME_NAMES: Record<number, string[]> = {
  422: ["pink", "blue"], // Shellos
  423: ["pink", "blue"], // Gastrodon
  550: ["red-striped", "blue-striped"], // Basculin
  669: ["red", "yellow", "orange", "blue", "white"], // Flabébé
  710: ["average size", "small", "large", "super size"], // Pumpkaboo
};

export function buildAreas(
  raw: RawArea[],
  game: GameData,
  info: AreaInfo,
  zones: ZoneInfo[],
): Area[] {
  const zoneData = new Map(game.encounters.map((zone) => [zone.index, zone]));

  return raw.map((area) => {
    const [name, subtitle] = area.title.split(/:\s*/);
    const id = slugify(name!);
    const known = info[id];
    if (!known) throw new Error(`data/curated/areas.json has no entry for "${id}"`);

    const sections: AreaSection[] = [];
    for (const zone of zones.filter((z) => z.area === id)) {
      const { tables } = zoneData.get(zone.zone)!;
      const documented = findDocumented(area, zone);
      const built: EncounterTable[] = [];

      for (const [key, defaultLabel] of Object.entries(METHOD_LABELS) as [
        GameTableName,
        string,
      ][]) {
        const slots = tables[key];
        if (!slots) continue;
        const label = zone.labels?.[key] ?? defaultLabel;
        const doc = documented.find((method) => method.method === label);
        const encounters = mergeSlots(slots);
        built.push({
          method: label,
          levels: levelSpan(encounters),
          requirement: doc?.requirement ?? null,
          encounters,
          correction: doc ? describeCorrection(doc, encounters) : null,
          documentedLevels: doc ? findLevelMistake(doc, encounters) : null,
        });
      }

      if (tables.hordes && !zone.unusedHordes) {
        const doc = documented.find((method) => method.method === "Hordes");
        const encounters = tables.hordes.map(buildHorde);
        built.push({
          method: "Hordes",
          levels: levelSpan(encounters),
          requirement: null,
          encounters,
          correction: doc ? describeCorrection(doc, encounters) : null,
          documentedLevels: doc ? findLevelMistake(doc, encounters) : null,
        });
      }

      const section = sections.find((s) => s.name === (zone.section ?? null));
      if (section) section.tables.push(...built);
      else sections.push({ name: zone.section ?? null, tables: built });
    }

    return {
      id,
      name: name!,
      subtitle: subtitle ?? null,
      ...known,
      sections,
    };
  });
}

function mergeSlots(slots: (GameSlot & { rate: number })[]): Encounter[] {
  const merged = new Map<string, Encounter>();
  for (const { species: num, forme, rate, levels } of slots) {
    const formeName = FORME_NAMES[num]?.[forme];
    const id = gameSpeciesId(num, 0);
    const key = `${id}/${formeName ?? ""}`;
    const seen = merged.get(key);
    if (seen) {
      seen.rate += rate;
      seen.levels = [Math.min(seen.levels[0], levels[0]), Math.max(seen.levels[1], levels[1])];
    } else {
      merged.set(key, { species: [id], ...(formeName && { forme: formeName }), rate, levels });
    }
  }
  return [...merged.values()].sort((a, b) => b.rate - a.rate);
}

function buildHorde({ rate, members }: GameHorde): Encounter {
  const counts = new Map<string, number>();
  for (const { species } of members) {
    const id = gameSpeciesId(species, 0);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const levels = members.flatMap((member) => member.levels);
  return {
    species: [...counts.keys()],
    counts: [...counts.values()],
    rate,
    levels: [Math.min(...levels), Math.max(...levels)],
  };
}

function levelSpan(encounters: Encounter[]): [number, number] {
  const levels = encounters.flatMap((encounter) => encounter.levels);
  return [Math.min(...levels), Math.max(...levels)];
}

/** The PDF's level range when it is wrong. It leaves out the 1% legendaries on purpose. */
function findLevelMistake(doc: RawMethod, encounters: Encounter[]): [number, number] | null {
  if (!doc.levels) return null;
  const [low, high = low] = doc.levels.split("-").map(Number) as [number, number?];
  const spans = [encounters, encounters.filter(({ rate }) => rate > 1)].map(levelSpan);
  return spans.some(([min, max]) => min === low && max === high) ? null : [low, high];
}

/** Terminus Cave's shared "All Areas" table applies to every floor that has no table of its own. */
function findDocumented(area: RawArea, zone: ZoneInfo): RawMethod[] {
  const wanted = zone.docSection ?? zone.section ?? null;
  const own = area.sections.find((section) => section.name === wanted)?.methods ?? [];
  const shared = area.sections.find((section) => section.name === "All Areas")?.methods ?? [];
  const merged = [...own];
  for (const method of shared) {
    const match = merged.findIndex((m) => m.method === method.method);
    if (match < 0) merged.push(method);
    else if (sum(merged[match]!) + sum(method) === 100) {
      merged[match] = {
        ...method,
        encounters: [...method.encounters, ...merged[match]!.encounters],
      };
    }
  }
  return merged;
}

function sum(method: RawMethod): number {
  return method.encounters.reduce((total, { rate }) => total + rate, 0);
}

/** Returns what the PDF says when its species or rates differ from the game's. */
function describeCorrection(doc: RawMethod, encounters: Encounter[]): string | null {
  const documented = new Map<string, number>();
  for (const { names, rate } of doc.encounters) {
    const ids = names.flatMap((name) =>
      name === "Nidoran (both)" ? ["nidoran-f", "nidoran-m"] : [speciesId(requireSpecies(name))],
    );
    const key = ids.sort().join("+");
    documented.set(key, (documented.get(key) ?? 0) + rate);
  }
  const actual = new Map<string, number>();
  for (const { species, rate } of encounters) {
    const key = [...species].sort().join("+");
    actual.set(key, (actual.get(key) ?? 0) + rate);
  }
  const same =
    documented.size === actual.size &&
    [...actual].every(([key, rate]) => documented.get(key) === rate);
  if (same) return null;
  return doc.encounters.map(({ names, rate }) => `${names.join(" & ")} ${rate}%`).join(", ");
}
