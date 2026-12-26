import Link from "next/link";
import { PlaceSign } from "@/components/place-sign";
import { evolutionInto, evolutionsFrom, getSpecies, wildLocations } from "@/lib/data";
import { needsDitto } from "@/lib/data/availability";
import { specialsFor } from "@/lib/data/specials";
import { chapterLabel } from "@/lib/game/chapters";
import type { WildLocation } from "@/lib/data";

const SHOWN = 6;
/** Without it, the parent's egg hatches into the parent's own species. */
const INCENSE: Record<string, string> = { wynaut: "Lax Incense" };

/** Every way to get one, earliest first. */
export function WhereToFind({ id }: { id: string }) {
  const locations = wildLocations(id);
  const specials = specialsFor(id);
  const previous = evolutionInto(id);
  const next = evolutionsFrom(id);
  const onlyByFamily = locations.length === 0 && specials.length === 0;

  return (
    <div className="space-y-3">
      {specials.length > 0 && (
        <ul className="space-y-2">
          {specials.map((special, i) => (
            <li key={i} className="border-l-4 border-marker pl-3">
              <b>{special.place}</b>
              {special.level && <>, level {special.level}</>}. {special.detail}{" "}
              <span className="text-muted">{chapterLabel(special.chapter)}.</span>
            </li>
          ))}
        </ul>
      )}
      {locations.length > 0 && <LocationList locations={locations.slice(0, SHOWN)} />}
      {locations.length > SHOWN && (
        <details>
          <summary className="link inline-block font-bold">
            Show {locations.length - SHOWN} more places
          </summary>
          <div className="mt-2">
            <LocationList locations={locations.slice(SHOWN)} />
          </div>
        </details>
      )}
      {previous && (
        <p>
          {onlyByFamily ? "You can't find one in the wild. Evolve " : "Or evolve "}
          <Link href={`/pokedex/${previous.from}`} className="link font-bold">
            {getSpecies(previous.from).name}
          </Link>
          : {previous.method.charAt(0).toLowerCase() + previous.method.slice(1)}.
        </p>
      )}
      {onlyByFamily && !previous && next.length > 0 && (
        <p>
          You can&apos;t find one in the wild. Leave{" "}
          <Link href={`/pokedex/${next[0]!.to}`} className="link font-bold">
            {getSpecies(next[0]!.to).name}
          </Link>{" "}
          at the Day Care on Route 7
          {needsDitto(next[0]!.to) && (
            <>
              {" "}
              with a{" "}
              <Link href="/pokedex/ditto" className="link font-bold">
                Ditto
              </Link>
            </>
          )}
          {INCENSE[id] && ` while it holds a ${INCENSE[id]}`} and hatch the egg.
        </p>
      )}
    </div>
  );
}

function LocationList({ locations }: { locations: WildLocation[] }) {
  return (
    <ul className="divide-y divide-line">
      {locations.map(({ area, section, table, rate, chapter }) => (
        <li
          key={`${area.id}-${section}-${table.method}`}
          className="flex items-center gap-x-4 py-2"
        >
          <Link href={`/areas/${area.id}`} className="rounded-lg">
            <PlaceSign kind={area.kind} name={area.name} size="sm" />
          </Link>
          <span className="min-w-28 flex-1">
            {table.method}
            {section && <span className="text-muted">, {section}</span>}
            {chapter > area.chapter && (
              <span className="block text-xs text-muted">Usable from chapter {chapter}</span>
            )}
          </span>
          <span className="tnum font-bold">{rate}%</span>
        </li>
      ))}
    </ul>
  );
}
