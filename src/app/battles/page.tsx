import type { Metadata } from "next";
import { BattleRow } from "@/components/journey/battle-row";
import { VariantRow } from "@/components/journey/variant-row";
import { battles } from "@/lib/data";
import { CHAPTERS } from "@/lib/game/chapters";
import type { Battle } from "@/lib/game/model";
import { describeBattle } from "@/lib/journey/journey-data";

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
        intro="Gym Leaders, the Elite Four and the Champion turn up for rematches as your rank climbs. Gym Leaders have two teams: a first one, and a stronger second one once you are Champion."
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
        {battles.map(describeBattle).map((battle) => (
          <li key={battle.id}>
            {battle.variants.length > 1 ? (
              <VariantRow battle={battle} />
            ) : (
              <BattleRow
                battle={battle}
                variant={battle.variants[0]!}
                isKnown
                href={`/battles/${battle.id}`}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
