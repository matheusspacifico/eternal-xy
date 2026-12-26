"use client";

import Link from "next/link";
import { useState } from "react";
import { MatchupList, MultiplierMark } from "@/components/matchup-list";
import { Sprite } from "@/components/pokemon-image";
import { TypeChip } from "@/components/type-chip";
import { TypePicker } from "@/components/types/type-picker";
import { defensiveProfile } from "@/lib/game/matchup";
import { effectiveness, TYPES, type TypeName } from "@/lib/game/type-chart";

export interface RosterEntry {
  id: string;
  name: string;
  sprite: number;
  types: TypeName[];
}

const EXAMPLES = 12;

/** Pick what you are facing and see what hurts it. */
export function DefenceLab({ roster }: { roster: RosterEntry[] }) {
  const [types, setTypes] = useState<TypeName[]>(["Dragon", "Flying"]);
  const matches = roster.filter(
    (entry) =>
      entry.types.length === types.length && types.every((type) => entry.types.includes(type)),
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <TypePicker
        legend="Pick one or two types."
        selected={types}
        limit={2}
        onChange={setTypes}
      />
      <div aria-live="polite" className="rounded-xl bg-panel p-4 sm:p-5">
        {types.length === 0 ? (
          <p className="text-muted">Pick a type to see what it is weak to.</p>
        ) : (
          <>
            <h3 className="mb-3 text-xl">{types.join(" and ")}</h3>
            <MatchupList matchups={defensiveProfile({ types })} />
            <h4 className="mt-5 font-bold">
              {matches.length === 0
                ? "No Pokémon in the game has this typing"
                : matches.length === 1
                  ? "One Pokémon has this typing"
                  : `${matches.length} Pokémon have this typing`}
            </h4>
            <ul className="mt-2 flex flex-wrap gap-1">
              {matches.slice(0, EXAMPLES).map((entry) => (
                <li key={entry.id}>
                  <Link
                    href={`/pokedex/${entry.id}`}
                    title={entry.name}
                    className="block rounded-md hover:bg-sunken"
                  >
                    <Sprite id={entry.sprite} alt={entry.name} className="size-12" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

/** Pick a moveset's types and see what it reaches, and what shrugs it off. */
export function CoverageLab({ roster }: { roster: RosterEntry[] }) {
  const [types, setTypes] = useState<TypeName[]>(["Ground", "Ice"]);
  const best = (defending: readonly TypeName[]) =>
    Math.max(...types.map((type) => effectiveness(type, defending)));

  const groups = [
    { value: 2, label: "Hits hard", types: TYPES.filter((type) => best([type]) === 2) },
    { value: 1, label: "Hits normally", types: TYPES.filter((type) => best([type]) === 1) },
    { value: 0.5, label: "Barely scratches", types: TYPES.filter((type) => best([type]) === 0.5) },
    { value: 0, label: "Can't touch", types: TYPES.filter((type) => best([type]) === 0) },
  ].filter((group) => group.types.length > 0);

  const walls = types.length > 0 ? roster.filter((entry) => best(entry.types) < 1) : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <TypePicker
        legend="Pick up to four attacking types, like the moves on one Pokémon."
        selected={types}
        limit={4}
        onChange={setTypes}
      />
      <div aria-live="polite" className="rounded-xl bg-panel p-4 sm:p-5">
        {types.length === 0 ? (
          <p className="text-muted">Pick an attacking type to see what it covers.</p>
        ) : (
          <>
            <h3 className="mb-3 text-xl">{types.join(", ")}</h3>
            <dl className="space-y-3">
              {groups.map((group) => (
                <div key={group.value}>
                  <dt className="flex items-center gap-2">
                    <MultiplierMark value={group.value} />
                    {group.label}
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1">
                    {group.types.map((type) => (
                      <TypeChip key={type} type={type} size="sm" />
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-5">{describeWalls(walls.map((entry) => entry.name))}</p>
          </>
        )}
      </div>
    </div>
  );
}

function describeWalls(names: string[]): string {
  if (names.length === 0) return "Nothing in the game resists all of them.";
  if (names.length <= 4) return `Only ${names.join(", ")} can resist all of them.`;
  return `${names.length} Pokémon resist all of them, for example ${names.slice(0, 4).join(", ")}.`;
}
