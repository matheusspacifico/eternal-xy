"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

const THEME_KEY = "eternal-x-theme";
/** The page's ground in each theme. The browser's own bar takes on the same colour. */
const GROUND: Record<Theme, string> = { light: "#e9eef3", dark: "#0e1722" };
const SYSTEM_IS_DARK = "(prefers-color-scheme: dark)";

function subscribe(listener: () => void) {
  const media = matchMedia(SYSTEM_IS_DARK);
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  media.addEventListener("change", listener);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", listener);
  };
}

const systemTheme = (): Theme => (matchMedia(SYSTEM_IS_DARK).matches ? "dark" : "light");
/** Not set while the site follows the system. */
const chosenTheme = () => document.documentElement.dataset.theme as Theme | undefined;

/** Runs before first paint so a saved theme never flashes the other one, in the page or the bar. */
const script = `try{var t=localStorage.getItem("${THEME_KEY}"),c=${JSON.stringify(GROUND)}[t];if(c){document.documentElement.dataset.theme=t;document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){if(m.content===c){m.media="";m.content=c}else m.remove()})}}catch(e){}`;

/** Goes in the layout's head. A viewport export can't tell which theme you chose. */
export function ThemeHead() {
  const chosen = useSyncExternalStore(subscribe, chosenTheme, () => undefined);
  return (
    <>
      {(["light", "dark"] as const).map((theme) => (
        <meta
          // A new tag for every choice, so that the browser is sure to look at it again.
          key={`${theme} ${chosen}`}
          name="theme-color"
          media={chosen ? undefined : `(prefers-color-scheme: ${theme})`}
          content={GROUND[chosen ?? theme]}
        />
      ))}
      <script dangerouslySetInnerHTML={{ __html: script }} />
    </>
  );
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribe,
    () => chosenTheme() ?? systemTheme(),
    () => "light",
  );
  const dark = theme === "dark";

  const toggle = () => {
    const next = dark ? "light" : "dark";
    // Choosing what the system has anyway means going back to following it.
    const follow = next === systemTheme();
    if (follow) delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
    try {
      if (follow) localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {
      // Without storage the choice still holds until the page is reloaded.
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="grid size-10 shrink-0 place-items-center rounded-md hover:bg-sunken"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-5 fill-none stroke-current stroke-2"
      >
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4.5" />
            <path
              strokeLinecap="round"
              d="M12 2v2.5M12 19.500V22M2 12h2.500M19.500 12H22M4.900 4.900l1.800 1.800M17.300 17.300l1.800 1.800M4.900 19.100l1.800-1.800M17.300 6.700l1.800-1.800"
            />
          </>
        ) : (
          <path
            strokeLinejoin="round"
            d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z"
          />
        )}
      </svg>
    </button>
  );
}
