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
    if (!wanted) return options;
    return options
      .map((option) => ({ option, points: score(wanted, normalize(option.name)) }))
      .filter(({ points }) => points > 0)
      .sort((a, b) => b.points - a.points || a.option.name.length - b.option.name.length)
      .map(({ option }) => option);
  }, [options, query]);
  const shown = matches.slice(0, SHOWN);

  const more = matches.length - shown.length;
  const note =
    matches.length === 0
      ? "No match"
      : more > 0 && `${query ? "Keep typing" : "Type"} to see the other ${more}.`;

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
      if (!open || shown.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = (active + step + shown.length) % shown.length;
      setActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      pick(shown[active]);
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
        aria-expanded={open && shown.length > 0}
        aria-controls={listId}
        aria-activedescendant={open && shown[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder ?? label}
        value={query}
        onFocus={() => setOpen(true)}
        // Focus stays in the box after a pick, so the next tap has to open the list again.
        onClick={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className={cn(CONTROL, "px-3 placeholder:text-muted")}
      />
      {open && (
        <div
          // Keeps focus in the box: losing it would close the list before the click arrives.
          onMouseDown={(event) => event.preventDefault()}
          className="absolute inset-x-0 top-full z-20 mt-1 flex max-h-80 flex-col rounded-md bg-panel p-1 shadow-lg ring-1 ring-line"
        >
          {shown.length > 0 && (
            <ul
              id={listId}
              role="listbox"
              aria-label={label}
              tabIndex={-1}
              className="min-h-0 overflow-y-auto"
            >
              {shown.map((option, i) => (
                <li
                  key={option.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onClick={() => pick(option)}
                  onPointerMove={() => setActive(i)}
                  className={cn("cursor-pointer rounded px-2 py-1.5", i === active && "bg-sunken")}
                >
                  {render ? render(option) : option.name}
                </li>
              ))}
            </ul>
          )}
          <p role="status" className="text-sm text-muted">
            {note && <span className="block px-2 py-1.5">{note}</span>}
          </p>
        </div>
      )}
    </div>
  );
}
