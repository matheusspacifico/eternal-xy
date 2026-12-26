import Link from "next/link";
import { BeatenToggle } from "@/components/beaten-toggle";
import { BattleFace } from "@/components/journey/battle-face";
import { Sprite } from "@/components/pokemon-image";
import { TypeChips } from "@/components/type-chip";
import { explainChoices } from "@/lib/battles/variant";
import type { JourneyBattle, JourneyVariant } from "@/lib/journey/journey-data";

interface BattleRowProps {
  battle: JourneyBattle;
  variant: JourneyVariant;
  /** False while the team shown is only one of the possible ones. */
  isKnown: boolean;
  href: string;
}

/** A battle in the list of all battles: who, where, with what, and what to bring. */
export function BattleRow({ battle, variant, isKnown, href }: BattleRowProps) {
  // The end of a role such as "Battle Chateau, second team" tells battles with one trainer apart.
  const [, which] = battle.role.split(", ");
  const facts = [
    variant.levels,
    which,
    battle.format !== "Single" && `${battle.format} Battle`,
    battle.optional && "optional",
  ];

  return (
    <div className="grid items-center gap-x-5 gap-y-2 py-4 md:grid-cols-[minmax(0,17rem)_minmax(17rem,1fr)_auto]">
      <Link href={href} className="group flex items-center gap-3">
        <BattleFace
          art={battle.art}
          ace={variant.party.at(-1)!.sprite}
          className={battle.isGym ? "ring-3 ring-ink" : undefined}
        />
        <span className="min-w-0">
          <span className="block font-display text-xl leading-tight group-hover:underline">
            {battle.name}
          </span>
          <span className="block text-sm text-muted">{battle.place}</span>
          <span className="block text-sm text-muted">{facts.filter(Boolean).join(", ")}</span>
        </span>
      </Link>
      <div>
        <ul className="flex flex-wrap">
          {variant.party.map(({ name, sprite }, i) => (
            <li key={i}>
              <Sprite id={sprite} alt={name} className="size-11" />
            </li>
          ))}
        </ul>
        {!isKnown ? (
          <p className="text-sm text-muted">{explainChoices(variant)}</p>
        ) : battle.lent ? (
          <p className="text-sm text-muted">You fight with a Pokémon you are lent.</p>
        ) : (
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            Bring <TypeChips types={variant.bring} size="sm" />
          </p>
        )}
      </div>
      <BeatenToggle
        battleId={battle.id}
        name={battle.name}
        implies={battle.implies}
        className="md:contents md:[&>p]:col-span-full md:[&>p]:justify-self-end"
      />
    </div>
  );
}
