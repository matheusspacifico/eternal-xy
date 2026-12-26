"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Sprite } from "@/components/pokemon-image";
import { MatchupBoard } from "@/components/team/matchup-board";
import { TeamSlot } from "@/components/team/team-slot";
import { TypeChip, TypeChips } from "@/components/type-chip";
import { Combobox } from "@/components/ui/combobox";
import { attacksOf, coverageGaps, sharedWeaknesses, type Fighter } from "@/lib/game/team";
import { TEAM_SIZE, updateGuide, useGuide, type TeamMember } from "@/lib/store/guide-store";
import type { StoryBattle } from "@/lib/store/progress";
import { knownMembers, megaOf, toFighter } from "@/lib/team/members";
import type { BattleGroup } from "@/lib/team/planned-battles";
import { loadTeamData, type TeamData } from "@/lib/team/team-data";

interface TeamPlannerProps {
  groups: BattleGroup[];
  order: StoryBattle[];
}

export function TeamPlanner({ groups, order }: TeamPlannerProps) {
  const { state, ready } = useGuide();
  const [data, setData] = useState<TeamData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    loadTeamData().then(
      (loaded) => current && setData(loaded),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  if (failed && !data) {
    return (
      <p>
        The Pokémon data didn&apos;t load. Check your connection, then{" "}
        <button
          type="button"
          className="link font-bold"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          try again
        </button>
        .
      </p>
    );
  }
  if (!data || !ready) return <p role="status">Loading your team…</p>;
  return <Planner saved={state.team} data={data} groups={groups} order={order} />;
}

const DOUBLE_PRESS_MS = 400;

interface PlannerProps extends TeamPlannerProps {
  saved: TeamMember[];
  data: TeamData;
}

function Planner({ saved, data, groups, order }: PlannerProps) {
  const roster = useMemo(() => [...data.species.values()], [data]);
  const team = knownMembers(saved, data);
  const fighters = team.map((member) => toFighter(member, data));
  const armed = fighters.some((fighter) => attacksOf(fighter).length > 0);
  const megas = team.filter((member) => megaOf(member, data)).length;

  const setTeam = (change: (team: TeamMember[]) => TeamMember[]) =>
    updateGuide((guide) => ({ ...guide, team: change(knownMembers(guide.team, data)) }));

  // Other pages count the saved team, so members this page can't show have to leave the save too.
  const unknown = saved.length - team.length;
  useEffect(() => {
    if (unknown > 0) updateGuide((guide) => ({ ...guide, team: knownMembers(guide.team, data) }));
  }, [unknown, data]);

  // The second half of a double press lands on whatever moved under it, which has to stay.
  const changedAt = useRef(0);
  useEffect(() => {
    changedAt.current = performance.now();
  }, [saved]);

  return (
    <>
      <h2 className="sr-only">Your Pokémon</h2>
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
        {team.map((member, index) => (
          <TeamSlot
            key={`${index}-${member.species}`}
            member={member}
            species={data.species.get(member.species)!}
            fighter={fighters[index]!}
            data={data}
            onChange={(next) => setTeam((all) => all.map((old, i) => (i === index ? next : old)))}
            onRemove={(event) => {
              if (event.timeStamp - changedAt.current < DOUBLE_PRESS_MS) return;
              setTeam((all) => all.filter((_, i) => i !== index));
            }}
          />
        ))}
        {team.length < TEAM_SIZE && (
          <div className="rounded-xl border-2 border-dashed border-line p-3 sm:p-4">
            <h3 className="mb-2 text-lg">
              {team.length === 0 ? "Who is on your team?" : "Add another Pokémon"}
            </h3>
            <Combobox
              label="Pokémon name"
              options={roster}
              onPick={({ id }) =>
                setTeam((all) => [...all, { species: id, ability: null, item: null, moves: [] }])
              }
              render={(species) => (
                <span className="flex items-center gap-2">
                  <Sprite id={species.sprite} className="size-8" />
                  <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2">
                    <span className="font-bold">{species.name}</span>
                    <TypeChips types={species.types} size="sm" />
                  </span>
                </span>
              )}
            />
          </div>
        )}
      </div>

      {fighters.length > 0 && (
        <>
          <section aria-labelledby="versus" className="mt-14">
            <h2 id="versus" className="border-t-4 border-ink pt-3 text-2xl">
              Against a boss
            </h2>
            {megas > 1 && <p className="mt-3">Only one Pokémon can Mega Evolve in a battle.</p>}
            <MatchupBoard
              team={fighters}
              groups={groups}
              order={order}
              moves={data.moves}
              armed={armed}
            />
          </section>
          <div className="mt-14 grid gap-10 lg:grid-cols-2">
            <SharedWeaknesses team={fighters} />
            {armed && <Gaps team={fighters} />}
          </div>
        </>
      )}
    </>
  );
}

function SharedWeaknesses({ team }: { team: Fighter[] }) {
  const weaknesses = sharedWeaknesses(team);
  return (
    <section aria-labelledby="shared">
      <h2 id="shared" className="border-t-4 border-ink pt-3 text-2xl">
        Weaknesses you share
      </h2>
      {weaknesses.length === 0 ? (
        <p className="mt-3">
          No attacking type is a problem for two or more of you, unless as many others can take it.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {weaknesses.map(({ type, weak, resist }) => (
            <li key={type} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
              <span className="w-28">
                <TypeChip type={type} />
              </span>
              <span className="flex">
                {weak.map((i) => (
                  <Sprite key={i} id={team[i]!.sprite} alt={team[i]!.name} className="size-9" />
                ))}
              </span>
              <span className="text-sm text-muted">
                {resist.length === 0
                  ? "Nobody resists it"
                  : `${resist.map((i) => team[i]!.name).join(" and ")} can take it`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Gaps({ team }: { team: Fighter[] }) {
  const gaps = coverageGaps(team);
  return (
    <section aria-labelledby="gaps">
      <h2 id="gaps" className="border-t-4 border-ink pt-3 text-2xl">
        Types you can&apos;t hit hard
      </h2>
      <p className="mt-3">
        {gaps.length === 0
          ? "None. Somebody has a super-effective move for every type."
          : "Nobody on your team has a super-effective move against these."}
      </p>
      <div className="mt-3">
        <TypeChips types={gaps} />
      </div>
    </section>
  );
}
