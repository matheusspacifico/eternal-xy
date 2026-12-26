"use client";

import Link from "next/link";
import { useState } from "react";
import { MultiplierMark } from "@/components/matchup-list";
import { Sprite } from "@/components/pokemon-image";
import { Select } from "@/components/ui/fields";
import { cn } from "@/lib/cn";
import type { Rival, Starter } from "@/lib/game/model";
import { advantage, exchange, type Fighter } from "@/lib/game/team";
import { useGuide } from "@/lib/store/guide-store";
import { findPosition, type StoryBattle } from "@/lib/store/progress";

export interface PlannedBattle {
  id: string;
  label: string;
  variants: { id: string; rival: Rival | null; starter: Starter | null; party: Fighter[] }[];
}

interface MatchupBoardProps {
  team: Fighter[];
  battles: PlannedBattle[];
  story: StoryBattle[];
  /** False until someone on the team has a damaging move. */
  armed: boolean;
}

/** Your team down the side, theirs across the top: what you do to each other. */
export function MatchupBoard({ team, battles, story, armed }: MatchupBoardProps) {
  const { state } = useGuide();
  const [chosen, setChosen] = useState<string | null>(null);

  const next = findPosition(story, state.beaten).next;
  const battle = battles.find((b) => b.id === (chosen ?? next)) ?? battles[0]!;
  const variant =
    battle.variants.find(
      (v) =>
        (!v.rival || v.rival === (state.rival ?? "calem")) &&
        (!v.starter || v.starter === (state.starter ?? "chespin")),
    ) ?? battle.variants[0]!;

  const rows = team.map((mine) => variant.party.map((theirs) => exchange(mine, theirs)));
  const answers = variant.party.map((_, column) => {
    const ranked = team
      .map((mine, row) => ({
        mine,
        result: rows[row]![column]!,
        score: advantage(rows[row]![column]!),
      }))
      .filter(({ result }) => (result.deals?.matchup.multiplier ?? 0) > 0)
      .sort((a, b) => b.score - a.score);
    return ranked[0];
  });

  return (
    <div className="mt-3">
      <div className="max-w-md">
        <Select label="Battle" value={battle.id} onChange={setChosen}>
          {battles.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
              {id === next ? " (next)" : ""}
            </option>
          ))}
        </Select>
      </div>

      {!armed ? (
        <p className="mt-4">Give your Pokémon some moves to see how they do against this team.</p>
      ) : (
        <>
          <p className="mt-4 text-muted">
            Each cell shows your best move&apos;s damage on top and their best against you below.
            Darker orange is more damage.
          </p>
          <div className="relative mt-2 overflow-x-auto">
            <table className="border-separate border-spacing-1">
              <caption className="sr-only">
                Best multiplier each of your Pokémon deals to, and takes from, each opponent
              </caption>
              <thead>
                <tr>
                  <td />
                  {variant.party.map((theirs, i) => (
                    <th key={i} scope="col" className="p-0 font-normal">
                      <Sprite id={theirs.sprite} alt={theirs.name} className="mx-auto size-14" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {team.map((mine, row) => (
                  <tr key={row}>
                    <th scope="row" className="p-0 pr-1 font-normal">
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
                          answers[column]?.mine === mine && "ring-3 ring-ink",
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
            {variant.party.map((theirs, i) => {
              const answer = answers[i];
              return (
                <li key={i} className="flex items-center gap-3 py-1.5">
                  <Sprite id={theirs.sprite} className="size-11" />
                  <p>
                    <b>{theirs.name}</b>:{" "}
                    {answer ? (
                      <>
                        {answer.mine.name} with {answer.result.deals!.move.name}
                        {answer.result.takes && (
                          <span className="text-muted">
                            . Watch for {answer.result.takes.move.name}.
                          </span>
                        )}
                      </>
                    ) : (
                      "nobody can damage it."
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

function Mark({ multiplier, className }: { multiplier?: number; className?: string }) {
  if (multiplier === undefined) {
    return <span className={cn("block text-center text-sm text-muted", className)}>None</span>;
  }
  return <MultiplierMark value={multiplier} className={cn("w-full min-w-0 text-sm", className)} />;
}
