import "server-only";

import { getAbility, getMove, getSpecies } from "@/lib/data";
import { getItem } from "@/lib/data/items";
import { listWarnings, type Opponent } from "@/lib/game/battle-analysis";
import type { PartyMember } from "@/lib/game/model";

export function opponentsOf(party: PartyMember[]): Opponent[] {
  return party.map((member) => ({
    member,
    species: getSpecies(member.species),
    mega: member.mega ? getSpecies(member.mega) : null,
    moves: member.moves.map(getMove),
  }));
}

const NAMES = {
  item: (id: string) => getItem(id).name,
  ability: (id: string) => getAbility(id).name,
  move: (id: string) => getMove(id).name,
};

export function warningsFor(party: Opponent[]) {
  return listWarnings(party, (kind, id) => NAMES[kind](id));
}

export function levelRange(party: PartyMember[]): string {
  const levels = party.map((member) => member.level);
  const low = Math.min(...levels);
  const high = Math.max(...levels);
  return low === high ? `Level ${low}` : `Level ${low} to ${high}`;
}
