import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { describeLevels, EncounterTableView } from "@/components/area/encounter-table";
import { PageLoading } from "@/components/page-loading";
import { PlaceSign } from "@/components/place-sign";
import { areas, battles, findArea } from "@/lib/data";
import { chapterLabel } from "@/lib/game/chapters";
import type { Area } from "@/lib/game/model";

type Props = PageProps<"/areas/[id]">;

export const generateStaticParams = () => areas.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const area = findArea((await params).id);
  if (!area) return {};
  return {
    title: area.name,
    description: `Every wild Pokémon in ${area.name} in Eternal X, with encounter rates, levels and held items.`,
  };
}

export default function AreaPage({ params }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <AreaById params={params} />
    </Suspense>
  );
}

async function AreaById({ params }: Pick<Props, "params">) {
  const area = findArea((await params).id);
  if (!area) notFound();

  const here = battles.filter(
    (battle) => battle.group !== "chateau" && battle.place.split(", ").includes(area.name),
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
