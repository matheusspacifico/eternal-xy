import { BallIcon } from "@/components/caught-toggle";
import { Sprite } from "@/components/pokemon-image";
import { TrainerFace } from "@/components/trainer-portrait";
import { cn } from "@/lib/cn";

interface BattleFaceProps {
  art: string | null;
  /** Shown when there is no portrait: the trainer's last Pokémon, or null while it isn't known. */
  ace: number | null;
  className?: string;
}

export function BattleFace({ art, ace, className }: BattleFaceProps) {
  if (art) return <TrainerFace art={art} className={className} />;
  return (
    <span
      className={cn("grid size-14 shrink-0 place-items-center rounded-full bg-sunken", className)}
    >
      {ace ? (
        <Sprite id={ace} className="size-4/5" />
      ) : (
        <BallIcon filled={false} className="size-1/2" />
      )}
    </span>
  );
}
