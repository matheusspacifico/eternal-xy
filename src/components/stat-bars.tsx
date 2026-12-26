import type { Stats } from "@/lib/game/model";

const LABELS = ["HP", "Attack", "Defense", "Sp. Atk", "Sp. Def", "Speed"];
/** The longest bar. Only a handful of stats in the game go higher, and those are clipped. */
const FULL = 180;

/** Base stats on a shared scale, so bars can be compared between Pokémon. */
export function StatBars({ stats }: { stats: Stats }) {
  return (
    <table className="w-full max-w-md text-sm">
      <caption className="sr-only">Base stats</caption>
      <tbody>
        {stats.map((value, i) => (
          <tr key={LABELS[i]}>
            <th scope="row" className="w-20 py-0.5 text-left font-normal text-muted">
              {LABELS[i]}
            </th>
            <td className="tnum w-10 pr-3 text-right font-bold">{value}</td>
            <td>
              <span
                className="block h-2.5 rounded-r-sm bg-link"
                style={{ width: `${Math.min(100, (value / FULL) * 100)}%` }}
              />
            </td>
          </tr>
        ))}
        <tr>
          <th scope="row" className="pt-1 text-left font-normal text-muted">
            Total
          </th>
          <td className="tnum pt-1 pr-3 text-right font-bold">
            {stats.reduce((sum, value) => sum + value, 0)}
          </td>
          <td />
        </tr>
      </tbody>
    </table>
  );
}
