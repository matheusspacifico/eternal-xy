import type { Area, EncounterTable } from "./model.ts";

export interface Gate {
  chapter: number;
  /** The stop on the journey that lifts it; null when it lifts as the chapter starts. */
  place: string | null;
  reason: string;
}

/**
 * The chapter in which each way of finding Pokémon starts to work. Rods and Rock Smash count
 * from the moment you are given them; Surf from the Rumble Badge that lets you use it.
 */
const METHOD_GATE: Record<string, Gate> = {
  "Rock Smash": {
    chapter: 2,
    place: "Ambrette Town",
    reason: "TM94 Rock Smash is a gift in Ambrette Town",
  },
  "Old Rod": {
    chapter: 2,
    place: "Ambrette Town",
    reason: "the Old Rod is a gift in Ambrette Aquarium",
  },
  "Good Rod": {
    chapter: 4,
    place: "Coumarine City",
    reason: "the Good Rod is a gift at the Coumarine City harbour",
  },
  Surf: {
    chapter: 4,
    place: "Route 12",
    reason: "HM03 Surf is a gift in Shalour City, after the Rumble Badge",
  },
  "Super Rod": {
    chapter: 7,
    place: "Route 16",
    reason: "the Super Rod is a gift in the fishing hut at the Lumiose end of Route 16",
  },
};

const WATERFALL: Gate = {
  chapter: 9,
  place: null,
  reason: "it lies below a waterfall, and HM05 needs the Iceberg Badge",
};

/** Before the duel you can only reach the fenced grass by the Shalour City gate. */
const ROUTE_12: Gate = {
  chapter: 4,
  place: "Tower of Mastery",
  reason:
    "a man at the Shalour City end stops you until you have beaten Korrina at the top of the Tower of Mastery",
};
const OPEN_ON_ROUTE_12 = ["Grass", "Hordes"];

/** Everything that has to happen before a table can be used, besides reaching the area. */
export function gatesOn(area: Pick<Area, "id">, table: EncounterTable): Gate[] {
  return [
    /waterfall/i.test(table.requirement ?? "") ? WATERFALL : METHOD_GATE[table.method],
    area.id === "route-12" && !OPEN_ON_ROUTE_12.includes(table.method) ? ROUTE_12 : undefined,
  ].filter((gate) => gate !== undefined);
}

/** When a table's Pokémon can first be met, which may be long after you first walk through. */
export function tableAccess(area: Pick<Area, "id" | "chapter">, table: EncounterTable) {
  let access: { chapter: number; reason: string | null } = { chapter: area.chapter, reason: null };
  for (const gate of gatesOn(area, table)) {
    // A tool of the same chapter is worth naming too: it may be handed out further on.
    if (gate.chapter > access.chapter || (!access.reason && gate.chapter === area.chapter))
      access = gate;
  }
  return access;
}

export interface RepelTrick {
  /** Species that still appear. */
  species: string;
  /** Lead with a Pokémon in this level range. */
  lead: [min: number, max: number];
}

/**
 * A Repel keeps away anything weaker than the Pokémon at the front of your party. When a rare
 * species outlevels everything else in its table, the right lead makes it the only one left.
 */
export function findRepelTrick({ method, encounters }: EncounterTable): RepelTrick | null {
  if (method === "Hordes" || method === "Rock Smash" || method.endsWith("Rod")) return null;
  const [top] = [...encounters].sort((a, b) => b.levels[0] - a.levels[0]);
  if (!top || top.rate > 5) return null;
  const others = encounters.filter((encounter) => encounter !== top);
  const strongest = Math.max(...others.map((encounter) => encounter.levels[1]));
  if (top.levels[0] <= strongest) return null;
  return { species: top.species[0]!, lead: [strongest + 1, top.levels[0]] };
}
