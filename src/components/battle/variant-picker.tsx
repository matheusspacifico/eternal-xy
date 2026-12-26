"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { cn } from "@/lib/cn";
import type { BattleVariant, Rival, Starter } from "@/lib/game/model";
import { updateGuide, useGuide } from "@/lib/store/guide-store";

const RIVALS: { id: Rival; label: string }[] = [
  { id: "calem", label: "Calem" },
  { id: "serena", label: "Serena" },
];
const STARTERS: { id: Starter; label: string }[] = [
  { id: "chespin", label: "Chespin" },
  { id: "fennekin", label: "Fennekin" },
  { id: "froakie", label: "Froakie" },
];

export function variantPath(battleId: string, rival: Rival | null, starter: Starter | null) {
  return `/battles/${battleId}/${[rival, starter].filter(Boolean).join("-")}`;
}

interface VariantPickerProps {
  battleId: string;
  current: Pick<BattleVariant, "rival" | "starter">;
  /** Set on the address without a team in it, which forwards to the one you chose before. */
  forward?: boolean;
}

/** Your rival's team depends on two choices from the start of the game. Asks once, remembers after. */
export function VariantPicker({ battleId, current, forward = false }: VariantPickerProps) {
  const router = useRouter();
  const { state, ready } = useGuide();
  const { rival: savedRival, starter: savedStarter } = state;

  useEffect(() => {
    if (!forward || !ready) return;
    const rival = current.rival && (savedRival ?? current.rival);
    const starter = current.starter && (savedStarter ?? current.starter);
    if (rival !== current.rival || starter !== current.starter) {
      router.replace(variantPath(battleId, rival, starter));
    }
  }, [forward, ready, savedRival, savedStarter, current.rival, current.starter, battleId, router]);

  return (
    <section
      aria-label="Your choices"
      className="mb-8 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-xl bg-panel p-4"
    >
      {current.rival && (
        <Choice
          label="Your rival is"
          options={RIVALS}
          selected={current.rival}
          pathFor={(rival) => variantPath(battleId, rival, current.starter)}
          onPick={(rival) => updateGuide((guide) => ({ ...guide, rival }))}
        />
      )}
      {current.starter && (
        <Choice
          label="You started with"
          options={STARTERS}
          selected={current.starter}
          pathFor={(starter) => variantPath(battleId, current.rival, starter)}
          onPick={(starter) => updateGuide((guide) => ({ ...guide, starter }))}
        />
      )}
    </section>
  );
}

interface ChoiceProps<T extends string> {
  label: string;
  options: { id: T; label: string }[];
  selected: T;
  pathFor: (id: T) => string;
  onPick: (id: T) => void;
}

function Choice<T extends string>({ label, options, selected, pathFor, onPick }: ChoiceProps<T>) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span>{label}</span>
      <ul className="flex gap-1">
        {options.map((option) => (
          <li key={option.id}>
            <Link
              href={pathFor(option.id)}
              prefetch
              scroll={false}
              onClick={() => onPick(option.id)}
              aria-current={option.id === selected ? "true" : undefined}
              className={cn(
                "block rounded-md px-3 py-1.5 font-bold",
                option.id === selected
                  ? "bg-ink text-ground"
                  : "bg-sunken hover:ring-2 hover:ring-link",
              )}
            >
              {option.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
