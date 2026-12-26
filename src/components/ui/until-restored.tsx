"use client";

import type { ReactNode } from "react";
import { useGuide } from "@/lib/store/guide-store";
import { hideScript } from "@/lib/store/tab-state";

/**
 * Goes around a list with filters. The server builds the list without them, so on a reload this
 * hides it until they are back.
 */
export function UntilRestored({ page, children }: { page: string; children: ReactNode }) {
  const { ready } = useGuide();
  return (
    <div suppressHydrationWarning style={ready ? { visibility: "visible" } : undefined}>
      <script
        // Only the copy in the server's HTML has to run. React warns about any other.
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: hideScript(page) }}
      />
      {children}
    </div>
  );
}
