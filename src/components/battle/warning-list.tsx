import { JumpLink } from "@/components/jump-link";
import type { Opponent, Warning } from "@/lib/game/battle-analysis";

/** The tricks on this team that lose games when they come as a surprise. */
export function WarningList({ warnings, party }: { warnings: Warning[]; party: Opponent[] }) {
  return (
    <section aria-labelledby="warnings">
      <h2 id="warnings" className="text-2xl">
        What to watch for
      </h2>
      {warnings.length === 0 && (
        <p className="mt-2">Nothing tricky here: no traps, setup moves or priority attacks.</p>
      )}
      <dl className="mt-3 space-y-4">
        {warnings.map(({ label, advice, entries }) => (
          <div key={label}>
            <dt className="font-bold">{label}</dt>
            <dd>
              {[...Map.groupBy(entries, ({ because }) => because)].map(([because, group], i) => (
                <span key={because}>
                  {i > 0 && "; "}
                  <Names party={party} slots={group.map(({ opponent }) => opponent)} /> ({because})
                </span>
              ))}
              . <span className="text-muted">{advice}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** "Surskit, Joltik and Dustox", each linked to its card. */
function Names({ party, slots }: { party: Opponent[]; slots: number[] }) {
  return slots.map((slot, i) => (
    <span key={slot}>
      {i > 0 && (i === slots.length - 1 ? " and " : ", ")}
      <JumpLink to={`slot-${slot + 1}`} className="link">
        {(party[slot]!.mega ?? party[slot]!.species).name}
      </JumpLink>
    </span>
  ));
}
