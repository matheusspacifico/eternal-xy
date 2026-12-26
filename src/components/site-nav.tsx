"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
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

export function SiteNav({ className }: { className?: string }) {
  const pathname = usePathname();
  const list = useRef<HTMLUListElement>(null);

  // On a phone the row scrolls; bring the current section into view after moving to it.
  useEffect(() => {
    const strip = list.current;
    const current = strip?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!strip || !current) return;
    strip.scrollLeft = current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav aria-label="Sections" className={className}>
      <ul ref={list} className="relative flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {SECTIONS.map(({ href, label }) => {
          const current = isCurrent(href, pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "block rounded-md px-3 py-1.5 font-bold whitespace-nowrap",
                  current ? "bg-ink text-ground" : "hover:bg-sunken",
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
