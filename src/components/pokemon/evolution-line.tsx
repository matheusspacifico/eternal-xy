import Link from "next/link";
import { Sprite } from "@/components/pokemon-image";
import { cn } from "@/lib/cn";
import { evolutionsFrom, getSpecies } from "@/lib/data";
import { items } from "@/lib/data/items";
import { evolutionNeed } from "@/lib/game/evolution-need";
import type { Evolution } from "@/lib/game/model";

interface EvolutionLineProps {
  /** First stage of the family. */
  root: string;
  current: string;
}

/** The whole family, from the first stage outwards, with how each step happens in Eternal X. */
export function EvolutionLine({ root, current }: EvolutionLineProps) {
  if (evolutionsFrom(root).length === 0) return <p>It doesn&apos;t evolve.</p>;
  return (
    <>
      <div className="sm:hidden">
        <Branch id={root} current={current} />
      </div>
      <div className="relative -m-1.5 hidden overflow-x-auto p-1.5 sm:block">
        <Stage id={root} current={current} />
      </div>
    </>
  );
}

/** Phone layout: each evolution on its own line, indented under what it evolves from. */
function Branch({ id, current, step }: { id: string; current: string; step?: Evolution }) {
  const steps = evolutionsFrom(id);
  return (
    <div>
      <div className="flex items-center gap-3">
        <Member id={id} current={id === current} />
        {step && <Step evolution={step} />}
      </div>
      {steps.length > 0 && (
        <ul className="mt-2 ml-5 space-y-2 border-l-2 border-line pl-3">
          {steps.map((next) => (
            <li key={next.to}>
              <Branch id={next.to} current={current} step={next} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Wide layout: the family reads left to right. */
function Stage({ id, current }: { id: string; current: string }) {
  const steps = evolutionsFrom(id);
  return (
    <div className="flex items-center gap-3">
      <Member id={id} current={id === current} />
      {steps.length > 0 && (
        <ul className="space-y-3">
          {steps.map((step) => (
            <li key={step.to} className="flex items-center gap-3">
              <div className="w-44 shrink-0 border-t-2 border-ink pt-1">
                <Step evolution={step} />
              </div>
              <Stage id={step.to} current={current} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Member({ id, current }: { id: string; current: boolean }) {
  const { name, sprite } = getSpecies(id);
  return (
    <Link
      href={`/pokedex/${id}`}
      aria-current={current ? "page" : undefined}
      className={cn(
        "block w-24 shrink-0 rounded-lg p-1.5 text-center hover:bg-sunken",
        current && "bg-sunken",
      )}
    >
      <Sprite id={sprite} className="mx-auto size-16" />
      <span className="text-sm font-bold">{name}</span>
    </Link>
  );
}

function Step({ evolution }: { evolution: Evolution }) {
  const { method } = evolution;
  const need = evolutionNeed(method);
  const item = need.kind === "item" ? items.find(({ name }) => name === need.name) : undefined;
  const [before, after] = item ? method.split(item.name) : [method];
  return (
    <div className="text-sm leading-snug">
      {before}
      {item && (
        <Link href={`/items#${item.id}`} className="link">
          {item.name}
        </Link>
      )}
      {after}
      {method.includes("happiness") && (
        <span className="mt-0.5 block text-xs text-muted">
          High means 220 of 255. It grows faster with a{" "}
          <Link href="/items#soothe-bell" className="link">
            Soothe Bell
          </Link>
          .
        </span>
      )}
      {evolution.vanilla && (
        <span className="mt-0.5 block text-xs text-muted">
          New in this hack. {describeVanilla(evolution)}
        </span>
      )}
    </div>
  );
}

function describeVanilla({ vanilla }: Evolution): string {
  if (!vanilla) return "";
  return vanilla.startsWith("Trade")
    ? "Trading still works too."
    : `Originally: ${vanilla.charAt(0).toLowerCase()}${vanilla.slice(1)}.`;
}
