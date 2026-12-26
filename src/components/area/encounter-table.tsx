import Link from "next/link";
import { CaughtToggle } from "@/components/caught-toggle";
import { Sprite } from "@/components/pokemon-image";
import { TypeChips } from "@/components/type-chip";
import { getSpecies } from "@/lib/data";
import { getItem } from "@/lib/data/items";
import { findRepelTrick, tableAccess } from "@/lib/game/access";
import { chapterLabel } from "@/lib/game/chapters";
import type { Area, Encounter, EncounterTable } from "@/lib/game/model";

/** The most common slot in any table is around this rate, so bars fill the track without lying. */
const FULL_BAR = 65;

export function EncounterTableView({ area, table }: { area: Area; table: EncounterTable }) {
  const access = tableAccess(area, table);
  const trick = findRepelTrick(table);
  return (
    <section className="rounded-xl bg-panel p-3 sm:p-4">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 px-1">
        <h3 className="text-lg">{table.method}</h3>
        <p className="tnum text-sm text-muted">{describeLevels(table.levels)}</p>
      </header>
      {access.reason && (
        <p className="mt-1 px-1 text-sm">
          From {chapterLabel(access.chapter).toLowerCase()} on: {access.reason}.
        </p>
      )}
      <ul className="mt-2 divide-y divide-line">
        {table.encounters.map((encounter, i) => (
          <li key={i} className="py-1.5">
            <EncounterRow encounter={encounter} isHorde={table.method === "Hordes"} />
          </li>
        ))}
      </ul>
      {trick && (
        <p className="mt-2 rounded-md bg-marker px-3 py-2 text-sm text-[#101b28]">
          <b>Repel trick:</b> put a Pokémon at{" "}
          {describeLead(trick.lead)}{" "}
          first in your party and use a Repel. Only {getSpecies(trick.species).name} will appear.
        </p>
      )}
      {table.correction && (
        <p className="mt-2 px-1 text-xs text-muted">
          Read from the game files. The creator&apos;s PDF lists: {table.correction}.
        </p>
      )}
    </section>
  );
}

export function describeLevels([min, max]: [number, number]): string {
  return min === max ? `Level ${min}` : `Level ${min} to ${max}`;
}

function EncounterRow({ encounter, isHorde }: { encounter: Encounter; isHorde: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1 space-y-1">
        {encounter.species.map((id, i) => {
          const species = getSpecies(id);
          const count = isHorde ? encounter.counts?.[i] : undefined;
          return (
            <div key={id} className="flex items-center gap-2">
              <CaughtToggle speciesId={id} name={species.name} />
              <Sprite id={species.sprite} className="size-12" />
              <div className="min-w-0 flex-1">
                <p className="leading-tight">
                  <Link href={`/pokedex/${id}`} className="font-bold hover:underline">
                    {species.name}
                  </Link>
                  {count && <span className="text-muted"> ×{count}</span>}
                  {encounter.forme && (
                    <span className="text-sm text-muted"> ({encounter.forme})</span>
                  )}
                </p>
                <div className="mt-0.5">
                  <TypeChips types={species.types} size="sm" />
                </div>
                {species.heldItems.length > 0 && (
                  <p className="mt-0.5 text-xs text-muted">
                    Holds{" "}
                    {species.heldItems.map(({ item, rate }, n) => (
                      <span key={item}>
                        {n > 0 && ", "}
                        <Link href={`/items#${item}`} className="hover:underline">
                          {getItem(item).name}
                        </Link>{" "}
                        {rate === 100 ? "always" : `${rate}%`}
                      </span>
                    ))}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="w-20 shrink-0 text-right sm:w-28">
        <p className="tnum font-bold">{encounter.rate}%</p>
        <span aria-hidden="true" className="mt-0.5 ml-auto block h-1.5 w-full rounded-sm bg-sunken">
          <span
            className="block h-full rounded-sm bg-link"
            style={{ width: `${Math.min(100, (encounter.rate / FULL_BAR) * 100)}%` }}
          />
        </span>
        <p className="tnum mt-0.5 text-xs text-muted">
          Lv. {encounter.levels[0]}
          {encounter.levels[1] !== encounter.levels[0] && `–${encounter.levels[1]}`}
        </p>
      </div>
    </div>
  );
}

function describeLead([low, high]: [number, number]): string {
  if (low === high) return `exactly level ${low}`;
  return high - low === 1 ? `level ${low} or ${high}` : `level ${low} to ${high}`;
}
