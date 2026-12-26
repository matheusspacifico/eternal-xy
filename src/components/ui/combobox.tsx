"use client";

import { useId, useMemo, useState } from "react";
import { CONTROL } from "@/components/ui/fields";
import { cn } from "@/lib/cn";
import { normalize, score } from "@/lib/search/search";

export interface Option {
  id: string;
  name: string;
}

interface ComboboxProps<T extends Option> {
  label: string;
  placeholder?: string;
  options: T[];
  onPick: (option: T) => void;
  render?: (option: T) => React.ReactNode;
  className?: string;
}

const SHOWN = 8;

/** A text box that filters a long list as you type. Picking an option clears it for the next one. */
export function Combobox<T extends Option>({
  label,
  placeholder,
  options,
  onPick,
  render,
  className,
}: ComboboxProps<T>) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const matches = useMemo(() => {
    const wanted = normalize(query);
    if (!wanted) return options.slice(0, SHOWN);
    return options
      .map((option) => ({ option, points: score(wanted, normalize(option.name)) }))
      .filter(({ points }) => points > 0)
      .sort((a, b) => b.points - a.points || a.option.name.length - b.option.name.length)
      .slice(0, SHOWN)
      .map(({ option }) => option);
  }, [options, query]);

  const pick = (option: T | undefined) => {
    if (!option) return;
    onPick(option);
    setQuery("");
    setActive(0);
    setOpen(false);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (index + step + matches.length) % Math.max(1, matches.length));
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      pick(matches[active]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div
      className={cn("relative", className)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
    >
      <input
        type="text"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder ?? label}
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className={cn(CONTROL, "px-3 placeholder:text-muted")}
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-md bg-panel p-1 shadow-lg ring-1 ring-line"
        >
          {matches.map((option, i) => (
            <li
              key={option.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // Fires before the input's blur, which would close the list first.
              onPointerDown={(event) => {
                event.preventDefault();
                pick(option);
              }}
              onPointerMove={() => setActive(i)}
              className={cn("cursor-pointer rounded px-2 py-1.5", i === active && "bg-sunken")}
            >
              {render ? render(option) : option.name}
            </li>
          ))}
          {matches.length === 0 && <li className="px-2 py-1.5 text-muted">No match</li>}
        </ul>
      )}
    </div>
  );
}
