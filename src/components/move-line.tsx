import Link from "next/link";
import { TypeChip } from "@/components/type-chip";
import type { Move } from "@/lib/game/model";
import type { TypeName } from "@/lib/game/type-chart";

interface MoveLineProps {
  move: Move;
  /** The type it has in this Pokémon's hands, when an ability changes it. */
  type?: TypeName;
}

export function describePower(move: Move): string {
  if (move.category === "Status") return "Status";
  return `${move.category} ${move.power ?? "varies"}`;
}

/** A move in one row: type, name, and how hard it hits. */
export function MoveLine({ move, type = move.type }: MoveLineProps) {
  return (
    <div className="flex items-center gap-2 py-1.5">
      <span className="w-24 shrink-0">
        <TypeChip type={type} size="sm" />
      </span>
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-2">
        <Link href={`/moves/${move.id}`} className="font-bold hover:underline">
          {move.name}
        </Link>
        <span className="tnum text-sm text-muted">{describePower(move)}</span>
      </span>
    </div>
  );
}
