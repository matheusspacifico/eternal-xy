"use client";

import Link from "next/link";
import { Sprite } from "@/components/pokemon-image";
import { TypeChip, TypeChips } from "@/components/type-chip";
import { Combobox } from "@/components/ui/combobox";
import { moveTypeFor } from "@/lib/game/matchup";
import { isTypeUnknown, type Fighter, type TeamMove } from "@/lib/game/team";
import type { TeamMember } from "@/lib/store/guide-store";
import type { TeamData, TeamSpecies } from "@/lib/team/team-data";

const MOVE_SLOTS = 4;

interface TeamSlotProps {
  member: TeamMember;
  species: TeamSpecies;
  fighter: Fighter;
  data: TeamData;
  onChange: (member: TeamMember) => void;
  onRemove: (event: React.MouseEvent) => void;
}

/** One of your Pokémon, editable in place. */
export function TeamSlot({ member, species, fighter, data, onChange, onRemove }: TeamSlotProps) {
  const free = species.moves.filter((move) => !member.moves.includes(move.id));
  // Formes are described on the page of the species they belong to.
  const page = species.baseId ? `${species.baseId}#${species.id}` : species.id;

  return (
    <article className="rounded-xl bg-panel p-3 sm:p-4">
      <header className="flex items-center gap-3">
        <Sprite id={fighter.sprite} className="size-16" />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg">
            <Link href={`/pokedex/${page}`} className="hover:underline">
              {fighter.name}
            </Link>
          </h3>
          <div className="mt-1">
            <TypeChips types={fighter.types} size="sm" />
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="self-start rounded-md px-2 py-1 text-sm font-bold text-link hover:bg-sunken"
        >
          Remove<span className="sr-only"> {species.name}</span>
        </button>
      </header>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="min-w-0">
          <span className="mb-1 block text-xs text-muted">Ability</span>
          <select
            value={member.ability ?? species.abilities[0]}
            onChange={(event) => onChange({ ...member, ability: event.target.value })}
            className="h-10 w-full rounded-md bg-ground px-2 text-sm ring-1 ring-field"
          >
            {species.abilities.map((id) => (
              <option key={id} value={id}>
                {data.abilities.get(id)}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-xs text-muted">Item</span>
          <select
            value={member.item ?? ""}
            onChange={(event) => onChange({ ...member, item: event.target.value || null })}
            className="h-10 w-full rounded-md bg-ground px-2 text-sm ring-1 ring-field"
          >
            <option value="">None</option>
            {[...data.items].map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <ul className="mt-3 divide-y divide-line">
        {member.moves.map((id) => {
          const move = data.moves.get(id)!;
          return (
            <li key={id} className="flex flex-wrap items-center gap-x-1.5 py-1.5">
              <span className="w-20 shrink-0">
                <MoveType move={move} ability={fighter.ability} />
              </span>
              <span className="min-w-0 flex-1 font-bold wrap-break-word">{move.name}</span>
              <span className="tnum text-sm text-muted">
                {move.category === "Status" ? "Status" : (move.power ?? "Varies")}
              </span>
              <button
                type="button"
                aria-label={`Forget ${move.name}`}
                onClick={() =>
                  onChange({ ...member, moves: member.moves.filter((other) => other !== id) })
                }
                className="grid size-8 place-items-center rounded-md text-muted hover:bg-sunken"
              >
                ×
              </button>
              {isTypeUnknown(move) && (
                <p className="w-full text-xs text-muted">
                  Its type depends on IVs, so the matchups leave it out.
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {member.moves.length < MOVE_SLOTS && (
        <Combobox
          label={`Add a move for ${species.name}`}
          placeholder="Add a move"
          options={free}
          onPick={(move) => onChange({ ...member, moves: [...member.moves, move.id] })}
          render={(move) => (
            <span className="flex items-center gap-2">
              <span className="min-w-0 flex-1">{move.name}</span>
              <MoveType move={move} ability={fighter.ability} />
              <span className="tnum w-10 text-right text-xs text-muted">
                {move.category === "Status" ? "–" : (move.power ?? "?")}
              </span>
            </span>
          )}
          className="mt-2"
        />
      )}
    </article>
  );
}

/** The type a move has when this Pokémon uses it. */
function MoveType({ move, ability }: { move: TeamMove; ability: Fighter["ability"] }) {
  if (isTypeUnknown(move)) return <span className="text-xs text-muted">Varies</span>;
  return <TypeChip type={moveTypeFor(move, ability)} size="sm" />;
}
