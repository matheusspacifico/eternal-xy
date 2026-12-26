import type { Metadata } from "next";
import { TeamPlanner } from "@/components/team/team-planner";
import { battleGroups, battleOrder } from "@/lib/team/planned-battles";

export const metadata: Metadata = {
  title: "My team",
  description: "Plan your team and see how it does against every boss in Eternal X.",
};

export default function TeamPage() {
  return (
    <>
      <h1 className="text-4xl sm:text-5xl">My team</h1>
      <p className="mt-3 mb-6 max-w-2xl text-lg">
        Add the Pokémon you&apos;re using and their moves. The guide remembers them on this device
        and checks them against every boss. It doesn&apos;t know egg moves or what move tutors
        teach.
      </p>
      <TeamPlanner groups={battleGroups} order={battleOrder} />
    </>
  );
}
