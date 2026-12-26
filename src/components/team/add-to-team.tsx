import { TeamButton } from "@/components/team/team-button";
import { formesOf } from "@/lib/data";

/** Adds a species to your team, or says that it or one of its formes is on it already. */
export function AddToTeam({ speciesId, name }: { speciesId: string; name: string }) {
  const formes = formesOf(speciesId).map(({ id }) => id);
  return <TeamButton speciesId={speciesId} name={name} formes={formes} />;
}
