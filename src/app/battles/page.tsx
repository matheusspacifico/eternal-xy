import type { Metadata } from "next";
import Link from "next/link";
import { BeatenToggle } from "@/components/beaten-toggle";
import { BattleFace } from "@/components/journey/battle-face";
import { Sprite } from "@/components/pokemon-image";
import { TypeChips } from "@/components/type-chip";
import { levelRange, opponentsOf } from "@/lib/battles/opponents";
import { battles } from "@/lib/data";
import { impliedWins } from "@/lib/data/story-battles";
import { typesToBring } from "@/lib/game/battle-analysis";
import { CHAPTERS } from "@/lib/game/chapters";
import type { Battle } from "@/lib/game/model";

export const metadata: Metadata = {
  title: "Battles",
  description:
    "Every gym leader, rival, Team Flare and Pokémon League battle in Eternal X, with teams and the types to bring.",
};

const isStory = ({ group }: Battle) => group !== "chateau" && group !== "postgame";

export default function BattlesPage() {
  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Battles</h1>
      <p className="mt-3 max-w-2xl text-lg">
        Every boss in story order, rivals included. Open one for its full team, weaknesses, and what
        to watch for.
      </p>
      {CHAPTERS.map(({ number, title }) => (
        <BattleSection
          key={number}
          id={`chapter-${number}`}
          title={`Chapter ${number}: ${title}`}
          battles={battles.filter((battle) => isStory(battle) && battle.chapter === number)}
        />
      ))}
      <BattleSection
        id="after-the-credits"
        title="After the credits"
        battles={battles.filter(({ group }) => group === "postgame")}
      />
      <BattleSection
        id="chateau"
        title="Battle Chateau"
        intro="Gym Leaders, the Elite Four and the Champion turn up for rematches as your rank climbs. Each has a fixed team."
        battles={battles.filter(({ group }) => group === "chateau")}
      />
    </>
  );
}

interface BattleSectionProps {
  id: string;
  title: string;
  intro?: string;
  battles: Battle[];
}

function BattleSection({ id, title, intro, battles }: BattleSectionProps) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="scroll-mt-32 border-t-4 border-ink pt-3 text-2xl">
        {title}
      </h2>
      {intro && <p className="mt-1 max-w-2xl text-muted">{intro}</p>}
      <ul className="mt-2 divide-y divide-line">
        {battles.map((battle) => (
          <li key={battle.id}>
            <BattleRow battle={battle} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function BattleRow({ battle }: { battle: Battle }) {
  const { party } = battle.variants[0]!;
  const opponents = opponentsOf(party, battle.format);
  const sprites = opponents.map(({ species, mega }) => mega ?? species);
  const bring = typesToBring(opponents);

  return (
    <div className="grid items-center gap-x-5 gap-y-2 py-4 md:grid-cols-[minmax(0,17rem)_minmax(17rem,1fr)_auto]">
      <Link href={`/battles/${battle.id}`} className="group flex items-center gap-3">
        <BattleFace
          art={battle.art ?? null}
          ace={sprites.at(-1)!.sprite}
          className={battle.group === "gym" ? "ring-3 ring-ink" : undefined}
        />
        <span className="min-w-0">
          <span className="block font-display text-xl leading-tight group-hover:underline">
            {battle.name}
          </span>
          <span className="block text-sm text-muted">{battle.place}</span>
          <span className="block text-sm text-muted">
            {levelRange(party)}
            {battle.format !== "Single" && `, ${battle.format} Battle`}
            {battle.optional && ", optional"}
          </span>
        </span>
      </Link>
      <div>
        <ul className="flex flex-wrap">
          {sprites.map(({ name, sprite }, i) => (
            <li key={i}>
              <Sprite id={sprite} alt={name} className="size-11" />
            </li>
          ))}
        </ul>
        {battle.variants.length > 1 ? (
          <p className="text-sm text-muted">
            The team depends on your starter{battle.variants[0]!.rival && " and your rival"}.
          </p>
        ) : battle.lent ? (
          <p className="text-sm text-muted">You fight with a Pokémon you are lent.</p>
        ) : (
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            Bring <TypeChips types={bring} size="sm" />
          </p>
        )}
      </div>
      <BeatenToggle
        battleId={battle.id}
        name={battle.name}
        implies={impliedWins(battle.id)}
        className="md:contents md:[&>p]:col-span-full md:[&>p]:justify-self-end"
      />
    </div>
  );
}
