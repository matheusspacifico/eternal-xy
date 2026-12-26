"use client";

import { TypeIcon, typeStyle } from "@/components/type-chip";
import { cn } from "@/lib/cn";
import { TYPES, type TypeName } from "@/lib/game/type-chart";

interface TypePickerProps {
  legend: string;
  selected: TypeName[];
  /** Picking one more than this drops the oldest pick. */
  limit: number;
  onChange: (types: TypeName[]) => void;
}

/** All 18 types as buttons, big enough to hit with a thumb in the middle of a battle. */
export function TypePicker({ legend, selected, limit, onChange }: TypePickerProps) {
  const pick = (type: TypeName) =>
    onChange(
      selected.includes(type)
        ? selected.filter((other) => other !== type)
        : [...selected, type].slice(-limit),
    );

  return (
    <fieldset>
      <legend className="mb-2">{legend}</legend>
      <div className="grid grid-cols-3 gap-1.5 md:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6">
        {TYPES.map((type) => {
          const active = selected.includes(type);
          return (
            <button
              key={type}
              type="button"
              aria-pressed={active}
              onClick={() => pick(type)}
              style={active ? typeStyle(type) : undefined}
              className={cn(
                "flex min-h-11 items-center gap-1 rounded-md px-1.5 text-sm font-bold sm:gap-1.5 sm:px-2.5",
                active ? "ring-3 ring-ink" : "bg-panel hover:ring-2 hover:ring-link",
              )}
            >
              <span
                style={active ? undefined : typeStyle(type)}
                className="grid size-6 shrink-0 place-items-center rounded-[0.3em]"
              >
                <TypeIcon type={type} />
              </span>
              {type}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
