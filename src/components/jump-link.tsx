"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { focusPlace } from "@/lib/focus";

interface JumpLinkProps {
  /** Id of something else on the same page. */
  to: string;
  title?: string;
  className?: string;
  children: ReactNode;
}

/** Next.js can't go Back to an address that a plain #link added, and its own link leaves focus behind. */
export function JumpLink({ to, ...link }: JumpLinkProps) {
  const takeFocusAlong = () => {
    const target = document.getElementById(to);
    if (target) focusPlace(target);
  };
  return <Link href={`#${to}`} onNavigate={takeFocusAlong} {...link} />;
}
