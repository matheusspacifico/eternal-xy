"use client";

import { useCallback, useSyncExternalStore } from "react";

const PREFIX = "eternal-x-";

const values = new Map<string, unknown>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Reads what the tab last held. An older version of the guide may have left something else there. */
export function loadTabState<T>(key: string, initial: T): T {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(PREFIX + key) ?? "null");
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
    if (saved === JSON.stringify(initial)) sessionStorage.removeItem(PREFIX + key);
    else sessionStorage.setItem(PREFIX + key, saved);
  } catch {
    // See loadTabState.
  }
}

/** Works like useState, but the value lasts as long as the tab: through other pages and reloads. */
export function useTabState<T>(key: string, initial: T): [T, (value: T) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      if (!values.has(key)) values.set(key, loadTabState(key, initial));
      return values.get(key) as T;
    },
    () => initial,
  );
  const setValue = useCallback(
    (next: T) => {
      values.set(key, next);
      saveTabState(key, next, initial);
      for (const notify of listeners) notify();
    },
    [key, initial],
  );
  return [value, setValue];
}

/** Runs before first paint and hides the element around it when the tab holds state for a page. */
export const hideScript = (page: string) =>
  `try{if(Object.keys(sessionStorage).some(function(k){return k.startsWith("${PREFIX}${page}-")}))document.currentScript.parentNode.style.visibility="hidden"}catch(e){}`;
