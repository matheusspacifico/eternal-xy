"use client";

import { useSyncExternalStore } from "react";

/** The part of the page the address points to: "life-orb" on /items#life-orb. */
export function useAnchor(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1),
    () => "",
  );
}

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

/**
 * Goes to a part of the open page, or to its top. The router does nothing when that is already the
 * address, and never tells the page when only the anchor changes.
 */
export function goToAnchor(id = "") {
  const { pathname, hash } = window.location;
  if (hash.slice(1) !== id) window.history.pushState(null, "", id ? `#${id}` : pathname);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  if (id) document.getElementById(id)?.scrollIntoView();
  else window.scrollTo(0, 0);
}
