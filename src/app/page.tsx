import { NextUp } from "@/components/journey/next-up";
import { Road } from "@/components/journey/road";
import { buildJourney } from "@/lib/journey/journey-data";

export default function JourneyPage() {
  const chapters = buildJourney();
  return (
    <>
      <h1 className="text-4xl sm:text-6xl">The road through Kalos</h1>
      <p className="mt-3 max-w-2xl text-lg">
        Every stop in Pokémon Eternal X, Legal version, in the order you reach it: what to catch,
        what to pick up, and who is waiting to fight you.
      </p>
      <div className="mt-8 grid grid-cols-1 items-start gap-10 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* As tall as the road and first in line, so the browser would hold on to this column, not to
            the stop you are reading, whenever rows above it change size. */}
        <div className="[overflow-anchor:none] lg:order-2 lg:self-stretch">
          <NextUp chapters={chapters} />
        </div>
        <Road chapters={chapters} />
      </div>
    </>
  );
}
