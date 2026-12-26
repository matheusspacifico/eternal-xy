import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { areas, baseSpecies, battles, getSpecies } from "@/lib/data";

export const metadata: Metadata = {
  title: "Notes",
  description:
    "What the Legal version of Eternal X changes, known bugs, how smart the trainers are, and where the creator's documents are wrong.",
};

const changedAbilities = baseSpecies.filter((s) => s.vanillaAbilities).length;
const changedGrowth = baseSpecies.filter((s) => s.vanillaGrowth).length;

export default function NotesPage() {
  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Notes</h1>
      <p className="mt-3 max-w-2xl text-lg">
        What the Legal version changes, what can go wrong, and where this guide gets its numbers.
      </p>

      <Section id="legal" title="What Legal means">
        <p>
          This guide covers <b>Pokémon Eternal X 2.67, Legal version</b>, by Buffel Saft. Stats,
          types, and moves are exactly those of the original X and Y. What changes is everything
          around them: all 721 Pokémon can be caught, trainers have real teams, and nothing needs a
          trade to evolve.
        </p>
        <p>
          The Rebalanced and Insanity versions change stats, moves, and teams on top of that. None
          of those changes appear here, including the whole Move Changes document and the stat
          tables in Pokémon Changes.
        </p>
      </Section>

      <Section id="useful" title="Good to know while you play">
        <Facts
          facts={[
            [
              "Leave the Exp. Share on",
              "Boss levels assume it. The hack halves the base experience of everything you meet after getting it, so you won't outlevel the game.",
            ],
            [
              "Hidden abilities are easy now",
              `${changedAbilities} species have their hidden ability as one of the two regular ones, so any catch might have it. From two badges on, every Poké Mart sells an Ability Capsule for ₽1,000 to switch.`,
            ],
            [
              "Weaker Pokémon level faster",
              `${changedGrowth} species moved to another experience group. Each Pokémon's page shows the total it needs, and what it was before.`,
            ],
            [
              "Balls and Repels are cheap",
              "Poké Balls cost ₽40, Great Balls ₽120 and Ultra Balls ₽240. Repels go from ₽300 to ₽400 for a Max Repel.",
            ],
            [
              "Starters are easier to catch",
              "Every wild first-stage starter has a catch rate of 90, twice the original. Beldum went from 3 to 45.",
            ],
            [
              "Eggs hatch almost at once",
              "Every species needs a single egg cycle. Pichu, Togepi, Azurill, Chingling and Riolu also start with double the original friendship, so they evolve sooner.",
            ],
            [
              "Use Honey or Sweet Scent for hordes",
              "Many Pokémon appear only in hordes, and hordes are the only place to find abilities that are still hidden.",
            ],
            [
              "Vitamins come after the credits",
              "The shop in Laverre City sells TMs instead. Super Training is the way to raise specific stats before that.",
            ],
          ]}
        />
      </Section>

      <Section id="bugs" title="Known problems">
        <Facts
          facts={[
            [
              "Never save on the streets of Lumiose City",
              "The original game had a bug that could lock up a save made on its boulevards, and this hack can't use the update that fixed it. Saving indoors is safe. If it happens, install the official update, load the game, save somewhere else, and remove the update again.",
            ],
            [
              "Keep the official game update uninstalled",
              "With it installed, shops and wild Pokémon go back to the originals. If your first encounter on Route 2 isn't a Torchic, this is probably why.",
            ],
            [
              "Bring three Pokémon to a Triple Battle",
              "Starting one with fewer crashes the game. In the story that only matters against Siebold.",
            ],
            [
              "Don't take Cacturne to the Move Reminder",
              "The creator says it crashes for any Pokémon with more than 25 level-up moves. Cacturne is the only one left, with 26. Nobody has confirmed it, but save first.",
            ],
          ]}
        />
      </Section>

      <Section id="ai" title="How smart the trainers are">
        <p>
          The creator tested what each trainer&apos;s AI setting does. Every gym leader, rival and
          major boss in this version uses the highest one from the story.
        </p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
          <Level value="0">Picks moves at random, like a wild Pokémon.</Level>
          <Level value="1">
            Avoids moves your types are immune to. It never works out immunities that come from an
            ability.
          </Level>
          <Level value="3">A little better. Nobody is sure exactly how.</Level>
          <Level value="5">Used by a few early battles, such as the first one with Sycamore.</Level>
          <Level value="7">
            Goes for super-effective attacks and likes to raise its stats when it can&apos;t knock
            you out in two hits. In harsh sunlight it almost always picks Solar Beam, even when
            another move would hurt more.
          </Level>
          <Level value="135">The same as 7, for battles with more than one Pokémon a side.</Level>
        </dl>
        <p className="mt-3">
          Bosses keep the Pokémon with the Mega Stone for last. After a knockout they send in
          something with a super-effective move if they have it, and otherwise go down the list.
        </p>
      </Section>

      <Section id="corrections" title="Where the creator's PDFs are wrong">
        <p>
          The numbers here come from the hack&apos;s own data files, which settle any doubt. These
          are the places where the documents say something else.
        </p>
        <Corrections />
      </Section>

      <Section id="credits" title="Credits">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Eternal X and Wilting Y, and the documents this guide started from, are by{" "}
            <a
              href="https://www.pokecommunity.com/threads/pok%C3%A9mon-eternal-x-wilting-y-version-2-67-released.362505/"
              className="link"
            >
              Buffel Saft
            </a>
            . The area screenshots and trainer art come from those documents.
          </li>
          <li>
            Gen 6 data comes from{" "}
            <a href="https://github.com/pkmn/ps" className="link">
              @pkmn/dex
            </a>{" "}
            and{" "}
            <a href="https://pokeapi.co" className="link">
              PokéAPI
            </a>
            , which also hosts the sprites and official artwork.
          </li>
          <li>
            Type icons are by{" "}
            <a href="https://github.com/partywhale/pokemon-type-icons" className="link">
              James Watkins
            </a>
            . The typeface is Faune, by Alice Savoie for the CNAP.
          </li>
          <li>
            This is an unofficial fan project. Pokémon and its characters belong to Nintendo, Game
            Freak and Creatures Inc.
          </li>
        </ul>
      </Section>
    </>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-12">
      <h2 id={id} className="scroll-mt-32 border-t-4 border-ink pt-3 text-2xl">
        {title}
      </h2>
      <div className="mt-3 max-w-3xl space-y-3">{children}</div>
    </section>
  );
}

