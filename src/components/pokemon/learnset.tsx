import Link from "next/link";
import { TypeChip } from "@/components/type-chip";
import { getMove, machineMoves } from "@/lib/data";
import type { Learnset, LevelUpMove, Move } from "@/lib/game/model";

/** Level-up moves, with the ones only a Move Reminder can teach kept apart. */
export function LevelUpMoves({ learnset }: { learnset: Learnset }) {
  const natural = learnset.levelUp.filter(({ level }) => level > 1);
  const naturalIds = new Set(natural.map(({ move }) => move));
  // A level 1 move that also comes later isn't worth a Heart Scale.
  const relearn = learnset.levelUp.filter(
    ({ level, move }) => level === 1 && !naturalIds.has(move),
  );

  return (
    <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-2">
      <div>
        <h3 className="text-lg">As it levels up</h3>
        {natural.length > 0 ? (
          <MoveTable
            first="Level"
            rows={natural.map((entry) => ({ first: String(entry.level), entry }))}
          />
        ) : (
          <p className="mt-1 text-muted">Nothing after level 1.</p>
        )}
      </div>
      <div>
        <h3 className="text-lg">From the start, or relearned</h3>
        <p className="mt-1 text-sm text-muted">
          A wild one won&apos;t know most of these. The Move Reminder in Dendemille Town teaches any
          of them for a Heart Scale each.
        </p>
        <MoveTable first="Level" rows={relearn.map((entry) => ({ first: "1", entry }))} />
      </div>
    </div>
  );
}

export function MachineMoves({ learnset }: { learnset: Learnset }) {
  if (learnset.machines.length === 0) return <p>It can&apos;t use any TM or HM.</p>;
  const half = Math.ceil(learnset.machines.length / 2);
  const columns = [learnset.machines.slice(0, half), learnset.machines.slice(half)];
  return (
    <div className="grid items-start gap-x-10 lg:grid-cols-2">
      {columns.map((machines, i) => (
        <MoveTable
          key={i}
          first="Machine"
          rows={machines.map((id) => ({
            first: id.toUpperCase(),
            href: `/items#${id}`,
            entry: { level: 0, move: machineMoves[id]! },
          }))}
        />
      ))}
    </div>
  );
}

interface Row {
  first: string;
  href?: string;
  entry: LevelUpMove;
}

function MoveTable({ first, rows }: { first: string; rows: Row[] }) {
  return (
    <table className="mt-2 w-full border-collapse text-sm sm:text-base">
      <thead>
        <tr className="text-left text-xs text-muted">
          <th scope="col" className="w-14 py-1 font-normal sm:w-16">
            {first}
          </th>
          <th scope="col" className="font-normal">
            Move
          </th>
          <th scope="col" className="w-23 font-normal sm:w-26">
            Type
          </th>
          <th scope="col" className="w-20 text-right font-normal sm:w-24">
            Power
          </th>
          <th scope="col" className="w-18 text-right font-normal max-sm:hidden">
            Accuracy
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ first: label, href, entry }, i) => {
          const move = getMove(entry.move);
          return (
            <tr key={i} className="border-t border-line">
              <td className="tnum py-1.5">
                {href ? (
                  <Link href={href} className="hover:underline">
                    {label}
                  </Link>
                ) : (
                  label
                )}
              </td>
              <td className="pr-2">
                <Link href={`/moves/${move.id}`} className="font-bold hover:underline">
                  {move.name}
                </Link>
                {entry.added && (
                  <span className="ml-1.5 rounded-[0.3em] bg-marker px-1 text-xs font-bold text-[#101b28]">
                    New
                  </span>
                )}
              </td>
              <td>
                <TypeChip type={move.type} size="sm" />
              </td>
              <td className="tnum text-right">{formatPower(move)}</td>
              <td className="tnum text-right max-sm:hidden">
                {move.accuracy ? `${move.accuracy}%` : <span className="text-muted">Always</span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function formatPower(move: Move) {
  if (move.category === "Status") return <span className="text-muted">Status</span>;
  return (
    <>
      {move.power ?? "Varies"}
      <span className="sr-only"> {move.category}</span>
      <span aria-hidden="true" className="ml-1 inline-block w-9 text-xs text-muted">
        {move.category === "Physical" ? "Phys." : "Spec."}
      </span>
    </>
  );
}
