"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId } from "react";
import type { Choices } from "@/lib/battles/variant";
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
      <ChoiceFields
        team={current}
        chosen={current}
        pathFor={({ rival, starter }) => variantPath(battleId, rival, starter)}
      />
    </section>
  );
}

interface ChoiceFieldsProps {
  /** Only what this team depends on is asked. */
  team: Pick<BattleVariant, "rival" | "starter">;
  chosen: Choices;
  /** Turns the options into links to that version of the page. */
  pathFor?: (choices: Choices) => string;
  /** Runs after a choice is saved, with everything chosen by then. */
  onPick?: (choices: Choices) => void;
}

/** Who your rival is and what you started with. Picking an option saves it for the whole guide. */
export function ChoiceFields({ team, chosen, pathFor, onPick }: ChoiceFieldsProps) {
  const pick = (choice: Partial<Choices>) => {
    updateGuide((guide) => ({ ...guide, ...choice }));
    onPick?.({ ...chosen, ...choice });
  };
  return (
    <>
      {team.rival && (
        <Choice
          label="Your rival is"
          options={RIVALS}
          selected={chosen.rival}
          pathFor={pathFor && ((rival) => pathFor({ ...chosen, rival }))}
          onPick={(rival) => pick({ rival })}
        />
      )}
      {team.starter && (
        <Choice
          label="You started with"
          options={STARTERS}
          selected={chosen.starter}
          pathFor={pathFor && ((starter) => pathFor({ ...chosen, starter }))}
          onPick={(starter) => pick({ starter })}
        />
      )}
    </>
  );
}

interface ChoiceProps<T extends string> {
  label: string;
  options: { id: T; label: string }[];
  selected: T | null;
  pathFor?: (id: T) => string;
  onPick: (id: T) => void;
}

function Choice<T extends string>({ label, options, selected, pathFor, onPick }: ChoiceProps<T>) {
  const labelId = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex flex-wrap items-center gap-x-3 gap-y-1.5"
    >
      <span id={labelId}>{label}</span>
      <ul className="flex flex-wrap gap-1">
        {options.map((option) => {
          const isSelected = option.id === selected;
          const className = cn(
            "block rounded-md px-3 py-1.5 font-bold",
            isSelected ? "bg-ink text-ground" : "bg-sunken hover:ring-2 hover:ring-link",
          );
          return (
            <li key={option.id}>
              {pathFor ? (
                <Link
                  href={pathFor(option.id)}
                  prefetch
                  replace
                  scroll={false}
                  onClick={() => onPick(option.id)}
                  aria-current={isSelected ? "true" : undefined}
                  className={className}
                >
                  {option.label}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => onPick(option.id)}
                  aria-pressed={isSelected}
                  className={className}
                >
                  {option.label}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
