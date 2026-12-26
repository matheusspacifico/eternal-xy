"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { dropAnchor } from "@/lib/anchor";
import { focusPlace, isShown } from "@/lib/focus";

const isTyping = (element: Element) =>
  element.matches("input, textarea, select") && isShown(element);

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
    const onClick = ({ target, ctrlKey, metaKey, shiftKey }: MouseEvent) => {
      const link = (target as Element).closest("a");
      // With one of these keys the link opens elsewhere and this page stays.
      if (!link || ctrlKey || metaKey || shiftKey) return;
      const { pathname } = window.location;
      lastFocused.current.set(pathname, new WeakRef(link));
      if (link.pathname !== pathname) dropAnchor();
    };
    window.addEventListener("popstate", onPopState);
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("click", onClick, true);
    };
  }, []);

  // A layout effect runs before the browser drops the focus of the page that goes away, unless the
  // next page was still in the document. The link you pressed is noted above for that case.
  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    const focused = document.activeElement as HTMLElement;
    if (focused !== document.body) lastFocused.current.set(shown.current, new WeakRef(focused));
    const returning = returningTo.current === pathname;
    shown.current = pathname;
    returningTo.current = null;

    // A page that forwards itself while it loads isn't something you did.
    if (isTyping(focused) || navigator.userActivation?.hasBeenActive === false) return;

    const link = returning && lastFocused.current.get(pathname)?.deref();
    if (link && isShown(link)) {
      link.focus({ preventScroll: true });
    } else {
      const target = document.getElementById(window.location.hash.slice(1));
      focusPlace(target ?? document.getElementById("main")!);
    }
  }, [pathname]);

  return null;
}
