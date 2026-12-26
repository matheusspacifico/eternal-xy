"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { TypeChip } from "@/components/type-chip";
import { LoadMore, SearchField, Select } from "@/components/ui/fields";
import type { Move } from "@/lib/game/model";
import { TYPES } from "@/lib/game/type-chart";
import { normalize } from "@/lib/search/search";

export interface MoveEntry extends Omit<Move, "detail" | "priority"> {
  /** "TM26", when a machine teaches it. */
  machine: string | null;
}

const PAGE = 80;
type SortId = "name" | "power" | "accuracy" | "pp";

export function MoveBrowser({ moves }: { moves: MoveEntry[] }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [source, setSource] = useState("all");
  const [sort, setSort] = useState<SortId>("name");
  const [shown, setShown] = useState(PAGE);
  const search = useDeferredValue(normalize(query));

  const results = useMemo(
    () =>
      moves
        .filter(
          (move) =>
            (!search ||
              normalize(move.name).includes(search) ||
              move.machine?.toLowerCase() === search) &&
            (type === "all" || move.type === type) &&
            (category === "all" || move.category === category) &&
            (source === "all" || move.machine !== null),
        )
        .sort((a, b) =>
          sort === "name"
            ? a.name.localeCompare(b.name, "en")
            : (b[sort] ?? -1) - (a[sort] ?? -1) || a.name.localeCompare(b.name, "en"),
        ),
    [moves, search, type, category, source, sort],
  );

  const refine =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setShown(PAGE);
    };

  return (
    <>
      <div className="grid gap-3 rounded-xl bg-panel p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <SearchField label="Name or TM number" value={query} onChange={refine(setQuery)} />
        <Select label="Type" value={type} onChange={refine(setType)}>
          <option value="all">All</option>
          {TYPES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </Select>
        <Select label="Kind" value={category} onChange={refine(setCategory)}>
          <option value="all">All</option>
          <option>Physical</option>
          <option>Special</option>
          <option>Status</option>
        </Select>
        <Select label="Taught by" value={source} onChange={refine(setSource)}>
          <option value="all">Anything</option>
          <option value="machine">A TM or HM</option>
        </Select>
        <Select label="Sort by" value={sort} onChange={refine((value) => setSort(value as SortId))}>
          <option value="name">Name</option>
          <option value="power">Power</option>
          <option value="accuracy">Accuracy</option>
          <option value="pp">PP</option>
        </Select>
      </div>

      <p role="status" className="mt-6 mb-2 text-muted">
        {results.length === 0
          ? "No moves match. Try removing a filter."
          : `${results.length} moves`}
      </p>

      <ul className="divide-y divide-line">
        {results.slice(0, shown).map((move) => (
          <li
            key={move.id}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-2.5"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Link href={`/moves/${move.id}`} className="font-bold hover:underline">
                {move.name}
              </Link>
              <TypeChip type={move.type} size="sm" />
              {move.machine && <span className="tnum text-sm text-muted">{move.machine}</span>}
            </div>
            <dl className="tnum row-span-2 flex gap-3 text-right text-sm sm:gap-5">
              <Figure
                term="Power"
                value={move.category === "Status" ? "Status" : (move.power ?? "Varies")}
              />
              <Figure term="Hits" value={move.accuracy ? `${move.accuracy}%` : "Always"} />
              <Figure term="PP" value={move.pp} />
            </dl>
            <p className="text-sm text-muted">
              {move.category !== "Status" && `${move.category}. `}
              {move.effect}
            </p>
          </li>
        ))}
      </ul>
      {shown < results.length && <LoadMore onVisible={() => setShown((count) => count + PAGE)} />}
    </>
  );
}

function Figure({ term, value }: { term: string; value: string | number }) {
  return (
    <div className="min-w-9">
      <dt className="text-xs text-muted">{term}</dt>
      <dd className="font-bold">{value}</dd>
    </div>
  );
}
