"use client";

import { useEffect, useRef, type ReactNode } from "react";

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
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      <input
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
