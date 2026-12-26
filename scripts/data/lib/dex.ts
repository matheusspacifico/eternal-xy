import { Dex } from "@pkmn/dex";
import { FIELD_ITEMS } from "./field-items.ts";

/** Eternal X runs on X/Y, so every lookup uses the Gen 6 data set. */
export const dex = Dex.forGen(6);

/** URL- and id-safe form of a display name: "Farfetch'd" → "farfetchd", "Mr. Mime" → "mr-mime". */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .replace(/['’.%]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** The level-up file prints the game font's private-use glyphs for the gender signs. */
function cleanSpeciesName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace("\ue08e", "-M")
    .replace("\ue08f", "-F")
    .replace("♂", "-M")
    .replace("♀", "-F");
}

export function requireSpecies(name: string) {
  const species = dex.species.get(cleanSpeciesName(name));
  if (!species.exists || species.num < 1 || species.num > 721) {
    throw new Error(`Unknown Pokémon: "${name}"`);
  }
  return species;
}

export function requireMove(name: string) {
  const move = dex.moves.get(name);
  if (!move.exists || move.gen > 6) throw new Error(`Unknown move: "${name}"`);
  return move;
}

export function requireAbility(name: string) {
  const ability = dex.abilities.get(name);
  if (!ability.exists || ability.gen > 6) throw new Error(`Unknown ability: "${name}"`);
  return ability;
}

export function requireItem(name: string) {
  const item = dex.items.get(name);
  if (!item.exists || item.gen > 6) throw new Error(`Unknown item: "${name}"`);
  return item;
}

/** Checks an item name and returns the guide's id for it. */
export function itemId(name: string): string {
  return name in FIELD_ITEMS ? slugify(name) : slugify(requireItem(name).name);
}
