import { cn } from "@/lib/cn";

/** Where each trainer's face is in their artwork: centre x and y in %, and how far to zoom in. */
const FACES: Record<string, [x: number, y: number, zoom: number]> = {
  aliana: [80, 9, 3.1],
  az: [50, 15, 2.2],
  bryony: [54, 7, 3.2],
  celosia: [23, 11, 3.2],
  clemont: [61, 21, 2.4],
  diantha: [50, 8, 3.2],
  drasna: [52, 14, 2.8],
  grant: [69, 21, 2.7],
  korrina: [36, 32, 2.8],
  lysandre: [50, 9, 2.4],
  mable: [47, 8, 2.9],
  malva: [52, 8, 2.6],
  olympia: [55, 9, 3.2],
  ramos: [56, 15, 2.1],
  siebold: [55, 9, 2.4],
  valerie: [49, 9, 5.6],
  viola: [47, 11, 2],
  wikstrom: [43, 10, 2.8],
  wulfric: [40, 16, 3],
  xerosic: [51, 13, 2.6],
};

/** The trainer's face in a circle. Decorative: the name is always written beside it. */
export function TrainerFace({ art, className }: { art: string; className?: string }) {
  const [x, y, zoom] = FACES[art] ?? [50, 15, 2];
  return (
    <span
      className={cn(
        "relative block size-14 shrink-0 overflow-hidden rounded-full bg-sunken",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/images/trainers/${art}.webp`}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute max-w-none"
        style={{
          width: `${zoom * 100}%`,
          left: "50%",
          top: "50%",
          transform: `translate(-${x}%, -${y}%)`,
        }}
      />
    </span>
  );
}

export function TrainerArt({ art, className }: { art: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/images/trainers/${art}.webp`}
      alt=""
      decoding="async"
      className={cn("object-contain object-bottom", className)}
    />
  );
}
