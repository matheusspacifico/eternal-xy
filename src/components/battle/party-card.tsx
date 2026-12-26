import Link from "next/link";
import type { ReactNode } from "react";
import { MatchupList } from "@/components/matchup-list";
import { MoveLine } from "@/components/move-line";
import { Sprite } from "@/components/pokemon-image";
import { StatBars } from "@/components/stat-bars";
import { TypeChips } from "@/components/type-chip";
import { getAbility } from "@/lib/data";
import { getItem } from "@/lib/data/items";
import { battleForm, type Opponent } from "@/lib/game/battle-analysis";
import { defensiveProfile, moveTypeFor } from "@/lib/game/matchup";

/** One opposing Pokémon with everything needed to plan around it. */
export function PartyCard({ opponent, anchor }: { opponent: Opponent; anchor: string }) {
  const { member, species, mega, moves } = opponent;
  const form = battleForm(opponent);
  const shown = mega ?? species;
  const abilities = member.abilities.map(getAbility);
  const megaAbility = mega ? getAbility(mega.abilities[0]!) : null;
  const item = member.item ? getItem(member.item) : null;

  return (
    <article id={anchor} className="scroll-mt-32 rounded-xl bg-panel p-4 sm:p-5">
      <header className="flex items-center gap-3 sm:gap-4">
        <Sprite id={shown.sprite} className="size-20 sm:size-24" />
        <div className="min-w-0 flex-1">
          <h3 className="text-xl sm:text-2xl">
            <Link href={`/pokedex/${species.baseId ?? species.id}`} className="hover:underline">
              {shown.name}
            </Link>
          </h3>
          <p className="mt-0.5">Level {member.level}</p>
          <div className="mt-1.5">
            <TypeChips types={shown.types} />
          </div>
        </div>
      </header>

      {mega && (
        <p className="mt-3 text-sm text-muted">
          It Mega Evolves before anyone moves, so these are the matchups that count.
        </p>
      )}

      <div className="mt-4">
        <MatchupList matchups={defensiveProfile(form)} />
      </div>

      <h4 className="mt-5 font-bold">Moves</h4>
      <ul className="mt-1 divide-y divide-line">
        {moves.map((move) => (
          <li key={move.id}>
            <MoveLine move={move} type={moveTypeFor(move, form.ability)} />
          </li>
        ))}
      </ul>

      <dl className="mt-4 space-y-2 text-sm">
        <Trait
          term="Item"
          name={item?.name ?? "None"}
          href={item ? `/items#${item.id}` : undefined}
        >
          {item?.effect}
        </Trait>
        {abilities.map((ability, i) => (
          <Trait key={ability.id} term={i === 0 ? "Ability" : "Or"} name={ability.name}>
            {ability.effect}
          </Trait>
        ))}
        {megaAbility && (
          <Trait term="Ability after Mega Evolving" name={megaAbility.name}>
            {megaAbility.effect}
          </Trait>
        )}
      </dl>

      {member.correction && (
        <p className="mt-3 text-sm text-muted">
          Read from the game files. The creator&apos;s PDF lists {member.correction} here instead.
        </p>
      )}

      <details className="mt-4">
        <summary className="link inline-block text-sm font-bold">Base stats</summary>
        <div className="mt-2">
          <StatBars stats={shown.stats} />
        </div>
      </details>
    </article>
  );
}

interface TraitProps {
  term: string;
  name: string;
  href?: string;
  children?: ReactNode;
}

function Trait({ term, name, href, children }: TraitProps) {
  return (
    <div>
      <dt className="inline text-muted">{term}: </dt>
      <dd className="inline">
        {href ? (
          <Link href={href} className="link font-bold">
            {name}
          </Link>
        ) : (
          <b>{name}</b>
        )}
        {children && <>. {children}</>}
      </dd>
    </div>
  );
}
