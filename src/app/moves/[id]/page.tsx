import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { NewBadge } from "@/components/moves/new-badge";
import { PageLoading } from "@/components/page-loading";
import { Sprite } from "@/components/pokemon-image";
import { TypeChip } from "@/components/type-chip";
import { findMove, machineByMove, moves } from "@/lib/data";
import { findItem } from "@/lib/data/items";
import { isUsedByOpponent, learnersOf, type LevelLearner } from "@/lib/data/learners";
import type { Species } from "@/lib/game/model";

type Props = PageProps<"/moves/[id]">;

const hasNew = (learners: LevelLearner[]) => learners.some(({ added }) => added);

export const generateStaticParams = () => moves.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const move = findMove((await params).id);
  return move ? { title: move.name, description: move.effect } : {};
}

export default function MovePage({ params }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <MoveById params={params} />
    </Suspense>
  );
}

async function MoveById({ params }: Pick<Props, "params">) {
  const move = findMove((await params).id);
  if (!move) notFound();
  const machine = machineByMove.get(move.id);
  const machineItem = machine ? findItem(machine) : undefined;
  const { byLevel, byReminder, byMachine } = learnersOf(move.id);

  return (
    <>
      <h1 className="text-4xl sm:text-6xl">{move.name}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <TypeChip type={move.type} />
        <span>{move.category}</span>
      </div>
      <dl className="tnum mt-6 flex flex-wrap gap-x-10 gap-y-3">
        {move.category !== "Status" && <Figure term="Power" value={move.power ?? "Varies"} />}
        <Figure term="Accuracy" value={move.accuracy ? `${move.accuracy}%` : "Never misses"} />
        <Figure term="PP" value={move.pp} />
        {move.priority !== 0 && (
          <Figure term="Priority" value={move.priority > 0 ? `+${move.priority}` : move.priority} />
        )}
      </dl>
      <p className="mt-6 max-w-2xl text-lg">{move.detail ?? move.effect}</p>

      {machine && (
        <Section title={`Taught by ${machine.toUpperCase()}`}>
          {machineItem && (
            <ul className="mb-4 space-y-1">
              {machineItem.sources.map((source, i) => (
                <li key={i}>
                  <b>{source.place}</b>. {source.detail}
                </li>
              ))}
            </ul>
          )}
          <SpeciesGrid species={byMachine} />
        </Section>
      )}
      {byLevel.length > 0 && (
        <Section title="Learned by level">
          {hasNew(byLevel) && <NewLegend />}
          <LearnerGrid learners={byLevel} showLevel />
        </Section>
      )}
      {byReminder.length > 0 && (
        <Section title="Known at level 1">
          <p className="mb-3 text-muted">
            The Move Reminder in Dendemille Town can teach it to these for a Heart Scale.
          </p>
          {hasNew(byReminder) && !hasNew(byLevel) && <NewLegend />}
          <LearnerGrid learners={byReminder} />
        </Section>
      )}
      {!machine && byLevel.length + byReminder.length === 0 && (
        <p className="mt-10">
          No Pokémon you can own learns it.
          {isUsedByOpponent(move.id) && " Only an opponent uses it."}
        </p>
      )}
    </>
  );
}

function Figure({ term, value }: { term: string; value: string | number }) {
  return (
    <div>
      <dt className="text-sm text-muted">{term}</dt>
      <dd className="font-display text-3xl">{value}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="mb-3 border-t-4 border-ink pt-3 text-2xl">{title}</h2>
      {children}
    </section>
  );
}

function NewLegend() {
  return (
    <p className="mb-3 text-muted">
      <NewBadge /> marks Pokémon that never learned it by level in X, Y, Omega Ruby or Alpha
      Sapphire.
    </p>
  );
}

function LearnerGrid({ learners, showLevel }: { learners: LevelLearner[]; showLevel?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3 lg:grid-cols-4">
      {learners.map(({ species, level, added }) => (
        <li key={species.id}>
          <SpeciesLink species={species}>
            {showLevel && <span className="tnum block text-sm text-muted">Level {level}</span>}
            {added && <NewBadge />}
          </SpeciesLink>
        </li>
      ))}
    </ul>
  );
}

/** A forme is described on the page of its base form. */
function pathTo({ id, baseId }: Species): string {
  return baseId ? `/pokedex/${baseId}#${id}` : `/pokedex/${id}`;
}

function SpeciesGrid({ species }: { species: Species[] }) {
  return (
    <ul className="flex flex-wrap gap-0.5">
      {species.map((entry) => (
        <li key={entry.id}>
          <Link href={pathTo(entry)} title={entry.name} className="block rounded-md hover:bg-panel">
            <Sprite id={entry.sprite} alt={entry.name} className="size-11" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function SpeciesLink({ species, children }: { species: Species; children?: ReactNode }) {
  return (
    <Link
      href={pathTo(species)}
      className="group flex items-center gap-2 rounded-md p-1 hover:bg-panel"
    >
      <Sprite id={species.sprite} className="size-11" />
      <span className="min-w-0">
        <span className="block font-bold group-hover:underline">{species.name}</span>
        {children}
      </span>
    </Link>
  );
}
