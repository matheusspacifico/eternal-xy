"use client";

import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef } from "react";
import { NewBadge } from "@/components/new-badge";
import { ResultCount, SearchField, Select } from "@/components/ui/fields";
import { UntilRestored } from "@/components/ui/until-restored";
import { useAnchor } from "@/lib/anchor";
import { cn } from "@/lib/cn";
import { CHAPTERS, chapterLabel } from "@/lib/game/chapters";
import type { Item, ItemCategory } from "@/lib/game/model";
import { isPartOf, normalize } from "@/lib/search/search";
import { useGuide } from "@/lib/store/guide-store";
import { findPosition, type StoryBattle } from "@/lib/store/progress";
import { useTabState } from "@/lib/store/tab-state";

export interface Holder {
  id: string;
  name: string;
  rate: number;
  /** Where to meet it first. */
  area: string;
  chapter: number;
}

export interface ItemEntry extends Item {
  holders: Holder[];
  /** Some opponent's Pokémon holds one. */
  trainerHasIt: boolean;
}

const CATEGORIES: { id: ItemCategory; title: string }[] = [
  { id: "mega-stone", title: "Mega Stones" },
  { id: "machine", title: "TMs and HMs" },
  { id: "evolution", title: "Evolution items" },
  { id: "held", title: "Held items" },
  { id: "berry", title: "Berries" },
  { id: "gem", title: "Gems" },
  { id: "fossil", title: "Fossils" },
  { id: "key", title: "Key items" },
  { id: "other", title: "Everything else" },
];

const HOLDERS_SHOWN = 5;

function firstChapter({ sources, holders }: ItemEntry): number {
  return Math.min(
    ...sources.map(({ chapter }) => chapter ?? Infinity),
    ...holders.map(({ chapter }) => chapter),
    Infinity,
  );
}

