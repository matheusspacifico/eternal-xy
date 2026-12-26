"use client";

import Link from "next/link";
import { CheckIcon, BeatenToggle } from "@/components/beaten-toggle";
import { BattleFace } from "@/components/journey/battle-face";
import { describeLevels, useJourney } from "@/components/journey/use-journey";
import { PlaceSign } from "@/components/place-sign";
import { TypeChips } from "@/components/type-chip";
import { chooseVariant } from "@/lib/battles/variant";
import { cn } from "@/lib/cn";
import type { JourneyBattle, JourneyChapter, JourneyPlace } from "@/lib/journey/journey-data";
import type { GuideState } from "@/lib/store/guide-store";

/** The whole story as one road, with a sign for every place and a face for every battle. */
export function Road({ chapters }: { chapters: JourneyChapter[] }) {
  const { state, beaten, next } = useJourney(chapters);
  return (
    <ol className="road pb-6">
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
                  state={state}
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
    <li className="road-stop road-post">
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
  state: GuideState;
  won: boolean;
  isNext: boolean;
}

function Battle({ battle, state, won, isNext }: BattleProps) {
  const { variant } = chooseVariant(battle.variants, state);
  const href =
    battle.variants.length > 1 ? `/battles/${battle.id}/${variant.id}` : `/battles/${battle.id}`;

  return (
    <li id={battle.id} className="road-stop min-h-16 scroll-mt-36">
      <span className="absolute top-0 left-0 rounded-full bg-ground">
        <BattleFace
          art={battle.art}
          ace={variant.party.at(-1)!.sprite}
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
        {battle.role}. {describeLevels(variant.levels)}
        {battle.optional && ". Optional"}
      </p>
      {!won && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          {!battle.lent && (
            <span className="flex items-center gap-2">
              <span className="text-sm">Bring</span>
              <TypeChips types={variant.bring} size="sm" />
            </span>
          )}
          {isNext && (
            <BeatenToggle
              battleId={battle.id}
              name={battle.name}
              implies={battle.implies}
              movesOn
            />
          )}
        </div>
      )}
    </li>
  );
}
