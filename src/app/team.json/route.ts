import {
  abilities,
  evolutionInto,
  getLearnset,
  getSpecies,
  machineMoves,
  moves,
  species,
} from "@/lib/data";
import { items } from "@/lib/data/items";
import type { Species } from "@/lib/game/model";
import type { PackedTeamData } from "@/lib/team/team-data";

/** Items that change a matchup, or that people build teams around. */
const CATEGORIES_WORTH_HOLDING = new Set(["mega-stone", "held", "berry", "gem"]);

/** What a Rotom is taught by the appliance it enters. No level or TM gives it these. */
const APPLIANCE_MOVES: Record<string, string[]> = {
  "rotom-heat": ["overheat"],
  "rotom-wash": ["hydro-pump"],
  "rotom-frost": ["blizzard"],
  "rotom-fan": ["air-slash"],
  "rotom-mow": ["leaf-storm"],
};

/** Formes a Pokémon switches to and from. It keeps what it learned in the other one. */
const KEEPS_BASE_MOVES = new Set([
  "deoxys-attack",
  "deoxys-defense",
  "deoxys-speed",
  "meloetta-pirouette",
  "shaymin-sky",
]);

const abilitiesOf = ({ abilities, hiddenAbility }: Species) =>
  hiddenAbility ? [...abilities, hiddenAbility] : abilities;

/** What it can learn by level or machine, now or as an earlier stage. Egg and tutor moves are missing. */
function movesOf({ id, baseId }: Species): string[] {
  const { levelUp, machines } = getLearnset(id);
  const previous = evolutionInto(baseId ?? id);
  return [
    ...new Set([
      ...(APPLIANCE_MOVES[id] ?? []),
      ...levelUp.map(({ move }) => move),
      ...machines.map((machine) => machineMoves[machine]!),
      ...(previous ? movesOf(getSpecies(previous.from)) : []),
      ...(KEEPS_BASE_MOVES.has(id) ? movesOf(getSpecies(baseId!)) : []),
    ]),
  ];
}

/** Whether a forme has other types, abilities or moves than the species it belongs to. */
function isDistinct(forme: Species): boolean {
  const summary = (s: Species) => [s.types, abilitiesOf(s), movesOf(s).sort()].join();
  return summary(forme) !== summary(getSpecies(forme.baseId!));
}

export function GET() {
  const moveIndex = new Map(moves.map((move, i) => [move.id, i]));

  const data: PackedTeamData = {
    moves: moves.map(({ id, name, type, category, power, hits, traits }) => ({
      id,
      name,
      type,
      category,
      power,
      hits,
      traits,
    })),
    species: species
      .filter((s) => !s.megaStone && (!s.baseId || isDistinct(s)))
      .map((s) => [
        s.id,
        s.name,
        s.sprite,
        s.types,
        abilitiesOf(s),
        movesOf(s).map((id) => moveIndex.get(id)!),
        s.baseId,
      ]),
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
