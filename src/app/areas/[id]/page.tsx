import type { Metadata } from "next";
import Link from "next/link";
import { EncounterTableView } from "@/components/area/encounter-table";
import { MissingPage } from "@/components/missing-page";
import { PlaceSign } from "@/components/place-sign";
import { areas, battles, findArea, getSpecies } from "@/lib/data";
import { itemsIn } from "@/lib/data/items";
import { specials } from "@/lib/data/specials";
import { story } from "@/lib/data/story-battles";
import { Sprite } from "@/components/pokemon-image";
import { chapterLabel } from "@/lib/game/chapters";
import { describeLevels } from "@/lib/game/levels";
import type { Area } from "@/lib/game/model";

type Props = PageProps<"/areas/[id]">;

/** Every page is built ahead, so a link can wait for the real one instead of showing a placeholder. */
export const instant = false;

export const generateStaticParams = () => areas.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const area = findArea((await params).id);
  if (!area) return {};
  return {
    title: area.name,
    description: `Every wild Pokémon in ${area.name} in Eternal X, with encounter rates, levels and held items.`,
  };
}

export default async function AreaPage({ params }: Props) {
  const area = findArea((await params).id);
  if (!area) return <MissingPage />;

  const here = battles.filter(
    (battle) => battle.group !== "chateau" && battle.place.split(", ").includes(area.name),
  );
  const notes = story.flatMap(({ chapter, stops }) =>
    stops.flatMap((stop) =>
      "place" in stop && stop.area === area.id && stop.note ? [{ chapter, note: stop.note }] : [],
    ),
  );
  const order = areas.indexOf(area);
  const levels = area.sections.flatMap((s) => s.tables.flatMap((t) => t.levels));

  return (
    <>
      <header className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
        <div>
          <h1>
            <PlaceSign kind={area.kind} name={area.name} subtitle={area.subtitle} size="lg" />
          </h1>
          <p className="mt-4 text-lg">
            {chapterLabel(area.chapter)}. Wild Pokémon from{" "}
            {describeLevels([Math.min(...levels), Math.max(...levels)]).toLowerCase()}.
          </p>
          {notes.map(({ chapter, note }) => (
            <p key={chapter} className="mt-2 max-w-2xl">
              {chapter !== area.chapter && <>{chapterLabel(chapter)}: </>}
              {note}
            </p>
          ))}
          {here.length > 0 && (
            <p className="mt-2">
              Battles here:{" "}
              {here.map((battle, i) => (
                <span key={battle.id}>
                  {i > 0 && ", "}
                  <Link href={`/battles/${battle.id}`} className="link font-bold">
                    {battle.name}
                  </Link>
                </span>
              ))}
              .
            </p>
          )}
        </div>
        {/* A 400 by 240 screenshot straight from the console's top screen. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/images/areas/${area.id}.webp`}
          alt={`${area.name} as it looks in the game`}
          width={400}
          height={240}
          className="w-full rounded-md md:w-[400px]"
        />
      </header>

      {area.sections.map((section, i) => (
        <section key={section.name ?? i} aria-labelledby={`section-${i}`} className="mt-10">
          <h2 id={`section-${i}`} className={section.name ? "mb-3 text-2xl" : "sr-only"}>
            {section.name ?? "Wild Pokémon"}
          </h2>
          <div className="columns-1 gap-4 lg:columns-2 [&>*]:mb-4 [&>*]:break-inside-avoid">
            {section.tables.map((table) => (
              <EncounterTableView key={table.method} area={area} table={table} />
            ))}
          </div>
        </section>
      ))}

      <SpecialsHere place={area.name} />
      <ItemsHere place={area.name} />

      <nav aria-label="Other areas" className="mt-12 flex flex-wrap justify-between gap-4">
        {areas[order - 1] && <NeighbourLink area={areas[order - 1]!} label="Previous area" />}
        {areas[order + 1] && <NeighbourLink area={areas[order + 1]!} label="Next area" />}
      </nav>
    </>
  );
}

function NeighbourLink({ area, label }: { area: Area; label: string }) {
  return (
    <Link href={`/areas/${area.id}`} prefetch className="group last:ml-auto last:text-right">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      <PlaceSign kind={area.kind} name={area.name} size="sm" />
    </Link>
  );
}

/** Gifts, trades, one-time battles and ambushes, which no encounter table lists. */
function SpecialsHere({ place }: { place: string }) {
  const here = specials.filter((special) => special.place === place);
  if (here.length === 0) return null;
  return (
    <section aria-labelledby="specials" className="mt-10">
      <h2 id="specials" className="border-t-4 border-ink pt-3 text-2xl">
        Other Pokémon here
      </h2>
      <ul className="mt-2 divide-y divide-line">
        {here.map((special, i) => {
          const { name, sprite } = getSpecies(special.species);
          return (
            <li key={i} className="flex items-center gap-3 py-2">
              <Sprite id={sprite} className="size-12" />
              <p>
                <Link href={`/pokedex/${special.species}`} className="link py-1 font-bold">
                  {name}
                </Link>
                {special.level && <>, level {special.level}</>}. {special.detail}
                {special.chapter > 1 && (
                  <span className="text-sm text-muted"> {chapterLabel(special.chapter)}.</span>
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ItemsHere({ place }: { place: string }) {
  const found = itemsIn(place);
  if (found.length === 0) return null;
  return (
    <section aria-labelledby="items" className="mt-10">
      <h2 id="items" className="border-t-4 border-ink pt-3 text-2xl">
        Items here
      </h2>
      <ul className="mt-2 divide-y divide-line">
        {found.map(({ item, detail, chapter }, i) => (
          <li key={i} className="py-2">
            <Link href={`/items#${item.id}`} className="link py-1 font-bold">
              {item.name}
            </Link>
            . {detail}
            {chapter && <span className="text-sm text-muted"> {chapterLabel(chapter)}.</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
