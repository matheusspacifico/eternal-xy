import type { TeamMove } from "@/lib/game/team";
import type { TypeName } from "@/lib/game/type-chart";

/*
 * The planner needs every Pokémon's moves, so its data travels as one file of tuples in which
 * moves are referred to by position. That keeps it around a tenth of the size of plain objects.
 */
type PackedMove = [
  id: string,
  name: string,
  type: TypeName,
  category: 0 | 1 | 2,
  power: number | null,
];
type PackedSpecies = [
  id: string,
  name: string,
  sprite: number,
  types: TypeName[],
  abilities: string[],
  moves: number[],
];
type PackedMega = [
  baseId: string,
  name: string,
  sprite: number,
  types: TypeName[],
  ability: string,
  stone: string,
];
type Named = [id: string, name: string];

export interface PackedTeamData {
  moves: PackedMove[];
  species: PackedSpecies[];
  megas: PackedMega[];
  abilities: Named[];
  items: Named[];
}

export interface TeamSpecies {
  id: string;
  name: string;
  sprite: number;
  types: TypeName[];
  abilities: string[];
  moves: TeamMove[];
}

export interface TeamMega {
  name: string;
  sprite: number;
  types: TypeName[];
  ability: string;
}

export interface TeamData {
  species: Map<string, TeamSpecies>;
  /** Keyed by "species/stone". */
  megas: Map<string, TeamMega>;
  abilities: Map<string, string>;
  items: Map<string, string>;
}

export const CATEGORIES = ["Physical", "Special", "Status"] as const;

export function unpack(packed: PackedTeamData): TeamData {
  const moves: TeamMove[] = packed.moves.map(([id, name, type, category, power]) => ({
    id,
    name,
    type,
    category: CATEGORIES[category],
    power,
  }));
  return {
    species: new Map(
      packed.species.map(([id, name, sprite, types, abilities, moveIndexes]) => [
        id,
        { id, name, sprite, types, abilities, moves: moveIndexes.map((i) => moves[i]!) },
      ]),
    ),
    megas: new Map(
      packed.megas.map(([baseId, name, sprite, types, ability, stone]) => [
        `${baseId}/${stone}`,
        { name, sprite, types, ability },
      ]),
    ),
    abilities: new Map(packed.abilities),
    items: new Map(packed.items),
  };
}

let request: Promise<TeamData> | null = null;

export function loadTeamData(): Promise<TeamData> {
  request ??= fetch("/team.json")
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json() as Promise<PackedTeamData>;
    })
    .then(unpack)
    .catch((error: unknown) => {
      request = null; // Let the next attempt retry.
      throw error;
    });
  return request;
}
