import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type PlaceKind = "route" | "town" | "landmark";

const SIZES = {
  sm: "gap-2 px-3 py-1.5 text-base",
  md: "gap-2.5 px-4 py-2 text-lg",
  lg: "gap-3 px-5 py-3 text-2xl sm:gap-4 sm:px-7 sm:py-4 sm:text-4xl",
} as const;

interface PlaceSignProps {
  kind: PlaceKind;
  name: string;
  subtitle?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}

/** A road sign for a place. The kind of sign tells you what kind of place it is. */
export function PlaceSign({ kind, name, subtitle, size = "md", className }: PlaceSignProps) {
  const routeNumber = kind === "route" ? /^Route (\d+)$/.exec(name)?.[1] : undefined;

  return (
    <span
      className={cn(
        "sign",
        kind === "town" && "sign-town",
        kind === "landmark" && "sign-landmark",
        SIZES[size],
        className,
      )}
    >
      {routeNumber && <RouteShield number={routeNumber} />}
      <SignText name={name} subtitle={subtitle} />
    </span>
  );
}

function SignText({ name, subtitle }: { name: ReactNode; subtitle?: string | null }) {
  if (!subtitle) return <span className="min-w-0">{name}</span>;
  return (
    <span className="min-w-0">
      {name}
      <span className="mt-0.5 block font-sans text-[0.62em] leading-tight font-normal">
        {subtitle}
      </span>
    </span>
  );
}

/** The blue pentagon that stands beside every numbered route in Kalos. */
export function RouteShield({ number, className }: { number: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={cn("size-[1.7em] shrink-0 overflow-visible", className)}
    >
      <path
        d="M24 5 43.5 19.2 36.5 42h-25L4.5 19.2Z"
        fill="var(--sign-route)"
        stroke="#fff"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <text
        x="23.5"
        y="34"
        textAnchor="middle"
        fill="#fff"
        style={{
          fontFamily: "var(--font-faune-numerals)",
          fontSize: number.length > 1 ? 19 : 23,
          letterSpacing: number.length > 1 ? "-0.03em" : undefined,
        }}
      >
        {number}
      </text>
    </svg>
  );
}
