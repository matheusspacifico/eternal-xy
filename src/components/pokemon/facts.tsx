import Link from "next/link";
import type { ReactNode } from "react";
import { evolutionsFrom, familyRoot, getAbility, wildLocations } from "@/lib/data";
import { getItem } from "@/lib/data/items";
import { specialsFor } from "@/lib/data/specials";
import { defend } from "@/lib/game/matchup";
import type { GrowthRate, Species } from "@/lib/game/model";
import { TYPES } from "@/lib/game/type-chart";

const GROWTH: Record<GrowthRate, { name: string; total: string }> = {
  erratic: { name: "Erratic", total: "600,000" },
  fast: { name: "Fast", total: "800,000" },
  "medium-fast": { name: "Medium fast", total: "1,000,000" },
  "medium-slow": { name: "Medium slow", total: "1,059,860" },
  slow: { name: "Slow", total: "1,250,000" },
  fluctuating: { name: "Fluctuating", total: "1,640,000" },
};

const familyFrom = (id: string): string[] => [
  id,
  ...evolutionsFrom(id).flatMap(({ to }) => familyFrom(to)),
];

export function Abilities({ species }: { species: Species }) {
  const inHordes = familyFrom(familyRoot(species.id)).some((id) =>
    wildLocations(id).some(({ table }) => table.method === "Hordes"),
  );
  const isNew = (id: string) => species.vanillaAbilities && !species.vanillaAbilities.includes(id);
  return (
    <dl className="space-y-2">
      {species.abilities.map((id) => (
        <AbilityRow key={id} id={id} species={species}>
          {isNew(id) && (
            <span className="text-muted"> Its hidden ability in the original games.</span>
          )}
        </AbilityRow>
      ))}
      {species.hiddenAbility && (
        <AbilityRow id={species.hiddenAbility} species={species}>
          <span className="text-muted">
            {inHordes
              ? " Hidden: only some Pokémon in hordes have it."
              : " Hidden: only Pokémon in hordes can have it, and this family never appears in one."}
          </span>
        </AbilityRow>
      )}
    </dl>
  );
}

function AbilityRow({
  id,
  species,
  children,
}: {
  id: string;
  species: Species;
  children?: ReactNode;
}) {
  const ability = getAbility(id);
  const changes = TYPES.map((type) => defend(type, { types: species.types, ability: id })).filter(
    (matchup) => matchup.because,
  );
  return (
    <div>
      <dt className="font-bold">{ability.name}</dt>
      <dd>
        {ability.effect}
        {children}
        {changes.length > 0 && (
          <span className="block text-sm text-muted">
            Changes its matchups: {changes.map(({ type }) => type).join(", ")}.
          </span>
        )}
      </dd>
    </div>
  );
}

/** The numbers that matter when catching and raising one. */
export function RaisingFacts({ species }: { species: Species }) {
  const growth = GROWTH[species.growth];
  const needsHappiness = evolutionsFrom(species.id).some(({ method }) =>
    method.includes("happiness"),
  );
  // Only one you catch or are given starts at its own number: a hatched one always has 120.
  const catchable = wildLocations(species.id).length > 0 || specialsFor(species.id).length > 0;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
      <Fact term="Exp. to level 100">
        {growth.total} ({growth.name.toLowerCase()})
        {species.vanillaGrowth && (
          <span className="block text-sm text-muted">
            Was {GROWTH[species.vanillaGrowth].total} in the original games.
          </span>
        )}
      </Fact>
      <Fact term="Catch rate">
        {species.catchRate} of 255
        {species.catchRate <= 45 && <span className="text-muted">, hard to catch</span>}
      </Fact>
      <Fact term="Gender">{describeGender(species.femaleEighths)}</Fact>
      {catchable && (species.friendship > 70 || (species.friendship < 70 && needsHappiness)) && (
        <Fact term="Friendship">
          Starts at {species.friendship} instead of 70, so happiness takes{" "}
          {species.friendship > 70 ? "less" : "more"} time to build.
        </Fact>
      )}
      <Fact term="Held item">
        {species.heldItems.length === 0
          ? "None in the wild"
          : species.heldItems.map(({ item, rate }, i) => (
              <span key={item}>
                {i > 0 && ", "}
                <Link href={`/items#${item}`} className="link">
                  {getItem(item).name}
                </Link>{" "}
                ({rate === 100 ? "always" : `${rate}%`})
              </span>
            ))}
      </Fact>
      <Fact term="Weight">{species.weightKg} kg</Fact>
    </dl>
  );
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted">{term}</dt>
      <dd>{children}</dd>
    </>
  );
}

function describeGender(femaleEighths: number | null): string {
  if (femaleEighths === null) return "None";
  if (femaleEighths === 0) return "Always male";
  if (femaleEighths === 8) return "Always female";
  return `${femaleEighths * 12.5}% female`;
}
