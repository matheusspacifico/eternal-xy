import { PageLink } from "@/components/page-link";
import { RouteShield } from "@/components/place-sign";
import { SiteNav } from "@/components/site-nav";
import { SiteSearch } from "@/components/site-search";
import { ThemeToggle } from "@/components/theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ground">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex items-center gap-3 py-2 sm:gap-5">
          <PageLink
            href="/"
            className="flex shrink-0 items-center gap-2 font-display text-lg leading-none"
          >
            <RouteShield number="X" className="size-9" />
            <span className="max-sm:sr-only">Eternal X Guide</span>
          </PageLink>
          <SiteSearch />
          <div className="sm:ml-auto">
            <ThemeToggle />
          </div>
        </div>
        <SiteNav className="-mx-4 px-4 pb-2 sm:mx-0 sm:px-0" />
      </div>
    </header>
  );
}
