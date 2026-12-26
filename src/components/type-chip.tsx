import { cn } from "@/lib/cn";
import { TEXT_COLORS, TYPE_COLORS } from "@/lib/game/type-colors";
import type { TypeName } from "@/lib/game/type-chart";

export function TypeIcon({ type, className }: { type: TypeName; className?: string }) {
  return (
    <svg aria-hidden="true" className={cn("size-[1em] shrink-0 fill-current", className)}>
      <use href={`/types.svg#${type.toLowerCase()}`} />
    </svg>
  );
}

export function typeStyle(type: TypeName) {
  const { background, text } = TYPE_COLORS[type];
  return { backgroundColor: background, color: TEXT_COLORS[text] };
}

interface TypeChipProps {
  type: TypeName;
  size?: "sm" | "md";
  className?: string;
}

export function TypeChip({ type, size = "md", className }: TypeChipProps) {
  return (
    <span
      style={typeStyle(type)}
      className={cn(
        "inline-flex items-center gap-1 rounded-[0.3em] font-bold whitespace-nowrap",
        size === "sm" ? "px-1.5 py-px text-xs" : "px-2 py-0.5 text-sm",
        className,
      )}
    >
      <TypeIcon type={type} className="size-[1.15em]" />
      {type}
    </span>
  );
}

export function TypeChips({ types, size }: { types: readonly TypeName[]; size?: "sm" | "md" }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {types.map((type) => (
        <TypeChip key={type} type={type} size={size} />
      ))}
    </span>
  );
}
