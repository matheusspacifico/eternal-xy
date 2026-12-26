"use client";

import { useEffect, useMemo, useState } from "react";
import { Sprite } from "@/components/pokemon-image";
import { MatchupBoard } from "@/components/team/matchup-board";
import { TeamSlot } from "@/components/team/team-slot";
import { TypeChip, TypeChips } from "@/components/type-chip";
import { Combobox } from "@/components/ui/combobox";
import { coverageGaps, sharedWeaknesses, type Fighter } from "@/lib/game/team";
import { TEAM_SIZE, updateGuide, useGuide, type TeamMember } from "@/lib/store/guide-store";
import type { StoryBattle } from "@/lib/store/progress";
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
  return <Planner team={state.team} data={data} groups={groups} order={order} />;
}

/** Applies the chosen ability, item and Mega Evolution. */
function toFighter(member: TeamMember, data: TeamData): Fighter | null {
  const species = data.species.get(member.species);
  if (!species) return null;
  const moves = species.moves.filter((move) => member.moves.includes(move.id));
  const mega = member.item ? data.megas.get(`${member.species}/${member.item}`) : undefined;
  if (mega) return { ...mega, moves };
  return {
    name: species.name,
    sprite: species.sprite,
    types: species.types,
    ability: member.ability ?? species.abilities[0],
    item: member.item,
    moves,
  };
}

interface PlannerProps extends TeamPlannerProps {
  team: TeamMember[];
  data: TeamData;
}

function Planner({ team, data, groups, order }: PlannerProps) {
  const roster = useMemo(() => [...data.species.values()], [data]);
  const slots = team.flatMap((member, index) => {
    const fighter = toFighter(member, data);
    return fighter ? [{ member, index, fighter, species: data.species.get(member.species)! }] : [];
  });
  const fighters = slots.map(({ fighter }) => fighter);
  const armed = fighters.some((f) => f.moves.some((move) => move.category !== "Status"));

  const setTeam = (change: (team: TeamMember[]) => TeamMember[]) =>
    updateGuide((guide) => ({ ...guide, team: change(guide.team) }));

  return (
    <>
      <div className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
        {slots.map(({ member, index, fighter, species }) => (
          <TeamSlot
            key={`${index}-${member.species}`}
            member={member}
            species={species}
            fighter={fighter}
            data={data}
            onChange={(next) => setTeam((all) => all.map((old, i) => (i === index ? next : old)))}
            onRemove={() => setTeam((all) => all.filter((_, i) => i !== index))}
          />
        ))}
        {team.length < TEAM_SIZE && (
          <div className="rounded-xl border-2 border-dashed border-line p-4">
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
        <p className="mt-3">No attacking type troubles more of your team than can take it.</p>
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
