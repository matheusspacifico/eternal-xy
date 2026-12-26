import type { SpecialEncounter } from "../../../src/lib/game/model.ts";
import { requireSpecies } from "../lib/dex.ts";
import { speciesId } from "./species.ts";

/** data/curated/specials.json with species names checked and turned into ids. */
export function buildSpecials(curated: SpecialEncounter[]): SpecialEncounter[] {
  return curated.map((special) => ({
    ...special,
    species: speciesId(requireSpecies(special.species)),
  }));
}
