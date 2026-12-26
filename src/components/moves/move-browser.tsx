"use client";

import Link from "next/link";
import { useDeferredValue, useMemo } from "react";
import { TypeChip } from "@/components/type-chip";
import {
  LoadMore,
  ResultCount,
  SearchField,
  Select,
  UntilRestored,
  useTabState,
} from "@/components/ui/fields";
import type { Move } from "@/lib/game/model";
import { TYPES } from "@/lib/game/type-chart";
import { isPartOf, normalize } from "@/lib/search/search";

export interface MoveEntry extends Omit<Move, "detail" | "priority"> {
  /** "TM26", when a machine teaches it. */
  machine: string | null;
}

const PAGE = 80;
type SortId = "name" | "power" | "accuracy" | "pp";
/** Where a move without a figure goes. One without an accuracy never misses, which beats 100%. */
const MISSING = { power: -1, accuracy: 101, pp: -1 };

export function MoveBrowser({ moves }: { moves: MoveEntry[] }) {
  const [query, setQuery] = useTabState("moves-query", "");
  const [type, setType] = useTabState("moves-type", "all");
  const [category, setCategory] = useTabState("moves-kind", "all");
  const [source, setSource] = useTabState("moves-source", "all");
  const [sort, setSort] = useTabState<SortId>("moves-sort", "name");
  const [shown, setShown] = useTabState("moves-shown", PAGE);
  const search = useDeferredValue(normalize(query));

  const results = useMemo(
    () =>
      moves
        .filter(
          (move) =>
            (!search || isPartOf(search, normalize(`${move.machine ?? ""} ${move.name}`))) &&
            (type === "all" || move.type === type) &&
            (category === "all" || move.category === category) &&
            (source === "all" || move.machine !== null),
        )
        .sort((a, b) =>
          sort === "name"
            ? a.name.localeCompare(b.name, "en")
            : (b[sort] ?? MISSING[sort]) - (a[sort] ?? MISSING[sort]) ||
              a.name.localeCompare(b.name, "en"),
        ),
    [moves, search, type, category, source, sort],
  );

  const refine =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setShown(PAGE);
    };

  const filtered = query !== "" || type !== "all" || category !== "all" || source !== "all";
  const clear = () => {
    setQuery("");
    setType("all");
    setCategory("all");
    setSource("all");
    setShown(PAGE);
  };

  return (
    <UntilRestored page="moves">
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

      <ResultCount onClear={filtered ? clear : undefined}>
        {results.length === 0
          ? "No moves match. Try removing a filter."
          : `${results.length} ${results.length === 1 ? "move" : "moves"}`}
      </ResultCount>

      <ul className="divide-y divide-line">
        {results.slice(0, shown).map((move) => (
          <li
            key={move.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-2.5"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Link href={`/moves/${move.id}`} className="py-0.5 font-bold hover:underline">
                {move.name}
              </Link>
              <TypeChip type={move.type} size="sm" />
              {move.machine && <span className="tnum text-sm text-muted">{move.machine}</span>}
            </div>
            <dl className="tnum grid grid-cols-[3rem_3.75rem_1.5rem] gap-x-2 text-right text-sm sm:row-span-2 sm:gap-x-5">
              <Figure
                term="Power"
                value={move.category === "Status" ? "Status" : (move.power ?? "Varies")}
              />
              <Figure term="Accuracy" value={move.accuracy ? `${move.accuracy}%` : "Always"} />
              <Figure term="PP" value={move.pp} />
            </dl>
            <p className="text-sm text-muted max-sm:col-span-2">
              {move.category !== "Status" && `${move.category}. `}
              {move.effect}
            </p>
          </li>
        ))}
      </ul>
      {shown < results.length && <LoadMore onVisible={() => setShown(shown + PAGE)} />}
    </UntilRestored>
  );
}

function Figure({ term, value }: { term: string; value: string | number }) {
  return (
    <div>
      <dt className="text-xs text-muted">{term}</dt>
      <dd className="font-bold">{value}</dd>
    </div>
  );
}
