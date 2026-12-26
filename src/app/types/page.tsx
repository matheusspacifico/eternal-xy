import type { Metadata } from "next";
import { CoverageLab, DefenceLab } from "@/components/types/type-lab";
import { TypeMatrix } from "@/components/types/type-matrix";
import { species } from "@/lib/data";
import { GEN6_RULES } from "@/lib/game/gen6-rules";
import { sureAbility, type RosterEntry } from "@/lib/game/type-tools";

export const metadata: Metadata = {
  title: "Type chart",
  description:
    "The Gen 6 type chart, with calculators for what beats a typing and what a moveset covers.",
};

export default function TypesPage() {
  const roster: RosterEntry[] = species
    .toSorted((a, b) => a.num - b.num)
    .map((entry) => ({
      id: entry.id,
      baseId: entry.baseId,
      name: entry.name,
      sprite: entry.sprite,
      types: entry.types,
      ability: sureAbility(entry),
    }));

  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Type chart</h1>
      <p className="mt-3 max-w-2xl text-lg">
        Legal keeps every Pokémon&apos;s original types, so the standard Gen 6 chart applies
        everywhere.
      </p>

      <section aria-labelledby="defence" className="mt-10">
        <h2 id="defence" className="mb-4 text-2xl">
          What beats it?
        </h2>
        <DefenceLab roster={roster} />
      </section>

      <section aria-labelledby="coverage" className="mt-14">
        <h2 id="coverage" className="mb-4 text-2xl">
          What do my moves cover?
        </h2>
        <CoverageLab roster={roster} />
      </section>

      <section aria-labelledby="chart" className="mt-14">
        <h2 id="chart" className="mb-2 text-2xl">
          Full chart
        </h2>
        <TypeMatrix />
      </section>

      <section aria-labelledby="rules" className="mt-14">
        <h2 id="rules" className="text-2xl">
          Rules that differ in Gen 6
        </h2>
        <dl className="mt-4 grid gap-x-10 gap-y-5 sm:grid-cols-2">
          {GEN6_RULES.map(({ title, detail }) => (
            <div key={title}>
              <dt className="font-bold">{title}</dt>
              <dd>{detail}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
