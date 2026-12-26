import Link from "next/link";
import { AttackTable } from "@/components/battle/attack-table";
import { PartyCard } from "@/components/battle/party-card";
import { PickList } from "@/components/battle/pick-list";
import { ThreatList } from "@/components/battle/threat-list";
import { VariantPicker } from "@/components/battle/variant-picker";
import { WarningList } from "@/components/battle/warning-list";
import { BeatenToggle } from "@/components/beaten-toggle";
import { TrainerArt } from "@/components/trainer-portrait";
import { battles, getBattle, getSpecies, picksFor } from "@/lib/data";
import { levelRange, opponentsOf, warningsFor } from "@/lib/battles/opponents";
import { impliedWins } from "@/lib/data/story-battles";
import { describeWeather, listThreats, rateAttacks } from "@/lib/game/battle-analysis";
import type { Battle, BattleVariant } from "@/lib/game/model";
import { Artwork } from "@/components/pokemon-image";

const FORMAT_NOTES: Partial<Record<Battle["format"], string>> = {
  Double: "Double Battle: two on two, so spread moves such as Heat Wave hit both of yours.",
  Triple:
    "Triple Battle: three on three. A Pokémon on one side can't reach the far corner, except with Flying moves and pulse moves such as Dark Pulse and Aura Sphere.",
  Rotation:
    "Rotation Battle: three in the ring, one fighting, and either side can rotate each turn.",
};

/** The full plan for one battle. Rival battles come in six versions of this page. */
export function BattleView({ battle, variant }: { battle: Battle; variant: BattleVariant }) {
  const party = opponentsOf(variant.party, battle.format);
  const weather = describeWeather(
    party.map(({ species, mega, weather }) => ({ name: (mega ?? species).name, weather })),
  );
  const partner = battle.partner ? getBattle(battle.partner) : null;
  const rivalName = variant.rival === "calem" ? "Calem" : "Serena";
  const name = variant.rival ? rivalName : battle.name;

  return (
    <>
      <header className="grid items-end gap-x-6 sm:grid-cols-[1fr_auto]">
        <div className="pb-6">
          <p className="text-muted">
            {battle.role}, {battle.place}
          </p>
          <h1 className="mt-1 text-4xl sm:text-6xl">{name}</h1>
          <p className="mt-3 text-lg">
            {levelRange(variant.party)}
            {battle.specialty && <>, mostly {battle.specialty} types</>}
            {battle.badge && <>. Winning gets you the {battle.badge}</>}.
            {battle.healing.length > 0 && <> {describeHealing(battle.healing)}</>}
          </p>
          {FORMAT_NOTES[battle.format] && <p className="mt-2">{FORMAT_NOTES[battle.format]}</p>}
          {partner && (
            <p className="mt-2">
              You and your rival face {battle.name} and{" "}
              <Link href={`/battles/${partner.id}`} className="link font-bold">
                {partner.name}
              </Link>{" "}
              at the same time.
            </p>
          )}
          {battle.tip && <p className="mt-2 max-w-2xl">{battle.tip}</p>}
          <div className="mt-5">
            <BeatenToggle
              battleId={battle.id}
              name={battle.name}
              implies={impliedWins(battle.id)}
            />
          </div>
        </div>
        <Portrait battle={battle} variant={variant} />
      </header>

      {battle.variants.length > 1 && <VariantPicker battleId={battle.id} current={variant} />}

      {!battle.lent && (
        <section aria-labelledby="bring" className="border-t-4 border-ink pt-5">
          <h2 id="bring" className="text-2xl">
            What to bring
          </h2>
          <p className="mt-1 mb-3 text-muted">
            Damage each attacking type does, counting abilities, held items and Mega Evolutions.
            {weather && ` It also counts ${weather}.`}
          </p>
          <AttackTable party={party} ratings={rateAttacks(party)} />
        </section>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <WarningList warnings={warningsFor(party)} party={party} />
        <ThreatList threats={listThreats(party)} party={party} />
      </div>

      <PickList picks={picksFor(battle.id, variant.id)} party={party} />

      {battle.notes.length > 0 && (
        <section aria-labelledby="creator-notes" className="mt-10 max-w-3xl">
          <h2 id="creator-notes" className="text-2xl">
            From the hack&apos;s creator
          </h2>
          {battle.notes.map((note) => (
            <blockquote key={note} className="mt-2 border-l-4 border-line pl-4">
              {note}
            </blockquote>
          ))}
        </section>
      )}

      <section aria-labelledby="team" className="mt-12">
        <h2 id="team" className="text-2xl">
          The team
        </h2>
        <p className="mt-1 text-muted">
          In the order they are sent out, unless a matchup changes it.
        </p>
        <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {party.map((opponent, i) => (
            <PartyCard key={i} opponent={opponent} anchor={`slot-${i + 1}`} />
          ))}
        </div>
      </section>

      <Neighbours battle={battle} />
    </>
  );
}

function describeHealing(items: string[]): string {
  return `Carries ${items.length === 1 ? "one" : items.length} ${items[0]}${items.length > 1 ? "s" : ""}.`;
}

/** Official art where the docs have it; otherwise the last Pokémon in the party, usually the ace. */
function Portrait({ battle, variant }: { battle: Battle; variant: BattleVariant }) {
  if (battle.art) return <TrainerArt art={battle.art} className="hidden h-72 max-w-72 sm:block" />;
  const ace = variant.party.at(-1)!;
  return (
    <Artwork
      id={getSpecies(ace.mega ?? ace.species).sprite}
      className="hidden h-60 w-60 pb-2 sm:block"
      eager
    />
  );
}

function Neighbours({ battle }: { battle: Battle }) {
  const order = battles.indexOf(battle);
  return (
    <nav aria-label="Other battles" className="mt-12 flex flex-wrap justify-between gap-4">
      {battles[order - 1] && <NeighbourLink battle={battles[order - 1]!} label="Previous battle" />}
      {battles[order + 1] && <NeighbourLink battle={battles[order + 1]!} label="Next battle" />}
    </nav>
  );
}

function NeighbourLink({ battle, label }: { battle: Battle; label: string }) {
  return (
    <Link href={`/battles/${battle.id}`} prefetch className="group last:ml-auto last:text-right">
      <span className="block text-sm text-muted">{label}</span>
      <span className="font-display text-xl group-hover:underline">
        {battle.name}, {battle.place}
      </span>
    </Link>
  );
}
