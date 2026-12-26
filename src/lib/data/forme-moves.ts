import "server-only";

import { formesOf, getLearnset } from "@/lib/data";
import type { Species } from "@/lib/game/model";

/** The moves and their levels. The order of moves learned at the same level says nothing. */
const listOf = (id: string) =>
  getLearnset(id)
    .levelUp.map(({ level, move }) => `${level} ${move}`)
    .toSorted()
    .join();

/**
 * The formes that learn other moves by level than the Pokémon itself, such as female Meowstic. Those
 * that share a list are kept together. Mega Evolutions and Aegislash's Blade Forme only last for a
 * battle and keep the moves the Pokémon had, so they don't count.
 */
export function formesWithOwnMoves(id: string): Species[][] {
  const own = formesOf(id).filter(
    (forme) =>
      !forme.megaStone && forme.id !== "aegislash-blade" && listOf(forme.id) !== listOf(id),
  );
  return [...Map.groupBy(own, (forme) => listOf(forme.id)).values()];
}
