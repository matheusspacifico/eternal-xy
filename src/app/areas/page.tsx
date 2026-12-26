import type { Metadata } from "next";
import Link from "next/link";
import { PlaceSign } from "@/components/place-sign";
import { Sprite } from "@/components/pokemon-image";
import { areas, baseSpecies } from "@/lib/data";
import { CHAPTERS } from "@/lib/game/chapters";
import type { Area, Species } from "@/lib/game/model";
import { firstFind } from "@/lib/journey/journey-data";

export const metadata: Metadata = {
  title: "Areas",
  description: "Every place with wild Pokémon in Eternal X, in the order you reach them.",
};

interface Find {
  species: Species;
  chapter: number;
}

export default function AreasPage() {
  const firstFinds = new Map<string, Find[]>();
  for (const species of baseSpecies) {
    const first = firstFind(species.id);
    if (!first) continue;
    const finds = firstFinds.get(first.area.id) ?? [];
    firstFinds.set(first.area.id, [...finds, { species, chapter: first.chapter }]);
  }

  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Areas</h1>
      <p className="mt-3 max-w-2xl text-lg">
        Every place with wild Pokémon, in the order you reach them. The pictures show what you
        can&apos;t find anywhere earlier.
      </p>
      {CHAPTERS.map((chapter) => (
        <section
          key={chapter.number}
          aria-labelledby={`chapter-${chapter.number}`}
          className="mt-10"
        >
          <h2 id={`chapter-${chapter.number}`} className="border-t-4 border-ink pt-3 text-2xl">
            Chapter {chapter.number}: {chapter.title}
          </h2>
          {!areas.some((area) => area.chapter === chapter.number) && (
            <p className="mt-2 text-muted">No new place with wild Pokémon in this chapter.</p>
          )}
          <ul className="divide-y divide-line">
            {areas
              .filter((area) => area.chapter === chapter.number)
              .map((area) => (
                <li key={area.id}>
                  <AreaRow area={area} finds={firstFinds.get(area.id) ?? []} />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function AreaRow({ area, finds }: { area: Area; finds: Find[] }) {
  const now = finds.filter((find) => find.chapter === area.chapter);
  const later = finds.filter((find) => find.chapter > area.chapter);
  return (
    <div className="grid items-center gap-x-6 gap-y-2 py-4 md:grid-cols-[17rem_1fr]">
      <Link href={`/areas/${area.id}`} className="w-fit rounded-xl">
        <PlaceSign kind={area.kind} name={area.name} subtitle={area.subtitle} />
      </Link>
      <div>
        {now.length > 0 && <Sprites label={`New in ${area.name}`} finds={now} />}
        {later.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3">
            <p className="text-sm text-muted">Later, with a rod, Surf or Waterfall:</p>
            <Sprites label={`New in ${area.name} later on`} finds={later} small />
          </div>
        )}
        {finds.length === 0 && (
          <p className="text-sm text-muted">Nothing you can&apos;t find earlier.</p>
        )}
      </div>
    </div>
  );
}

function Sprites({ label, finds, small }: { label: string; finds: Find[]; small?: boolean }) {
  return (
    <ul aria-label={label} className="flex flex-wrap items-center gap-0.5">
      {finds.map(({ species }) => (
        <li key={species.id}>
          <Link
            href={`/pokedex/${species.id}`}
            title={species.name}
            className="block rounded-md hover:bg-panel"
          >
            <Sprite
              id={species.sprite}
              alt={species.name}
              className={small ? "size-8" : "size-11"}
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
