"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { focusPlace } from "@/lib/focus";

const isTyping = (element: Element) =>
  element.matches("input, textarea, select") && element.checkVisibility();

/**
 * Takes focus along to the next page: to its heading, or on the way back to the link you left by.
 * Next.js only hides the page you leave, so focus would stay in there and Tab would go to the footer.
 */
export function PageFocus() {
  const pathname = usePathname();
  const shown = useRef(pathname);
  const returningTo = useRef<string>(null);
  // Per address, and weak so that a page Next.js has thrown away can be freed.
  const lastFocused = useRef(new Map<string, WeakRef<HTMLElement>>());

  useEffect(() => {
    const onPopState = () => {
      returningTo.current = window.location.pathname;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // A layout effect still sees the link that was followed. The browser drops its focus right after.
  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    const focused = document.activeElement as HTMLElement;
    if (focused !== document.body) lastFocused.current.set(shown.current, new WeakRef(focused));
    const returning = returningTo.current === pathname;
    shown.current = pathname;
    returningTo.current = null;

    // A page that forwards itself while it loads isn't something you did.
    if (isTyping(focused) || !navigator.userActivation.hasBeenActive) return;

    const link = returning && lastFocused.current.get(pathname)?.deref();
    if (link && link.checkVisibility()) {
      link.focus({ preventScroll: true });
    } else {
      const target = document.getElementById(window.location.hash.slice(1));
      focusPlace(target ?? document.getElementById("main")!);
    }
  }, [pathname]);

  return null;
}