export function ItemBrowser({ items, battles }: { items: ItemEntry[]; battles: StoryBattle[] }) {
  const { state } = useGuide();
  const [query, setQuery] = useTabState("items-query", "");
  const [category, setCategory] = useTabState("items-kind", "all");
  const [when, setWhen] = useTabState("items-when", "any");
  const target = useAnchor();

  const { chapter: currentChapter } = findPosition(battles, state.beaten);
  const latest = when === "any" ? Infinity : when === "now" ? currentChapter : Number(when);
  const search = useDeferredValue(normalize(query));

  const results = useMemo(
    () =>
      items.filter(
        (item) =>
          (!search || isPartOf(search, normalize(item.name))) &&
          (category === "all" || item.category === category) &&
          (latest === Infinity || firstChapter(item) <= latest),
      ),
    [items, search, category, latest],
  );

  const filtered = query !== "" || category !== "all" || when !== "any";
  const clear = useCallback(() => {
    setQuery("");
    setCategory("all");
    setWhen("any");
  }, [setQuery, setCategory, setWhen]);

  const isTarget = ({ id }: ItemEntry) => id === target;
  useUncovered(target, items.some(isTarget) && !results.some(isTarget), clear);

  // Filtering means moving on from the item in the address. Left there, it would undo the filters
  // on a reload.
  const refine = (set: (value: string) => void) => (value: string) => {
    if (target) window.history.replaceState(null, "", window.location.pathname);
    set(value);
  };

  return (
    <UntilRestored page="items">
      <div className="grid gap-3 rounded-xl bg-panel p-4 sm:grid-cols-[2fr_1fr_1fr]">
        <SearchField label="Name or TM number" value={query} onChange={refine(setQuery)} />
        <Select label="Kind" value={category} onChange={refine(setCategory)}>
          <option value="all">All</option>
          {CATEGORIES.map(({ id, title }) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </Select>
        <Select label="You can have it" value={when} onChange={refine(setWhen)}>
          <option value="any">At any point</option>
          <option value="now">By now (chapter {currentChapter})</option>
          {CHAPTERS.map(({ number, title }) => (
            <option key={number} value={number}>
              By chapter {number}, {title}
            </option>
          ))}
        </Select>
      </div>

      <ResultCount onClear={filtered ? clear : undefined}>
        {results.length === 0
          ? "No items match. Try removing a filter."
          : `${results.length} ${results.length === 1 ? "item" : "items"}`}
      </ResultCount>
      <p className="text-muted">
        <NewBadge /> marks a way to get it that the hack added.
      </p>
      {CATEGORIES.map(({ id, title }) => {
        const inCategory = results.filter((item) => item.category === id);
        if (inCategory.length === 0) return null;
        return (
          <section key={id} aria-labelledby={`category-${id}`} className="mt-10">
            <h2 id={`category-${id}`} className="border-t-4 border-ink pt-3 text-2xl">
              {title}
            </h2>
            <ul className="mt-1 divide-y divide-line">
              {inCategory.map((item) => (
                <li key={item.id}>
                  <ItemRow item={item} marked={item.id === target} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </UntilRestored>
  );
}

/** Filters set earlier can hide the item you came for. Clears them, then goes to it. */
function useUncovered(target: string, hidden: boolean, clear: () => void) {
  const uncovering = useRef(false);
  useEffect(() => {
    if (hidden) {
      uncovering.current = true;
      clear();
    } else if (uncovering.current) {
      uncovering.current = false;
      document.getElementById(target)?.scrollIntoView();
    }
  }, [target, hidden, clear]);
}

function ItemRow({ item, marked }: { item: ItemEntry; marked: boolean }) {
  return (
    <article
      id={item.id}
      aria-current={marked ? "true" : undefined}
      className={cn(
        "grid scroll-mt-32 gap-x-8 gap-y-2 py-4 md:grid-cols-[2fr_3fr]",
        marked && "-mx-3 rounded-lg bg-panel px-3",
      )}
    >
      <div className="flex gap-3">
        <span className="grid size-10 shrink-0 place-items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/items/${item.id}.webp`}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-9 object-contain [image-rendering:pixelated]"
          />
        </span>
        <div>
          <h3 className="text-lg">{item.name}</h3>
          <p className="text-sm">{item.effect}</p>
          {item.note && <p className="mt-1 text-sm text-muted">{item.note}</p>}
        </div>
      </div>
      <div className="space-y-1.5">
        {item.sources.map(({ place, detail, chapter, hack }, i) => (
          <p key={i}>
            <b>{place}</b>
            {hack && (
              <>
                {" "}
                <NewBadge />
              </>
            )}
            . {detail}
            {chapter && <span className="text-sm text-muted"> {chapterLabel(chapter)}.</span>}
          </p>
        ))}
        <Holders holders={item.holders} />
        {item.sources.length === 0 && item.holders.length === 0 && !item.note && (
          <p className="text-muted">
            The guide knows no way to get one.
            {item.trainerHasIt && " A trainer's Pokémon holds it."}
          </p>
        )}
      </div>
    </article>
  );
}

function Holders({ holders }: { holders: Holder[] }) {
  if (holders.length === 0) return null;
  const list = (part: Holder[]) =>
    part.map(({ id, name, rate, area, chapter }, i) => (
      <span key={id}>
        {i > 0 && "; "}
        <Link href={`/pokedex/${id}`} className="link py-0.5">
          {name}
        </Link>{" "}
        {rate === 100 ? "always" : `${rate}%`}{" "}
        <span className="text-sm text-muted">
          ({area}, {chapterLabel(chapter).toLowerCase()})
        </span>
      </span>
    ));
  return (
    <div>
      <p>
        <b>Held by wild Pokémon</b>. {list(holders.slice(0, HOLDERS_SHOWN))}.
      </p>
      {holders.length > HOLDERS_SHOWN && (
        <details>
          <summary className="link inline-block py-1 text-sm">
            And {holders.length - HOLDERS_SHOWN} more
          </summary>
          <p>{list(holders.slice(HOLDERS_SHOWN))}.</p>
        </details>
      )}
    </div>
  );
}
