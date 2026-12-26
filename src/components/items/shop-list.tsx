import { JumpLink } from "@/components/jump-link";
import { getItem, shops } from "@/lib/data/items";
import { chapterLabel } from "@/lib/game/chapters";

/** What the hack put on sale, counter by counter. */
export function ShopList() {
  return (
    <details className="mb-6 rounded-xl bg-panel p-4">
      <summary className="font-display text-xl">New stock in the shops</summary>
      <div className="mt-3 columns-1 gap-8 sm:columns-2 lg:columns-3">
        {shops.map(({ place, counter, chapter, stock }) => (
          <section key={place + counter} className="mb-6 break-inside-avoid">
            <h3 className="text-lg">{place}</h3>
            <p className="text-sm text-muted">
              {counter}. {chapterLabel(chapter)}.
            </p>
            <table className="mt-1 w-full">
              <caption className="sr-only">
                New stock at {place}, {counter}
              </caption>
              <tbody>
                {stock.map(({ item, price }) => (
                  <tr key={item} className="border-t border-line">
                    <th scope="row" className="py-1 text-left font-normal">
                      <JumpLink to={item} className="py-1 hover:underline">
                        {getItem(item).name}
                      </JumpLink>
                    </th>
                    <td className="tnum py-1 text-right">₽{price.toLocaleString("en")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
    </details>
  );
}
