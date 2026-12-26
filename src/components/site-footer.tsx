import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-8 gap-y-2 px-4 py-6 text-sm text-muted sm:px-6">
        <p>
          An unofficial fan guide to Pokémon Eternal X 2.67, Legal version, a hack by Buffel Saft.
        </p>
        <ul className="flex gap-5">
          <li>
            <Link href="/notes" className="link">
              Notes and credits
            </Link>
          </li>
          <li>
            <a href="https://github.com/matheusspacifico/eternal-xy" className="link">
              Source code
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
