import { defend } from "./matchup.ts";
import type { Species } from "./model.ts";
import type { TypeName } from "./type-chart.ts";

/** What the type tools need to know about a Pokémon or one of its formes. */
export interface RosterEntry {
  id: string;
  /** Set on formes and Mega Evolutions: the Pokémon they belong to. */
  baseId: string | null;
  name: string;
  sprite: number;
  types: TypeName[];
  ability: string | null;
}

/** The ability to count on: only when a single one is possible does it always defend with it. */
export function sureAbility({ abilities }: Pick<Species, "abilities">): string | null {
  return abilities.length === 1 ? abilities[0]! : null;
}

/** Leaves out a forme when its Pokémon is there too, since it would only say the same again. */
function withoutRepeats(entries: RosterEntry[]): RosterEntry[] {
  const ids = new Set(entries.map(({ id }) => id));
  return entries.filter(({ baseId }) => !baseId || !ids.has(baseId));
}

/** Everyone with exactly these types. */
export function findTyping(roster: RosterEntry[], types: TypeName[]): RosterEntry[] {
  return withoutRepeats(
    roster.filter(
      (entry) =>
        entry.types.length === types.length && types.every((type) => entry.types.includes(type)),
    ),
  );
}

/** Everyone who takes less than normal damage from every one of these types. */
export function findWalls(roster: RosterEntry[], attacking: TypeName[]): RosterEntry[] {
  return withoutRepeats(
    roster.filter((entry) => attacking.every((type) => defend(type, entry).multiplier < 1)),
  );
}

export function describeWalls(walls: RosterEntry[]): string {
  const list = new Intl.ListFormat("en-GB").format(walls.slice(0, 4).map(({ name }) => name));
  if (walls.length === 0) return "Nothing in the game resists all of them.";
  if (walls.length <= 4) return `Only ${list} can resist all of them.`;
  return `${walls.length} Pokémon resist all of them, for example ${list}.`;
}
