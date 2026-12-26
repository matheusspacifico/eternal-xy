import { parseState, type GuideState } from "./guide-store";

const PREFIX = "#save=";

/** Packs the save into the part of a link that browsers never send to the server. */
export function toSaveLink(origin: string, state: GuideState): string {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  const encoded = btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  return `${origin}/${PREFIX}${encoded}`;
}

/** Reads a save back out of a link, or returns null when there is none or it is damaged. */
export function readSaveLink(hash: string): GuideState | null {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    const binary = atob(hash.slice(PREFIX.length).replaceAll("-", "+").replaceAll("_", "/"));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    JSON.parse(json); // parseState turns nonsense into an empty save; a broken link should not.
    return parseState(json);
  } catch {
    return null;
  }
}
