import type { Area, EncounterTable } from "./model.ts";

/**
 * The chapter in which each way of finding Pokémon starts to work. Rods and Rock Smash count
 * from the moment you are given them; Surf from the Rumble Badge that lets you use it.
 */
const METHOD_CHAPTER: Record<string, { chapter: number; reason: string }> = {
  "Rock Smash": { chapter: 2, reason: "TM94 Rock Smash is a gift in Ambrette Town" },
  "Old Rod": { chapter: 2, reason: "the Old Rod is a gift in Ambrette Aquarium" },
  "Good Rod": { chapter: 4, reason: "the Good Rod is a gift at the Coumarine City harbour" },
  Surf: { chapter: 4, reason: "HM03 Surf is a gift in Shalour City, after the Rumble Badge" },
  "Super Rod": {
    chapter: 7,
    reason: "the Super Rod is a gift in the fishing hut at the Lumiose end of Route 16",
  },
};

const WATERFALL = {
  chapter: 9,
  reason: "it lies below a waterfall, and HM05 needs the Iceberg Badge",
};

/** When a table's Pokémon can first be met, which may be long after you first walk through. */
export function tableAccess(area: Pick<Area, "chapter">, table: EncounterTable) {
  const gate = /waterfall/i.test(table.requirement ?? "")
    ? WATERFALL
    : METHOD_CHAPTER[table.method];
  if (!gate || gate.chapter <= area.chapter) return { chapter: area.chapter, reason: null };
  return gate;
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
