"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { goToAnchor } from "@/lib/anchor";

/** The router ignores a link to the page that is already open. This one goes to its top instead. */
export function PageLink({ href, ...link }: ComponentProps<typeof Link> & { href: string }) {
  return (
    <Link
      href={href}
      onNavigate={(event) => {
        if (window.location.pathname !== href) return;
        event.preventDefault();
        goToAnchor();
      }}
      {...link}
    />
  );
}
