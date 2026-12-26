import type { Fighter } from "@/lib/game/team";
import type { TeamMember } from "@/lib/store/guide-store";
import type { TeamData, TeamMega } from "@/lib/team/team-data";

/** Leaves out what the guide doesn't know, so an old or edited save can't take up a slot. */
export function knownMembers(team: TeamMember[], data: TeamData): TeamMember[] {
  return team.flatMap(({ species: id, ability, item, moves }) => {
    const species = data.species.get(id);
    if (!species) return [];
    return [
      {
        species: id,
        ability: ability && species.abilities.includes(ability) ? ability : null,
        item: item && data.items.has(item) ? item : null,
        moves: [...new Set(moves)].filter((move) => species.moves.some(({ id }) => id === move)),
      },
    ];
  });
}

/** What a member turns into with the Mega Stone it holds. */
export function megaOf({ species, item }: TeamMember, { megas }: TeamData): TeamMega | undefined {
  return megas.get(`${species}/${item}`);
}

/** A member as it fights, with its ability and item, or Mega Evolved. */
export function toFighter(member: TeamMember, data: TeamData): Fighter {
  const species = data.species.get(member.species)!;
  const moves = species.moves.filter(({ id }) => member.moves.includes(id));
  const mega = megaOf(member, data);
  if (mega) return { ...mega, item: member.item, moves };
  return {
    name: species.name,
    sprite: species.sprite,
    types: species.types,
    ability: member.ability ?? species.abilities[0],
    item: member.item,
    moves,
  };
}
