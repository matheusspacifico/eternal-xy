"use client";

import { useSyncExternalStore } from "react";
import { focusPlace } from "@/lib/focus";

/** The part of the page the address points to: "life-orb" on /items#life-orb. */
export function useAnchor(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1),
    () => "",
  );
}

function subscribe(listener: () => void) {
  // The router changes the address without a hashchange. Older browsers don't have this event.
  const { navigation } = window as { navigation?: EventTarget };
  window.addEventListener("hashchange", listener);
  navigation?.addEventListener("currententrychange", listener);
  return () => {
    window.removeEventListener("hashchange", listener);
    navigation?.removeEventListener("currententrychange", listener);
  };
}

/** On the way back Chrome goes to the anchor in an address, not to where you were reading. */
export function dropAnchor() {
  const { hash, pathname } = window.location;
  if (hash) window.history.replaceState(window.history.state, "", pathname);
}

/**
 * Goes to a part of the open page, or to its top, and takes focus along. The router does nothing
 * when that is already the address, and never tells the page when only the anchor changes.
 */
export function goToAnchor(id = "") {
  const { pathname, hash } = window.location;
  if (hash.slice(1) !== id) window.history.pushState(null, "", id ? `#${id}` : pathname);
  window.dispatchEvent(new HashChangeEvent("hashchange"));

  const target = document.getElementById(id);
  if (target) target.scrollIntoView();
  else window.scrollTo(0, 0);
  focusPlace(target ?? document.getElementById("main")!);
}
