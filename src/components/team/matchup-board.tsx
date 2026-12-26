"use client";

import Link from "next/link";
import { useState } from "react";
import { MultiplierMark } from "@/components/matchup-list";
import { Sprite } from "@/components/pokemon-image";
import { Select } from "@/components/ui/fields";
import { chooseVariant, type Choices } from "@/lib/battles/variant";
import { cn } from "@/lib/cn";
import { bestAnswer, exchange, type BestHit, type Fighter, type TeamMove } from "@/lib/game/team";
import { useGuide } from "@/lib/store/guide-store";
import { findPosition, type StoryBattle } from "@/lib/store/progress";
import type { BattleGroup } from "@/lib/team/planned-battles";

interface MatchupBoardProps {
  team: Fighter[];
  groups: BattleGroup[];
  order: StoryBattle[];
  /** Every move by id, to look up what the opponents use. */
  moves: Map<string, TeamMove>;
  /** False until someone on the team has a damaging move. */
  armed: boolean;
}

/** Your team down the side, theirs across the top: what you do to each other. */
export function MatchupBoard({ team, groups, order, moves, armed }: MatchupBoardProps) {
  const { state } = useGuide();
  const [chosen, setChosen] = useState<string | null>(null);

  const battles = groups.flatMap((group) => group.battles);
  const { next } = findPosition(order, state.beaten);
  const battle = battles.find(({ id }) => id === (chosen ?? next)) ?? battles[0]!;
  const { variant, open } = chooseVariant(battle.variants, state);
  const party: Fighter[] = variant.party.map((opponent) => ({
    ...opponent,
    moves: opponent.moves.map((id) => moves.get(id)!),
  }));

  const rows = team.map((mine) => party.map((theirs) => exchange(mine, theirs)));
  const answers = party.map((_, column) => bestAnswer(rows.map((row) => row[column]!)));

  return (
    <div className="mt-3">
      <div className="max-w-md">
        <Select label="Battle" value={battle.id} onChange={setChosen}>
          {groups.map(({ label, battles }) => (
            <optgroup key={label} label={label}>
              {battles.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                  {id === next ? " (next)" : ""}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </div>

      {!armed ? (
        <p className="mt-4">
          Give your Pokémon some attacking moves to see how they do against this team.
        </p>
      ) : (
        <>
          {open.length > 0 && <OpenChoice battleId={battle.id} team={variant} open={open} />}
          <p className="mt-4 max-w-2xl text-muted">
            Each cell shows your best move&apos;s damage on top and their best against you below.
            Stronger orange is more damage. The outlined cell in each column is your best answer.
          </p>
          <div
            role="region"
            aria-label="Matchup table"
            tabIndex={0}
            className="relative mt-2 overflow-x-auto"
          >
            <table className="border-separate border-spacing-1">
              <caption className="sr-only">
                Best multiplier each of your Pokémon deals to, and takes from, each opponent
              </caption>
              <thead>
                <tr>
                  <td className="sticky left-0 z-10 bg-ground" />
                  {party.map((theirs, i) => (
                    <th key={i} scope="col" className="p-0 font-normal">
                      <Sprite id={theirs.sprite} alt={theirs.name} className="mx-auto size-14" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {team.map((mine, row) => (
                  <tr key={row}>
                    <th
                      scope="row"
                      // The shadows close the gaps between rows, where cells would show through.
                      className="sticky left-0 z-10 bg-ground p-0 pr-1 font-normal shadow-[0_0.25rem_var(--ground),0_-0.25rem_var(--ground)]"
                    >
                      <Sprite
                        id={mine.sprite}
                        alt={mine.name}
                        className="size-12 min-w-12 sm:size-14"
                      />
                    </th>
                    {rows[row]!.map(({ deals, takes }, column) => (
                      <td
                        key={column}
                        className={cn(
                          "min-w-14 rounded-md bg-panel p-1 align-middle",
                          answers[column] === row && "ring-3 ring-ink",
                        )}
                      >
                        <span className="sr-only">You deal</span>
                        <Mark multiplier={deals?.matchup.multiplier} />
                        <span className="sr-only">, you take</span>
                        <Mark multiplier={takes?.matchup.multiplier} className="mt-1" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-6 text-lg">Your best answer to each</h3>
          <ul className="mt-2 divide-y divide-line">
            {party.map((theirs, column) => {
              const row = answers[column];
              return (
                <li key={column} className="flex items-center gap-3 py-1.5">
                  <Sprite id={theirs.sprite} className="size-11" />
                  <p>
                    <b>{theirs.name}</b>:{" "}
                    {row === undefined ? (
                      "nobody can damage it."
                    ) : (
                      <>
                        {team[row]!.name} with {rows[row]![column]!.deals!.move.name}.{" "}
                        <WatchFor hit={rows[row]![column]!.takes} />
                      </>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p className="mt-4">
        <Link href={`/battles/${battle.id}`} className="link font-bold">
          Open the full page for this battle
        </Link>
      </p>
    </div>
  );
}

interface OpenChoiceProps {
  battleId: string;
  /** Which version of the team is on show. */
  team: Choices;
  open: (keyof Choices)[];
}

/** Some teams depend on choices you haven't told the guide about yet. */
function OpenChoice({ battleId, team, open }: OpenChoiceProps) {
  const choices = (["starter", "rival"] as const).filter((choice) => open.includes(choice));
  const names = choices.map((choice) => team[choice]!.replace(/^./, (c) => c.toUpperCase()));
  return (
    <p className="mt-4">
      This is the team for {names.join(" and ")}.{" "}
      <Link href={`/battles/${battleId}`} className="link font-bold">
        Choose your {choices.join(" and ")}
      </Link>{" "}
      to see yours.
    </p>
  );
}

function WatchFor({ hit }: { hit: BestHit | null }) {
  if (!hit || hit.matchup.multiplier === 0) return null;
  return <span className="text-muted">Watch for {hit.move.name}.</span>;
}

function Mark({ multiplier, className }: { multiplier?: number; className?: string }) {
  if (multiplier === undefined) {
    return <span className={cn("block text-center text-sm text-muted", className)}>None</span>;
  }
  return <MultiplierMark value={multiplier} className={cn("w-full min-w-0 text-sm", className)} />;
}
