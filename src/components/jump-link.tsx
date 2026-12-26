"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { goToAnchor } from "@/lib/anchor";

interface JumpLinkProps {
  /** Id of something else on the same page. */
  to: string;
  title?: string;
  className?: string;
  children: ReactNode;
}

/** Back can't return to an address that a plain #link added, and Next.js leaves focus behind. */
export function JumpLink({ to, ...link }: JumpLinkProps) {
  return (
    <Link
      href={`#${to}`}
      onNavigate={(event) => {
        event.preventDefault();
        goToAnchor(to);
      }}
      {...link}
    />
  );
}
