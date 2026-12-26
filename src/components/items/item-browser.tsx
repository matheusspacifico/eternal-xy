"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { SearchField, Select } from "@/components/ui/fields";
import { CHAPTERS, chapterLabel } from "@/lib/game/chapters";
import type { Item, ItemCategory } from "@/lib/game/model";
import { isPartOf, normalize } from "@/lib/search/search";
import { useGuide } from "@/lib/store/guide-store";
import { findPosition, type StoryBattle } from "@/lib/store/progress";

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
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [when, setWhen] = useState("any");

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

  return (
    <>
      <div className="grid gap-3 rounded-xl bg-panel p-4 sm:grid-cols-[2fr_1fr_1fr]">
        <SearchField label="Name or TM number" value={query} onChange={setQuery} />
        <Select label="Kind" value={category} onChange={setCategory}>
          <option value="all">All</option>
          {CATEGORIES.map(({ id, title }) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </Select>
        <Select label="You can have it" value={when} onChange={setWhen}>
          <option value="any">At any point</option>
          <option value="now">By now (chapter {currentChapter})</option>
          {CHAPTERS.map(({ number, title }) => (
            <option key={number} value={number}>
              By chapter {number}, {title}
            </option>
          ))}
        </Select>
      </div>

      {results.length === 0 && (
        <p role="status" className="mt-6 text-muted">
          No items match. Try removing a filter.
        </p>
      )}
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
                  <ItemRow item={item} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

function ItemRow({ item }: { item: ItemEntry }) {
  return (
    <article
      id={item.id}
      className="grid scroll-mt-32 gap-x-8 gap-y-2 py-4 target:-mx-3 target:rounded-lg target:bg-panel target:px-3 md:grid-cols-[2fr_3fr]"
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
              <span className="ml-1.5 rounded-[0.3em] bg-marker px-1 text-xs font-bold text-[#101b28]">
                New
              </span>
            )}
            . {detail}
            {chapter && <span className="text-sm text-muted"> {chapterLabel(chapter)}.</span>}
          </p>
        ))}
        <Holders holders={item.holders} />
        {item.sources.length === 0 && item.holders.length === 0 && !item.note && (
          <p className="text-muted">No known way to get one. A trainer&apos;s Pokémon holds it.</p>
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
        <Link href={`/pokedex/${id}`} className="link">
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
          <summary className="link inline-block text-sm">
            And {holders.length - HOLDERS_SHOWN} more
          </summary>
          <p>{list(holders.slice(HOLDERS_SHOWN))}.</p>
        </details>
      )}
    </div>
  );
}
