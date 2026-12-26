"use client";

import Link from "next/link";
import { useRef } from "react";
import { ChoiceFields } from "@/components/battle/variant-picker";
import { BeatenToggle } from "@/components/beaten-toggle";
import { BattleFace } from "@/components/journey/battle-face";
import { dropDoubleTap, noteMove } from "@/components/journey/double-tap";
import { useJourney, useVariant } from "@/components/journey/use-journey";
import { JumpLink } from "@/components/jump-link";
import { Sprite } from "@/components/pokemon-image";
import { CopySaveLink } from "@/components/save-transfer";
import { TypeChips, typeStyle, TypeIcon } from "@/components/type-chip";
import { Select } from "@/components/ui/fields";
import { chooseVariant, explainChoices, type Choices } from "@/lib/battles/variant";
import type { JourneyChapter, JourneyVariant } from "@/lib/journey/journey-data";
import { updateGuide } from "@/lib/store/guide-store";
import { winUpTo } from "@/lib/store/progress";

/** Where you are, what comes next, and what to bring. */
export function NextUp({ chapters }: { chapters: JourneyChapter[] }) {
  const { state, ready, battles, beaten, next } = useJourney(chapters);
  const lastWon = battles.findLast(({ battle }) => beaten.has(battle.id))?.battle.id ?? "";
  const gyms = battles.filter(({ battle }) => battle.isGym);

  const jumpTo = (id: string) => {
    const journey = battles.map(({ battle }) => battle);
    updateGuide((guide) => ({ ...guide, beaten: winUpTo(guide.beaten, journey, id) }));
  };

  return (
    <aside
      aria-label="Your progress"
      onClickCapture={dropDoubleTap}
      // It only stays in view on screens tall enough to show all of it.
      className="rounded-xl bg-panel p-5 lg:top-28 lg:[@media(min-height:48rem)]:sticky"
      // The server can't know your progress, so the panel fades in once it is read.
      style={{ opacity: ready ? 1 : 0, transition: "opacity 120ms" }}
    >
      {next ? (
        <NextBattle next={next} state={state} />
      ) : (
        <>
          <h2 className="text-2xl">You made it</h2>
          <p className="mt-2">
            Every story battle is behind you. The{" "}
            <Link href="/battles#after-the-credits" className="link">
              post-game battles
            </Link>{" "}
            are still waiting.
          </p>
        </>
      )}

      <h3 className="mt-6 font-sans text-sm font-normal text-muted">Badges</h3>
      <ul className="mt-1.5 flex gap-1.5">
        {gyms.map(({ battle }) => {
          const won = beaten.has(battle.id);
          return (
            <li
              key={battle.id}
              title={battle.badge!}
              style={won ? typeStyle(battle.specialty!) : undefined}
              className="grid aspect-square w-8 place-items-center rounded-full bg-sunken text-muted"
            >
              <TypeIcon type={battle.specialty!} className={won ? "size-5" : "size-5 opacity-35"} />
              <span className="sr-only">
                {battle.badge}, {won ? "won" : "not won yet"}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-6">
        <Select label="Last battle you won" value={lastWon} onChange={jumpTo}>
          <option value="">None yet</option>
          {chapters.map((chapter) => (
            <optgroup key={chapter.number} label={`Chapter ${chapter.number}, ${chapter.title}`}>
              {chapter.stops.map(
                (stop) =>
                  stop.type === "battle" && (
                    <option key={stop.id} value={stop.id}>
                      {stop.name}, {stop.place}
                    </option>
                  ),
              )}
            </optgroup>
          ))}
        </Select>
      </div>

      <div className="mt-5">
        <CopySaveLink />
      </div>
    </aside>
  );
}

type Journey = ReturnType<typeof useJourney>;

function NextBattle({
  next,
  state,
}: {
  next: NonNullable<Journey["next"]>;
  state: Journey["state"];
}) {
  const { battle, chapter } = next;
  const { variant, isKnown, href } = useVariant(battle);
  const heading = useRef<HTMLHeadingElement>(null);

  // The last answer swaps the question for the team, and the button you pressed goes with it.
  const onPick = (choices: Choices) => {
    if (chooseVariant(battle.variants, choices).open.length > 0) return;
    heading.current?.focus();
    noteMove();
  };

  return (
    <>
      <p className="text-sm text-muted">Chapter {chapter} of 9. Your next battle:</p>
      <div className="mt-2 flex items-center gap-3">
        <BattleFace
          art={battle.art}
          ace={isKnown ? variant.party.at(-1)!.sprite : null}
          className="size-16"
        />
        <div className="min-w-0">
          <h2 ref={heading} tabIndex={-1} className="text-2xl">
            {battle.name}
          </h2>
          <p className="text-sm">
            {battle.place}
            <br />
            {variant.levels}
          </p>
        </div>
      </div>
      {isKnown ? (
        <Team variant={variant} lent={battle.lent} />
      ) : (
        <div className="mt-3 space-y-2.5">
          <p className="text-sm">{explainChoices(variant)}</p>
          <ChoiceFields team={variant} chosen={state} onPick={onPick} />
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href={href}
          prefetch
          className="inline-flex min-h-10 items-center rounded-md bg-ink px-4 font-bold text-ground hover:opacity-90"
        >
          See the full plan
        </Link>
        <BeatenToggle battleId={battle.id} name={battle.name} implies={battle.implies} />
      </div>
      <JumpLink to={battle.id} className="link mt-4 inline-block py-1 font-bold lg:hidden">
        Go to your place on the road
      </JumpLink>
    </>
  );
}

function Team({ variant, lent }: { variant: JourneyVariant; lent: boolean }) {
  return (
    <>
      <ul className="mt-3 flex gap-0.5">
        {variant.party.map(({ name, sprite }, i) => (
          <li key={i} className="w-12">
            <Sprite id={sprite} alt={name} className="aspect-square w-full" />
          </li>
        ))}
      </ul>
      {lent ? (
        <p className="mt-3">
          You fight with the Pokémon you are lent, so there is nothing to bring.
        </p>
      ) : (
        <>
          <p className="mt-3 mb-1.5 text-sm text-muted">Best types to bring</p>
          <TypeChips types={variant.bring} />
        </>
      )}
    </>
  );
}
