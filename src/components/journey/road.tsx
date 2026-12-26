"use client";

import Link from "next/link";
import { useEffect } from "react";
import { BeatenToggle, CheckIcon } from "@/components/beaten-toggle";
import { BattleFace } from "@/components/journey/battle-face";
import { dropDoubleTap } from "@/components/journey/double-tap";
import { useJourney, useVariant } from "@/components/journey/use-journey";
import { PlaceSign } from "@/components/place-sign";
import { TypeChips } from "@/components/type-chip";
import { explainChoices } from "@/lib/battles/variant";
import { cn } from "@/lib/cn";
import type { JourneyBattle, JourneyChapter, JourneyPlace } from "@/lib/journey/journey-data";

/** Next.js runs the effect below again each time it brings the page back, long after you arrived. */
let hasArrived = false;

/** The whole story as one road, with a sign for every place and a face for every battle. */
export function Road({ chapters }: { chapters: JourneyChapter[] }) {
  const { ready, beaten, next } = useJourney(chapters);

  // Rows get shorter once your wins are read, so the stop in the address has moved by then.
  // After a reload the browser goes back to where you were instead.
  useEffect(() => {
    if (!ready || hasArrived) return;
    hasArrived = true;
    const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (visit?.type === "navigate") document.querySelector(":target")?.scrollIntoView();
  }, [ready]);

  return (
    <ol onClickCapture={dropDoubleTap} className="road pb-6">
      {chapters.map((chapter) => (
        <li key={chapter.number} className="pt-10 first:pt-0">
          <header className="road-stop flex min-h-15 items-center">
            <span aria-hidden="true" className="milestone absolute top-0 left-[0.125rem]">
              {chapter.number}
            </span>
            <div>
              <h2 className="text-2xl">
                <span className="sr-only">Chapter {chapter.number}: </span>
                {chapter.title}
              </h2>
              <p className="text-sm text-muted">{chapter.span}</p>
            </div>
          </header>
          <ol className="mt-6 space-y-6">
            {chapter.stops.map((stop, i) =>
              stop.type === "place" ? (
                <Place key={i} place={stop} />
              ) : (
                <Battle
                  key={i}
                  battle={stop}
                  won={beaten.has(stop.id)}
                  isNext={next?.battle.id === stop.id}
                />
              ),
            )}
          </ol>
        </li>
      ))}
    </ol>
  );
}

function Place({ place }: { place: JourneyPlace }) {
  const sign = <PlaceSign kind={place.kind} name={place.name} subtitle={place.subtitle} />;
  return (
    <li id={place.id ?? undefined} className="road-stop road-post">
      {place.href ? (
        <Link href={place.href} className="inline-block max-w-full rounded-xl">
          {sign}
        </Link>
      ) : (
        sign
      )}
      <div className="mt-1.5 max-w-xl space-y-1">
        {place.optional && <p className="text-sm text-muted">Optional</p>}
        {place.note && <p>{place.note}</p>}
        {place.gets.length > 0 && (
          <ul className="list-disc space-y-0.5 pl-5 marker:text-muted">
            {place.gets.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
        {place.newSpecies > 0 && (
          <p className="text-sm text-muted">
            {place.newSpecies === 1
              ? "One Pokémon you can't find earlier"
              : `${place.newSpecies} Pokémon you can't find earlier`}
          </p>
        )}
      </div>
    </li>
  );
}

interface BattleProps {
  battle: JourneyBattle;
  won: boolean;
  isNext: boolean;
}

function Battle({ battle, won, isNext }: BattleProps) {
  const { variant, isKnown, href } = useVariant(battle);

  return (
    <li id={battle.id} className="road-stop min-h-16">
      <span className="absolute top-0 left-0 rounded-full bg-ground">
        <BattleFace
          art={battle.art}
          ace={isKnown ? variant.party.at(-1)!.sprite : null}
          className={cn(
            "size-14 ring-4",
            isNext ? "ring-marker" : battle.isGym ? "ring-ink" : "ring-ground",
            won && "opacity-60 grayscale",
          )}
        />
        {won && (
          <span className="absolute -right-1 -bottom-1 rounded-full bg-ink text-ground">
            <CheckIcon checked />
          </span>
        )}
      </span>
      {isNext && (
        <p className="mb-1 w-fit rounded-md bg-marker px-2 py-0.5 text-sm font-bold text-[#101b28]">
          You are here
        </p>
      )}
      <h3 className={cn("text-xl", won && "text-muted")}>
        <Link href={href} className="hover:underline">
          {battle.name}
        </Link>
      </h3>
      <p className="text-sm text-muted">
        {battle.role}. {variant.levels}
        {battle.optional && ". Optional"}
      </p>
      {!won && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          {!isKnown && <p className="text-sm">{explainChoices(variant)}</p>}
          {isKnown && !battle.lent && (
            <span className="flex items-center gap-2">
              <span className="text-sm">Bring</span>
              <TypeChips types={variant.bring} size="sm" />
            </span>
          )}
          {isNext && (
            <BeatenToggle battleId={battle.id} name={battle.name} implies={battle.implies} />
          )}
        </div>
      )}
    </li>
  );
}
