import { JumpLink } from "@/components/battle/jump-link";
import { Sprite } from "@/components/pokemon-image";
import { TypeChip } from "@/components/type-chip";
import type { Opponent, Threat } from "@/lib/game/battle-analysis";

/** The attacking types you will be hit with, and who has them. */
export function ThreatList({ threats, party }: { threats: Threat[]; party: Opponent[] }) {
  return (
    <section aria-labelledby="threats">
      <h2 id="threats" className="text-2xl">
        What they hit you with
      </h2>
      <p className="mt-1 text-muted">
        Think twice about Pokémon that are weak to the types near the top.
      </p>
      <ul className="mt-3 divide-y divide-line">
        {threats.map(({ type, from }) => (
          <li key={type} className="flex items-center gap-3 py-1">
            <span className="w-28 shrink-0">
              <TypeChip type={type} />
            </span>
            <span className="flex flex-wrap gap-1">
              {from.map((i) => {
                const { species, mega } = party[i]!;
                const { name, sprite } = mega ?? species;
                return (
                  <JumpLink
                    key={i}
                    to={`slot-${i + 1}`}
                    title={name}
                    className="rounded-md hover:bg-sunken"
                  >
                    <Sprite id={sprite} alt={name} className="size-9" />
                  </JumpLink>
                );
              })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
