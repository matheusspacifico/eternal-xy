import type { Metadata } from "next";
import type { PlannedBattle } from "@/components/team/matchup-board";
import { TeamPlanner } from "@/components/team/team-planner";
import { opponentsOf } from "@/lib/battles/opponents";
import { battles } from "@/lib/data";
import { storyBattles } from "@/lib/data/story-battles";
import { battleForm } from "@/lib/game/battle-analysis";
import { chapterLabel } from "@/lib/game/chapters";

export const metadata: Metadata = {
  title: "My team",
  description: "Plan your team and see how it does against every boss in Eternal X.",
};

export default function TeamPage() {
  const story = new Set(storyBattles.map(({ id }) => id));
  const planned: PlannedBattle[] = battles
    .filter((battle) => story.has(battle.id))
    .map((battle) => ({
      id: battle.id,
      label: `${chapterLabel(battle.chapter)}: ${battle.name}, ${battle.place}`,
      variants: battle.variants.map(({ id, rival, starter, party }) => ({
        id,
        rival,
        starter,
        party: opponentsOf(party, battle.format).map((opponent) => ({
          ...battleForm(opponent),
          name: (opponent.mega ?? opponent.species).name,
          sprite: (opponent.mega ?? opponent.species).sprite,
          moves: opponent.moves.map(({ id, name, type, category, power }) => ({
            id,
            name,
            type,
            category,
            power,
          })),
        })),
      })),
    }));

  return (
    <>
      <h1 className="text-4xl sm:text-5xl">My team</h1>
      <p className="mt-3 mb-6 max-w-2xl text-lg">
        Add the Pokémon you&apos;re using and their moves. The guide remembers them on this device
        and checks them against every boss.
      </p>
      <TeamPlanner battles={planned} story={storyBattles} />
    </>
  );
}
