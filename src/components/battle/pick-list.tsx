import Link from "next/link";
import { Sprite } from "@/components/pokemon-image";
import { TypeChips } from "@/components/type-chip";
import { cn } from "@/lib/cn";
import { getAbility, getMove, getSpecies } from "@/lib/data";
import { specialsFor } from "@/lib/data/specials";
import type { Opponent } from "@/lib/game/battle-analysis";
import type { Pick } from "@/lib/game/model";

/** Pokémon you could already have that should win most of their duels here. */
export function PickList({ picks, party }: { picks: Pick[]; party: Opponent[] }) {
  if (picks.length === 0) return null;
  return (
    <section aria-labelledby="picks" className="mt-12">
      <h2 id="picks" className="text-2xl">
        Good picks you could already have
      </h2>
      <p className="mt-1 max-w-3xl text-muted">
        Everything you can have by now, matched one on one against this team with a damage
        calculator. It assumes the same level as their strongest, average IVs, no items or training,
        and nobody using status moves, so treat it as a hint.
      </p>
      <ul className="mt-3 grid gap-x-10 lg:grid-cols-2">
        {picks.map((pick) => (
          <li key={pick.species} className="flex items-start gap-3 border-t border-line py-3">
            <Sprite id={getSpecies(pick.species).sprite} className="size-16" />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Link
                  href={`/pokedex/${pick.species}`}
                  className="text-lg font-bold hover:underline"
                >
                  {getSpecies(pick.species).name}
                </Link>
                <TypeChips types={getSpecies(pick.species).types} size="sm" />
              </p>
              <p className="text-sm">
                {describeOrigin(pick)} Uses <MoveLinks ids={pick.moves} />.
                {pick.ability && ` It needs the ability ${getAbility(pick.ability).name}.`}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2">
                <span className="text-sm text-muted">
                  Beats {pick.beats.length} of {party.length}
                </span>
                <Opponents party={party} beats={pick.beats} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** "Fire Punch, Rock Tomb and Earthquake" */
function MoveLinks({ ids }: { ids: string[] }) {
  return ids.map((id, i) => (
    <span key={id}>
      {i > 0 && (i === ids.length - 1 ? " and " : ", ")}
      <Link href={`/moves/${id}`} className="link">
        {getMove(id).name}
      </Link>
    </span>
  ));
}

function describeOrigin({ species, from, place }: Pick): string {
  if (species === from) return `From ${place}.`;
  // You only get one of each three starters.
  const isChoice = specialsFor(from).some((s) => s.kind === "starter" && s.place === place);
  return `Evolves from ${getSpecies(from).name}, ${isChoice ? "if you chose it in " : ""}${place}.`;
}

function Opponents({ party, beats }: { party: Opponent[]; beats: number[] }) {
  return (
    <span className="flex">
      {party.map(({ species, mega }, i) => {
        const { name, sprite } = mega ?? species;
        const beaten = beats.includes(i);
        return (
          <Sprite
            key={i}
            id={sprite}
            alt={beaten ? name : `not ${name}`}
            className={cn("size-8", !beaten && "opacity-25 grayscale")}
          />
        );
      })}
    </span>
  );
}
