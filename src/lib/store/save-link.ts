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

export function isSaveLink(hash: string): boolean {
  return hash.startsWith(PREFIX);
}

/** Reads a save back out of a link, or returns null when there is none or part of it is missing. */
export function readSaveLink(hash: string): GuideState | null {
  if (!isSaveLink(hash)) return null;
  // Chat apps can stick a full stop or a bracket to the end; an encoded save ends in neither.
  const encoded = /^[\w-]*[a-z0-9]/i.exec(hash.slice(PREFIX.length))?.[0] ?? "";
  try {
    const binary = atob(encoded.replaceAll("-", "+").replaceAll("_", "/"));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    JSON.parse(json); // parseState turns nonsense into an empty save; a broken link should not.
    return parseState(json);
  } catch {
    return null;
  }
}