function Facts({ facts }: { facts: [title: string, detail: string][] }) {
  return (
    <dl className="space-y-4">
      {facts.map(([title, detail]) => (
        <div key={title}>
          <dt className="font-bold">{title}</dt>
          <dd>{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

function Level({ value, children }: { value: string; children: ReactNode }) {
  return (
    <>
      <dt className="tnum text-right font-bold">{value}</dt>
      <dd>{children}</dd>
    </>
  );
}

function Corrections() {
  const tables = areas.flatMap((area) =>
    area.sections.flatMap((section) =>
      section.tables
        .filter((table) => table.correction)
        .map((table) => ({ area, section: section.name, table })),
    ),
  );
  const members = battles.flatMap((battle) =>
    battle.variants.flatMap(({ party }) =>
      party
        .filter((member) => member.correction)
        .map((member) => ({
          battle,
          name: getSpecies(member.species).name,
          pdf: member.correction,
        })),
    ),
  );

  return (
    <div className="space-y-6">
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Big Root still heals 30% extra in Legal. The document&apos;s 100% is a Rebalanced change.
        </li>
        <li>
          One Kanto Mega Stone does have to wait until after the credits. Which one depends on the
          starter you took from Professor Sycamore.
        </li>
        <li>
          Dunsparce needs 1,000,000 experience to reach level 100, Azurill&apos;s line 800,000, and
          Shroomish&apos;s line 1,059,860. Finneon&apos;s line still uses the erratic group.
        </li>
      </ul>
      <div>
        <h3 className="mb-2 text-lg">Teams</h3>
        <ul className="divide-y divide-line">
          {members.map(({ battle, name, pdf }, i) => (
            <li key={i} className="py-1.5">
              <Link href={`/battles/${battle.id}`} className="link">
                {battle.name}, {battle.place}
              </Link>
              : for {name}, the PDF lists {pdf}.
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="mb-2 text-lg">Encounter tables</h3>
        <ul className="divide-y divide-line">
          {tables.map(({ area, section, table }, i) => (
            <li key={i} className="py-1.5">
              <Link href={`/areas/${area.id}`} className="link">
                {area.name}
                {section && `, ${section}`}
              </Link>
              , {table.method}: the PDF lists {table.correction}.
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
