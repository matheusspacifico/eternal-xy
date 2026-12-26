"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Sprite } from "@/components/pokemon-image";
import { TypeChips } from "@/components/type-chip";
import { dropAnchor, goToAnchor } from "@/lib/anchor";
import { cn } from "@/lib/cn";
import { search, type SearchEntry } from "@/lib/search/search";

let indexPromise: Promise<SearchEntry[]> | null = null;

function loadIndex() {
  indexPromise ??= fetch("/search.json")
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json() as Promise<SearchEntry[]>;
    })
    .catch((error: unknown) => {
      indexPromise = null; // Let the next attempt retry.
      throw error;
    });
  return indexPromise;
}

const SUGGESTIONS = ["Garchomp", "Route 8", "Korrina", "Life Orb", "Sucker Punch"];

export function SiteSearch() {
  const router = useRouter();
  const listId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const deferredQuery = useDeferredValue(query);
  const results = useMemo(
    () => (entries ? search(entries, deferredQuery) : []),
    [entries, deferredQuery],
  );
  const nothingFound = !failed && entries !== null && deferredQuery.trim() && results.length === 0;

  const prepare = useCallback(() => {
    setFailed(false);
    loadIndex().then(setEntries, () => setFailed(true));
  }, []);

  const open = useCallback(() => {
    prepare();
    dialog.current?.showModal();
    input.current?.select();
  }, [prepare]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement).closest?.("input, textarea, select");
      const shortcut =
        (event.key === "k" && (event.ctrlKey || event.metaKey)) || (event.key === "/" && !typing);
      if (!shortcut) return;
      event.preventDefault();
      open();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Back would otherwise change the page behind the open search, where you can't see it.
  useEffect(() => {
    const close = () => dialog.current?.close();
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);

  const go = (entry: SearchEntry | undefined) => {
    if (!entry) return;
    dialog.current?.close();
    const [path, anchor] = entry.href.split("#");
    if (path === window.location.pathname) return goToAnchor(anchor);
    dropAnchor();
    router.push(entry.href);
  };

  // On a slow connection Enter can come before the list does. It then counts once the list is here.
  const isEnterWaiting = useRef(false);
  const answerEnter = useEffectEvent((list: SearchEntry[]) => {
    if (isEnterWaiting.current && dialog.current?.open) go(search(list, query)[0]);
    isEnterWaiting.current = false;
  });
  useEffect(() => {
    if (entries) answerEnter(entries);
  }, [entries]);

  const type = (value: string) => {
    isEnterWaiting.current = false;
    setQuery(value);
    setActive(0);
  };

  const onInputKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = (active + step + results.length) % results.length;
      setActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!entries) isEnterWaiting.current = true;
      // The list can still be behind what you typed a moment ago.
      else go(query === deferredQuery ? results[active] : search(entries, query)[0]);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        onPointerEnter={prepare}
        className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-md bg-panel px-3 text-left text-muted ring-1 ring-line hover:ring-link sm:max-w-md"
      >
        <SearchIcon />
        <span className="truncate">Search anything</span>
        <kbd className="ml-auto hidden rounded border border-line px-1.5 font-sans text-xs sm:block">
          /
        </kbd>
      </button>

      <dialog
        ref={dialog}
        aria-label="Search the guide"
        onClick={(event) => event.target === dialog.current && dialog.current?.close()}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-ink backdrop:bg-black/50 sm:mx-auto sm:mt-[10vh] sm:h-auto sm:max-w-xl"
      >
        <div className="flex h-full flex-col bg-panel sm:h-auto sm:max-h-[70vh] sm:rounded-xl">
          <div className="flex items-center gap-2 border-b border-line px-4">
            <SearchIcon />
            <input
              ref={input}
              type="text"
              role="combobox"
              aria-expanded={results.length > 0}
              aria-controls={listId}
              aria-activedescendant={results.length > 0 ? `${listId}-${active}` : undefined}
              aria-label="Pokémon, place, trainer, move or item"
              placeholder="Pokémon, place, trainer, move or item"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => type(event.target.value)}
              onKeyDown={onInputKeyDown}
              className="h-14 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
            />
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="rounded-md px-2 py-1 font-bold text-link hover:bg-sunken"
            >
              Close
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {failed && (
              <p className="p-3">
                The search list didn&apos;t load. Check your connection, then{" "}
                <button type="button" onClick={prepare} className="link font-bold">
                  try again
                </button>
                .
              </p>
            )}
            {!failed && !query.trim() && (
              <div className="p-3">
                <p className="text-muted">Try one of these:</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <li key={suggestion}>
                      <button
                        type="button"
                        onClick={() => {
                          type(suggestion);
                          input.current?.focus();
                        }}
                        className="rounded-md bg-sunken px-3 py-1 hover:ring-2 hover:ring-link"
                      >
                        {suggestion}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p role="status" className={nothingFound ? "p-3" : "sr-only"}>
              {nothingFound &&
                `Nothing in the guide matches “${deferredQuery}”. You can search for Pokémon, places, trainers, moves and items.`}
              {results.length > 0 &&
                `${results.length} ${results.length === 1 ? "result" : "results"}`}
            </p>
            <ul id={listId} role="listbox" aria-label="Results">
              {results.map((entry, index) => (
                <li
                  key={entry.href}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === active}
                  onClick={() => go(entry)}
                  onPointerMove={() => setActive(index)}
                  className={cn(
                    "flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-3 py-1",
                    index === active && "bg-sunken",
                  )}
                >
                  <span className="grid size-10 shrink-0 place-items-center">
                    {entry.sprite && <Sprite id={entry.sprite} className="size-10" />}
                  </span>
                  <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-3">
                    <span className="block min-w-0 flex-1">
                      <span className="block font-bold">{entry.name}</span>
                      {entry.detail && (
                        <span className="block text-xs text-muted">{entry.detail}</span>
                      )}
                    </span>
                    {entry.types && <TypeChips types={entry.types} size="sm" />}
                  </span>
                  <span className="w-16 shrink-0 text-right text-xs text-muted">{entry.kind}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </dialog>
    </>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5 shrink-0 fill-none stroke-current stroke-[2.5]"
    >
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path strokeLinecap="round" d="m15.500 15.500 5 5" />
    </svg>
  );
}
