import { JumpLink } from "@/components/battle/jump-link";
import { MultiplierMark } from "@/components/matchup-list";
import { Sprite } from "@/components/pokemon-image";
import { TypeChip } from "@/components/type-chip";
import { cn } from "@/lib/cn";
import type { AttackRating, Opponent } from "@/lib/game/battle-analysis";

const SHOWN = 6;

/** Which attacking types to bring: one row per type, one column per opponent. */
export function AttackTable({ party, ratings }: { party: Opponent[]; ratings: AttackRating[] }) {
  return (
    <div>
      <Rows party={party} ratings={ratings.slice(0, SHOWN)} caption="Best attacking types" />
      <details className="group mt-2">
        <summary className="link inline-block font-bold">
          <span className="group-open:hidden">Show the other {ratings.length - SHOWN} types</span>
          <span className="hidden group-open:inline">Hide the other types</span>
        </summary>
        <div className="mt-2">
          <Rows party={party} ratings={ratings.slice(SHOWN)} caption="Other attacking types" />
        </div>
      </details>
    </div>
  );
}

interface RowsProps {
  party: Opponent[];
  ratings: AttackRating[];
  caption: string;
}

function Rows({ party, ratings, caption }: RowsProps) {
  return (
    <table className="w-full max-w-2xl table-fixed border-separate border-spacing-x-0.5 border-spacing-y-1">
      <caption className="sr-only">{caption} against each Pokémon on this team</caption>
      <thead>
        <tr>
          <th scope="col" className="w-22 sm:w-32">
            <span className="sr-only">Attacking type</span>
          </th>
          {party.map(({ species, mega }, i) => {
            const { name, sprite } = mega ?? species;
            return (
              <th key={i} scope="col" className="p-0 align-bottom font-normal">
                <JumpLink
                  to={`slot-${i + 1}`}
                  title={name}
                  className="mx-auto block w-fit rounded-md hover:bg-sunken"
                >
                  <Sprite id={sprite} alt={name} className="size-11 sm:size-14" />
                </JumpLink>
              </th>
            );
          })}
          <th scope="col" className="hidden w-36 sm:table-cell">
            <span className="sr-only">Summary</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {ratings.map(({ type, multipliers, strongAgainst }) => (
          <tr key={type}>
            <th scope="row" className="text-left font-normal">
              <TypeChip type={type} />
            </th>
            {multipliers.map((multiplier, i) => (
              <td key={i} className="p-0">
                <MultiplierMark
                  value={multiplier}
                  className={cn(
                    "h-8 w-full max-[22rem]:text-sm",
                    multiplier === 1 && "bg-panel font-normal text-muted",
                  )}
                />
              </td>
            ))}
            <td className="hidden pl-3 text-sm text-muted sm:table-cell">
              {strongAgainst > 0
                ? `Strong on ${strongAgainst} of ${party.length}`
                : "Strong on none"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
