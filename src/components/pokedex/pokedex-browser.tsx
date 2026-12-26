"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { CaughtToggle } from "@/components/caught-toggle";
import { Sprite } from "@/components/pokemon-image";
import { TypeChips, TypeIcon, typeStyle } from "@/components/type-chip";
import { LoadMore, ResultCount, SearchField, Select } from "@/components/ui/fields";
import { UntilRestored } from "@/components/ui/until-restored";
import { cn } from "@/lib/cn";
import { CHAPTERS } from "@/lib/game/chapters";
import type { Stats } from "@/lib/game/model";
import { TYPES, type TypeName } from "@/lib/game/type-chart";
import { isPartOf, normalize } from "@/lib/search/search";
import { useGuide } from "@/lib/store/guide-store";
import { findPosition, type StoryBattle } from "@/lib/store/progress";
import { useTabState } from "@/lib/store/tab-state";

export interface PokedexEntry {
  id: string;
  num: number;
  name: string;
  sprite: number;
  types: TypeName[];
  stats: Stats;
  /** First chapter you can have one; null when only the post-game has it. */
  chapter: number | null;
}

const SORTS = [
  { id: "num", label: "Number" },
  { id: "name", label: "Name" },
  { id: "total", label: "Total stats" },
  { id: "0", label: "HP" },
  { id: "1", label: "Attack" },
  { id: "2", label: "Defense" },
  { id: "3", label: "Sp. Atk" },
  { id: "4", label: "Sp. Def" },
  { id: "5", label: "Speed" },
] as const;
type SortId = (typeof SORTS)[number]["id"];

const STAT_LABELS = ["HP", "Atk", "Def", "SpA", "SpD", "Spe"];
const PAGE = 60;

const total = (stats: Stats) => stats.reduce((sum, value) => sum + value, 0);

function compare(sort: SortId) {
  return (a: PokedexEntry, b: PokedexEntry) => {
    if (sort === "num") return a.num - b.num;
    if (sort === "name") return a.name.localeCompare(b.name, "en");
    if (sort === "total") return total(b.stats) - total(a.stats) || a.num - b.num;
    return b.stats[Number(sort)]! - a.stats[Number(sort)]! || a.num - b.num;
  };
}

interface PokedexBrowserProps {
  entries: PokedexEntry[];
  battles: StoryBattle[];
}

export function PokedexBrowser({ entries, battles }: PokedexBrowserProps) {
  const { state } = useGuide();
  const [query, setQuery] = useTabState("pokedex-query", "");
  const [types, setTypes] = useTabState<TypeName[]>("pokedex-types", []);
  const [when, setWhen] = useTabState("pokedex-when", "any");
  const [owned, setOwned] = useTabState("pokedex-owned", "all");
  const [sort, setSort] = useTabState<SortId>("pokedex-sort", "num");
  const [shown, setShown] = useState(PAGE);

  const { chapter: currentChapter } = findPosition(battles, state.beaten);
  const latest = when === "any" ? Infinity : when === "now" ? currentChapter : Number(when);
  const search = useDeferredValue(normalize(query));

  const results = useMemo(() => {
    const caught = new Set(state.caught);
    return entries
      .filter(
        (entry) =>
          (!search || isPartOf(search, normalize(`${entry.num} ${entry.name}`))) &&
          types.every((type) => entry.types.includes(type)) &&
          (latest === Infinity || (entry.chapter !== null && entry.chapter <= latest)) &&
          (owned === "all" || caught.has(entry.id) === (owned === "caught")),
      )
      .sort(compare(sort));
  }, [entries, search, types, latest, owned, sort, state.caught]);

  const refine =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setShown(PAGE);
    };

  const filtered = query !== "" || types.length > 0 || when !== "any" || owned !== "all";
  const clear = () => {
    setQuery("");
    setTypes([]);
    setWhen("any");
    setOwned("all");
    setShown(PAGE);
  };

  return (
    <UntilRestored page="pokedex">
      <div className="space-y-4 rounded-xl bg-panel p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <SearchField label="Name or number" value={query} onChange={refine(setQuery)} />
          <Select label="You can have it" value={when} onChange={refine(setWhen)}>
            <option value="any">At any point</option>
            <option value="now">By now (chapter {currentChapter})</option>
            {CHAPTERS.map(({ number, title }) => (
              <option key={number} value={number}>
                By chapter {number}, {title}
              </option>
            ))}
          </Select>
          <Select label="Caught" value={owned} onChange={refine(setOwned)}>
            <option value="all">All</option>
            <option value="caught">Caught</option>
            <option value="missing">Not caught</option>
          </Select>
          <Select
            label="Sort by"
            value={sort}
            onChange={refine((value) => setSort(value as SortId))}
          >
            {SORTS.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <fieldset>
          <legend className="mb-1 text-sm text-muted">Type</legend>
          <div className="flex flex-wrap gap-1">
            {TYPES.map((type) => {
              const active = types.includes(type);
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={active}
                  title={type}
                  onClick={() =>
                    refine(setTypes)(
                      active ? types.filter((other) => other !== type) : [...types, type].slice(-2),
                    )
                  }
                  style={typeStyle(type)}
                  className={cn(
                    "grid size-10 place-items-center rounded-md",
                    active ? "ring-3 ring-ink" : types.length > 0 && "opacity-45",
                  )}
                >
                  <TypeIcon type={type} className="size-6" />
                  <span className="sr-only">{type}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      <ResultCount onClear={filtered ? clear : undefined}>
        {results.length === 0
          ? "No Pokémon match. Try removing a filter."
          : `${results.length} Pokémon`}
        {state.caught.length > 0 && `, ${state.caught.length} of ${entries.length} caught`}
      </ResultCount>

      <ul className="divide-y divide-line">
        {results.slice(0, shown).map((entry) => (
          <li key={entry.id}>
            <Row entry={entry} />
          </li>
        ))}
      </ul>
      {shown < results.length && <LoadMore onVisible={() => setShown((count) => count + PAGE)} />}
    </UntilRestored>
  );
}

function Row({ entry }: { entry: PokedexEntry }) {
  return (
    <div className="flex items-center gap-2 py-1.5 sm:gap-4">
      <CaughtToggle speciesId={entry.id} name={entry.name} />
      <Link href={`/pokedex/${entry.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
        <Sprite id={entry.sprite} className="size-14" />
        <span className="min-w-0">
          <span className="tnum mr-2 text-sm text-muted">{String(entry.num).padStart(3, "0")}</span>
          <span className="font-bold group-hover:underline">{entry.name}</span>
          <span className="mt-0.5 block">
            <TypeChips types={entry.types} size="sm" />
          </span>
        </span>
      </Link>
      <span className="hidden w-28 text-sm text-muted sm:block">
        {entry.chapter ? `From chapter ${entry.chapter}` : "After the credits"}
      </span>
      <dl className="tnum hidden gap-1 text-center text-sm lg:flex">
        {entry.stats.map((value, i) => (
          <div key={STAT_LABELS[i]} className="w-10">
            <dt className="text-xs text-muted">{STAT_LABELS[i]}</dt>
            <dd className="font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <span className="tnum w-12 text-right">
        <span className="block text-xs text-muted">Total</span>
        <b>{total(entry.stats)}</b>
      </span>
    </div>
  );
}
