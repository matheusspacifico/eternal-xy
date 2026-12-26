"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { PageLink } from "@/components/page-link";
import { cn } from "@/lib/cn";

export const SECTIONS = [
  { href: "/", label: "Journey" },
  { href: "/areas", label: "Areas" },
  { href: "/battles", label: "Battles" },
  { href: "/pokedex", label: "Pokédex" },
  { href: "/types", label: "Types" },
  { href: "/team", label: "My team" },
  { href: "/items", label: "Items" },
  { href: "/moves", label: "Moves" },
  { href: "/notes", label: "Notes" },
] as const;

function isCurrent(href: string, pathname: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** On a phone the row scrolls. This brings one of its links into view. */
function center(link: HTMLElement) {
  const strip = link.closest("ul")!;
  strip.scrollLeft = link.offsetLeft - (strip.clientWidth - link.offsetWidth) / 2;
}

export function SiteNav({ className }: { className?: string }) {
  const pathname = usePathname();
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const current = list.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (current) center(current);
  }, [pathname]);

  return (
    <nav aria-label="Sections" className={className}>
      {/* The padding leaves room for the focus ring, which the scrolling row would cut off. */}
      <ul
        ref={list}
        // Only for the keyboard: moving a link under a finger would lose the tap.
        onFocus={(event) => event.target.matches(":focus-visible") && center(event.target)}
        className="relative -m-1.5 flex [scrollbar-width:none] gap-1 overflow-x-auto p-1.5"
      >
        {SECTIONS.map(({ href, label }) => {
          const current = isCurrent(href, pathname);
          return (
            <li key={href}>
              <PageLink
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "block rounded-md px-3 py-1.5 font-bold whitespace-nowrap",
                  current ? "bg-ink text-ground" : "hover:bg-sunken",
                )}
              >
                {label}
              </PageLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
