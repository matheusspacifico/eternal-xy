import type { TeamMove } from "@/lib/game/team";
import type { TypeName } from "@/lib/game/type-chart";

/*
 * The planner needs every Pokémon's moves, so its data travels as one file in which each Pokémon
 * is a tuple that refers to moves by position. That keeps it around a tenth of the size.
 */
type PackedSpecies = [
  id: string,
  name: string,
  sprite: number,
  types: TypeName[],
  abilities: string[],
  moves: number[],
  baseId: string | null,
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
  moves: TeamMove[];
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
  /** What it learns itself and what its earlier stages learn. */
  moves: TeamMove[];
  /** Set on alternate formes: the species whose Pokédex page they are on. */
  baseId: string | null;
}

export interface TeamMega {
  name: string;
  sprite: number;
  types: TypeName[];
  ability: string;
}

export interface TeamData {
  moves: Map<string, TeamMove>;
  species: Map<string, TeamSpecies>;
  /** Keyed by "species/stone". */
  megas: Map<string, TeamMega>;
  abilities: Map<string, string>;
  items: Map<string, string>;
}

export function unpack(packed: PackedTeamData): TeamData {
  return {
    moves: new Map(packed.moves.map((move) => [move.id, move])),
    species: new Map(
      packed.species.map(([id, name, sprite, types, abilities, positions, baseId]) => {
        const moves = positions.map((i) => packed.moves[i]!);
        return [id, { id, name, sprite, types, abilities, moves, baseId }];
      }),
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
