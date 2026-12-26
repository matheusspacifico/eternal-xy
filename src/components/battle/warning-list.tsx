import { JumpLink } from "@/components/battle/jump-link";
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
              {entries.map(({ opponent, because }, i) => {
                const { species } = party[opponent]!;
                return (
                  <span key={opponent}>
                    {i > 0 && "; "}
                    <JumpLink to={`slot-${opponent + 1}`} className="link">
                      {species.name}
                    </JumpLink>{" "}
                    ({because})
                  </span>
                );
              })}
              . <span className="text-muted">{advice}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
