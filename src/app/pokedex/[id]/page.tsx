import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CaughtToggle } from "@/components/caught-toggle";
import { MatchupList } from "@/components/matchup-list";
import { MissingPage } from "@/components/missing-page";
import { Artwork, Sprite } from "@/components/pokemon-image";
import { EvolutionLine } from "@/components/pokemon/evolution-line";
import { Abilities, RaisingFacts } from "@/components/pokemon/facts";
import { LevelUpMoves, MachineMoves } from "@/components/pokemon/learnset";
import { WhereToFind } from "@/components/pokemon/where-to-find";
import { StatBars } from "@/components/stat-bars";
import { AddToTeam } from "@/components/team/add-to-team";
import { TypeChips } from "@/components/type-chip";
import { startersToMeet } from "@/lib/battles/starters";
import {
  baseSpecies,
  battlesWith,
  familyRoot,
  findSpecies,
  formesOf,
  getAbility,
  getLearnset,
} from "@/lib/data";
import { formesWithOwnMoves } from "@/lib/data/forme-moves";
import { getItem } from "@/lib/data/items";
import { defensiveProfile } from "@/lib/game/matchup";
import type { Species } from "@/lib/game/model";
import { sureAbility } from "@/lib/game/type-tools";

type Props = PageProps<"/pokedex/[id]">;

const and = new Intl.ListFormat("en-GB");
const or = new Intl.ListFormat("en-GB", { type: "disjunction" });
const nameOf = ({ name }: Species) => name;

/** Every page is built ahead, so a link can wait for the real one instead of showing a placeholder. */
export const instant = false;

export const generateStaticParams = () => baseSpecies.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const species = findSpecies((await params).id);
  if (!species) return {};
  return {
    title: species.name,
    description: `Where to find ${species.name} in Eternal X, how it evolves, its weaknesses, abilities and every move it learns.`,
  };
}

export default async function PokemonPage({ params }: Props) {
  const species = findSpecies((await params).id);
  if (!species || species.baseId) return <MissingPage />;

  const order = species.num - 1;
  const previous = baseSpecies[order - 1];
  const next = baseSpecies[order + 1];
  const learnset = getLearnset(species.id);
  const formes = formesOf(species.id);
  const ownMoves = formesWithOwnMoves(species.id);
  const battles = battlesWith(species.id);

  return (
    <>
      <header className="grid items-center gap-x-10 gap-y-6 md:grid-cols-[auto_1fr]">
        <Artwork id={species.sprite} eager className="mx-auto h-56 w-64 md:h-72 md:w-80" />
        <div>
          <p className="tnum text-muted">No. {String(species.num).padStart(3, "0")}</p>
          <h1 className="text-4xl sm:text-6xl">{species.name}</h1>
          <div className="mt-3">
            <TypeChips types={species.types} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <AddToTeam speciesId={species.id} name={species.name} />
            <CaughtToggle speciesId={species.id} name={species.name} />
          </div>
          <div className="mt-5">
            <StatBars stats={species.stats} />
          </div>
        </div>
      </header>

      <div className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <Section id="where" title="Where to find it">
          <WhereToFind id={species.id} />
        </Section>
        <Section id="matchups" title="Weaknesses and resistances">
          <MatchupList
            matchups={defensiveProfile({ types: species.types, ability: sureAbility(species) })}
          />
        </Section>
        <Section id="abilities" title="Abilities">
          <Abilities species={species} />
        </Section>
        <Section id="raising" title="Catching and raising">
          <RaisingFacts species={species} />
        </Section>
      </div>

      <Section id="evolution" title="Evolution" className="mt-12">
        <EvolutionLine root={familyRoot(species.id)} current={species.id} />
      </Section>

      {formes.length > 0 && (
        <Section id="formes" title="Other forms" className="mt-12">
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {formes.map((forme) => (
              <FormeCard key={forme.id} forme={forme} />
            ))}
          </div>
        </Section>
      )}

      <Section id="moves" title="Moves" className="mt-12">
        {ownMoves.length > 0 && (
          <p className="mb-2">
            These aren&apos;t the moves of {or.format(ownMoves.flat().map(nameOf))}, which are
            listed below.
          </p>
        )}
        <p className="mb-5 text-muted">
          <span className="rounded-[0.3em] bg-marker px-1 text-xs font-bold text-[#101b28]">
            New
          </span>{" "}
          marks moves it never learned by level in X, Y, Omega Ruby or Alpha Sapphire.
        </p>
        <LevelUpMoves learnset={learnset} />
      </Section>

      {ownMoves.map((formes) => (
        <Section
          key={formes[0]!.id}
          id={`moves-${formes[0]!.id}`}
          title={`Moves of ${and.format(formes.map(nameOf))}`}
          className="mt-12"
        >
          <LevelUpMoves learnset={getLearnset(formes[0]!.id)} />
        </Section>
      ))}

      <Section id="machines" title="TMs and HMs" className="mt-12">
        <MachineMoves learnset={learnset} />
      </Section>

      {battles.length > 0 && (
        <Section id="battles" title="Who uses it against you" className="mt-12">
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {battles.map(({ battle, level }) => {
              const starters = startersToMeet(battle, species.id);
              return (
                <li key={battle.id}>
                  <Link href={`/battles/${battle.id}`} className="link">
                    {battle.name}, {battle.place}
                  </Link>{" "}
                  <span className="text-sm text-muted">
                    (level {level}
                    {starters.length > 0 && <>, if you started with {or.format(starters)}</>})
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <nav aria-label="Other Pokémon" className="mt-14 flex flex-wrap justify-between gap-4">
        {previous && <NeighbourLink species={previous} label="Previous" />}
        {next && <NeighbourLink species={next} label="Next" />}
      </nav>
    </>
  );
}

function Section({
  id,
  title,
  className,
  children,
}: {
  id: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={className}>
      <h2 id={id} className="mb-3 border-t-4 border-ink pt-3 text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

function FormeCard({ forme }: { forme: Species }) {
  const stone = forme.megaStone ? getItem(forme.megaStone) : null;
  return (
    <article id={forme.id} className="rounded-xl bg-panel p-4 sm:p-5">
      <header className="flex items-center gap-4">
        <Sprite id={forme.sprite} className="size-24" />
        <div>
          <h3 className="text-xl">{forme.name}</h3>
          <div className="mt-1.5">
            <TypeChips types={forme.types} />
          </div>
          <p className="mt-1.5 text-sm">
            {forme.abilities.map((id) => getAbility(id).name).join(" or ")}
            {stone && (
              <>
                , with{" "}
                <Link href={`/items#${stone.id}`} className="link">
                  {stone.name}
                </Link>
              </>
            )}
          </p>
        </div>
      </header>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <StatBars stats={forme.stats} />
        <MatchupList
          matchups={defensiveProfile({ types: forme.types, ability: sureAbility(forme) })}
          size="sm"
        />
      </div>
    </article>
  );
}

function NeighbourLink({ species, label }: { species: Species; label: string }) {
  return (
    <Link
      href={`/pokedex/${species.id}`}
      className="group flex items-center gap-2 last:ml-auto last:flex-row-reverse last:text-right"
    >
      <Sprite id={species.sprite} className="size-14" />
      <span>
        <span className="block text-sm text-muted">{label}</span>
        <span className="font-display text-lg group-hover:underline">{species.name}</span>
      </span>
    </Link>
  );
}
