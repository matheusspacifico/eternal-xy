"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { goToAnchor } from "@/components/items/anchor";

/** A link to an item further down the page. */
export function ItemLink({ id, children }: { id: string; children: ReactNode }) {
  return (
    <Link
      href={`#${id}`}
      onNavigate={(event) => {
        event.preventDefault();
        goToAnchor(id);
      }}
      className="py-1 hover:underline"
    >
      {children}
    </Link>
  );
}
