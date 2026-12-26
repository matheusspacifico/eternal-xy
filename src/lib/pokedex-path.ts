import type { Species } from "@/lib/game/model";

/** Where a Pokémon is described. A forme has its card on the page of the species it belongs to. */
export function pokedexPath({ id, baseId }: Pick<Species, "id" | "baseId">): string {
  return baseId ? `/pokedex/${baseId}#${id}` : `/pokedex/${id}`;
}
