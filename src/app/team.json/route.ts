import { abilities, baseSpecies, getLearnset, machineMoves, moves, species } from "@/lib/data";
import { items } from "@/lib/data/items";
import { CATEGORIES, type PackedTeamData } from "@/lib/team/team-data";

/** Items that change a matchup, or that people build teams around. */
const CATEGORIES_WORTH_HOLDING = new Set(["mega-stone", "held", "berry", "gem"]);

export function GET() {
  const moveIndex = new Map(moves.map((move, i) => [move.id, i]));

  const data: PackedTeamData = {
    moves: moves.map(({ id, name, type, category, power }) => [
      id,
      name,
      type,
      CATEGORIES.indexOf(category) as 0 | 1 | 2,
      power,
    ]),
    species: baseSpecies.map((s) => {
      const { levelUp, machines } = getLearnset(s.id);
      const known = new Set([
        ...levelUp.map(({ move }) => move),
        ...machines.map((machine) => machineMoves[machine]!),
      ]);
      return [
        s.id,
        s.name,
        s.sprite,
        s.types,
        [...s.abilities, ...(s.hiddenAbility ? [s.hiddenAbility] : [])],
        [...known].map((id) => moveIndex.get(id)!),
      ];
    }),
    megas: species
      .filter((s) => s.megaStone)
      .map((s) => [s.baseId!, s.name, s.sprite, s.types, s.abilities[0]!, s.megaStone!]),
    abilities: abilities.map(({ id, name }) => [id, name]),
    items: items
      .filter((item) => CATEGORIES_WORTH_HOLDING.has(item.category))
      .map(({ id, name }) => [id, name]),
  };
  return Response.json(data);
}
