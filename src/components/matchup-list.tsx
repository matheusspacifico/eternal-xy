import { TypeChip } from "@/components/type-chip";
import { cn } from "@/lib/cn";
import type { Matchup } from "@/lib/game/matchup";
import { describeMultiplier, formatMultiplier, heatStyle } from "@/lib/game/multiplier";

export function MultiplierMark({ value, className }: { value: number; className?: string }) {
  return (
    <span
      title={describeMultiplier(value)}
      style={heatStyle(value)}
      className={cn(
        "tnum inline-flex min-w-9 items-center justify-center rounded-[0.3em] px-1.5 text-center font-bold",
        className,
      )}
    >
      {formatMultiplier(value)}
      <span className="sr-only">: {describeMultiplier(value)}</span>
    </span>
  );
}

interface MatchupListProps {
  matchups: Matchup[];
  /** Leaves out resistances and immunities, for places that only need the weak spots. */
  weaknessesOnly?: boolean;
  size?: "sm" | "md";
}

/** A Pokémon's defences: one line per multiplier, hardest hit first. Neutral types are omitted. */
export function MatchupList({ matchups, weaknessesOnly = false, size = "md" }: MatchupListProps) {
  const groups = new Map<number, Matchup[]>();
  for (const matchup of matchups) {
    if (matchup.multiplier === 1 || (weaknessesOnly && matchup.multiplier < 1)) continue;
    groups.set(matchup.multiplier, [...(groups.get(matchup.multiplier) ?? []), matchup]);
  }
  const rows = [...groups].sort(([a], [b]) => b - a);

  if (rows.length === 0) return <p className="text-muted">Takes normal damage from everything.</p>;

  return (
    <ul className="space-y-1.5">
      {rows.map(([value, entries]) => (
        <li key={value} className="flex items-start gap-2">
          <MultiplierMark value={value} className={size === "sm" ? "text-sm" : undefined} />
          <span className="flex flex-wrap items-center gap-1">
            {entries.map(({ type, because }) => (
              <span key={type} className="inline-flex items-center gap-1">
                <TypeChip type={type} size={size} />
                {because && <span className="text-xs text-muted">({because})</span>}
              </span>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}
