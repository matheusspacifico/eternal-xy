import type { Ability, Move } from "../../../src/lib/game/model.ts";
import type { TypeName } from "../../../src/lib/game/type-chart.ts";
import { dex, slugify } from "../lib/dex.ts";

const moveById = new Map(
  dex.moves
    .all()
    .filter((move) => move.gen <= 6)
    .map((move) => [slugify(move.name), move]),
);

const abilityById = new Map(
  dex.abilities
    .all()
    .filter((ability) => ability.gen <= 6)
    .map((ability) => [slugify(ability.name), ability]),
);

/** The source data spells it without the accent. */
export const accent = (text: string) => text.replace(/\bPokemon\b/g, "Pokémon");

/** Only the moves something in the guide can use, so the list has no dead ends. */
export function buildMoves(ids: Iterable<string>): Move[] {
  return [...new Set(ids)]
    .map((id) => {
      const move = moveById.get(id);
      if (!move) throw new Error(`Unknown move id: ${id}`);
      return {
        id,
        name: move.name,
        type: move.type as TypeName,
        category: move.category,
        // Moves with computed damage (Gyro Ball, Seismic Toss…) store 0 or 1.
        power: move.basePower > 1 ? move.basePower : null,
        accuracy: move.accuracy === true ? null : move.accuracy,
        pp: move.pp,
        priority: move.priority,
        effect: accent(move.shortDesc || move.desc),
        detail: move.desc && move.desc !== move.shortDesc ? accent(move.desc) : null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export function buildAbilities(ids: Iterable<string>): Ability[] {
  return [...new Set(ids)]
    .map((id) => {
      const ability = abilityById.get(id);
      if (!ability) throw new Error(`Unknown ability id: ${id}`);
      return { id, name: ability.name, effect: accent(ability.shortDesc || ability.desc) };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}
