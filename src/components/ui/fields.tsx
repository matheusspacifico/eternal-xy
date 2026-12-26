"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useGuide } from "@/lib/store/guide-store";

/** The look of every box you type in or choose from. */
export const CONTROL = "h-11 w-full rounded-md bg-ground ring-1 ring-field";

interface SelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

export function Select({ label, value, onChange, children }: SelectProps) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${CONTROL} px-2`}
      >
        {children}
      </select>
    </label>
  );
}

interface SearchFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchField({ label, value, onChange }: SearchFieldProps) {
  const box = useRef<HTMLInputElement>(null);
  const early = useEffectEvent(() => {
    const typed = box.current!.value;
    if (typed !== value) onChange(typed);
  });
  // What you type before the page is ready is in the box, but nobody has heard about it.
  useLayoutEffect(() => early(), []);
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      <input
        ref={box}
        type="search"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${CONTROL} px-3`}
      />
    </label>
  );
}

interface ResultCountProps {
  children: ReactNode;
  /** Set while a filter is on. */
  onClear?: () => void;
}

/** Says how many results a list has, next to a way out of the filters. */
export function ResultCount({ children, onClear }: ResultCountProps) {
  const count = useRef<HTMLParagraphElement>(null);
  const clear = () => {
    onClear?.();
    // The button goes away with the filters and would take the focus with it.
    count.current?.focus();
  };
  return (
    <div className="mt-6 mb-2 flex flex-wrap items-center gap-x-4">
      <p ref={count} role="status" tabIndex={-1} className="text-muted">
        {children}
      </p>
      {onClear && (
        <button type="button" onClick={clear} className="link py-1 font-bold">
          Clear filters
        </button>
      )}
    </div>
  );
}

/** Loads the next part of a long list just before it scrolls into view. */
export function LoadMore({ onVisible }: { onVisible: () => void }) {
  const marker = useRef<HTMLButtonElement>(null);
  const load = useRef(onVisible);
  useEffect(() => {
    load.current = onVisible;
  });
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && load.current(),
      { rootMargin: "800px" },
    );
    observer.observe(marker.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <button ref={marker} type="button" onClick={onVisible} className="link my-6 font-bold">
      Show more
    </button>
  );
}

const TAB_PREFIX = "eternal-x-";
const tabValues = new Map<string, unknown>();
const tabListeners = new Set<() => void>();

function subscribeToTab(listener: () => void) {
  tabListeners.add(listener);
  return () => {
    tabListeners.delete(listener);
  };
}

/** Reads what the tab last held. An older version of the guide may have left something else there. */
export function loadTabState<T>(key: string, initial: T): T {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(TAB_PREFIX + key) ?? "null");
    const isUsable =
      typeof saved === typeof initial && Array.isArray(saved) === Array.isArray(initial);
    return isUsable ? (saved as T) : initial;
  } catch {
    // Storage is blocked: the value lasts until the page is reloaded.
    return initial;
  }
}

function saveTabState<T>(key: string, value: T, initial: T) {
  const saved = JSON.stringify(value);
  try {
    if (saved === JSON.stringify(initial)) sessionStorage.removeItem(TAB_PREFIX + key);
    else sessionStorage.setItem(TAB_PREFIX + key, saved);
  } catch {
    // See loadTabState.
  }
}

/** Works like useState, but the value lasts as long as the tab: through other pages and reloads. */
export function useTabState<T>(key: string, initial: T): [T, (value: T) => void] {
  const value = useSyncExternalStore(
    subscribeToTab,
    () => {
      if (!tabValues.has(key)) tabValues.set(key, loadTabState(key, initial));
      return tabValues.get(key) as T;
    },
    () => initial,
  );
  const setValue = useCallback(
    (next: T) => {
      tabValues.set(key, next);
      saveTabState(key, next, initial);
      for (const notify of tabListeners) notify();
    },
    [key, initial],
  );
  return [value, setValue];
}

/**
 * Runs before first paint and hides the element around it when the tab holds state for a page. It
 * shows it again by itself after a while, in case the rest of the scripts never arrive.
 */
const hideScript = (page: string) =>
  `try{if(Object.keys(sessionStorage).some(function(k){return k.startsWith("${TAB_PREFIX}${page}-")})){var s=document.currentScript.parentNode.style;s.visibility="hidden";s.minHeight="99999px";setTimeout(function(){s.visibility="visible";s.minHeight=""},5000)}}catch(e){}`;

/**
 * Goes around a list with filters. The server builds the list without them, so on a reload this
 * hides it until they are back.
 */
export function UntilRestored({ page, children }: { page: string; children: ReactNode }) {
  const { ready } = useGuide();
  return (
    <div
      suppressHydrationWarning
      style={ready ? { visibility: "visible", minHeight: 0 } : undefined}
    >
      <script
        // Only the copy in the server's HTML has to run. React warns about any other.
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: hideScript(page) }}
      />
      {children}
    </div>
  );
}
