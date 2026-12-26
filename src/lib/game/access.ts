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
  const gate = /waterfall/i.test(table.requirement ?? "") ? WATERFALL : METHOD_CHAPTER[table.method];
  if (!gate || gate.chapter <= area.chapter) return { chapter: area.chapter, reason: null };
  return gate;
}
