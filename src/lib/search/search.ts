import type { TypeName } from "../game/type-chart.ts";

export type SearchKind = "Pokémon" | "Area" | "Battle" | "Move" | "Item";

export interface SearchEntry {
  kind: SearchKind;
  name: string;
  href: string;
  detail?: string;
  /** Other words that find it. They are never shown, and count for less than the name. */
  terms?: string;
  types?: TypeName[];
  sprite?: number;
}

/** Leaves out what people type differently: "Flabébé" is flabebe, "TM01" and "tm 1" are the same. */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’.]/g, "")
    .toLowerCase()
    .replace(/\d+/g, (number) => ` ${Number(number) || ""} `)
    .replace(/[^a-z0-9♀♂]+/g, " ")
    .trim();
}

/** Whether the typed text is part of a name. A number has to be whole: "tm 1" is not TM10. */
export function isPartOf(query: string, name: string): boolean {
  return /\d$/.test(query) ? ` ${name} `.includes(` ${query} `) : name.includes(query);
}

/** Ties go to whatever people look up most in the middle of a playthrough. */
const KIND_ORDER: SearchKind[] = ["Pokémon", "Area", "Battle", "Move", "Item"];

const NEAR_MISS = 15;
const BY_TERMS = 20;
/** Signs on the journey mention trainers and items in passing, so they come after both. */
const BY_SIGN = 18;

/** 0 means no match. */
export function score(query: string, name: string): number {
  if (!query) return 0;
  if (name === query) return 100;
  if (/\d$/.test(query) && isPartOf(query, name)) return 90;
  if (name.startsWith(query)) return 80;
  if (name.split(" ").some((word) => word.startsWith(query))) return 60;
  if (name.includes(query)) return 40;
  // Every typed word starts some word of the name, in any order: "x charizard".
  const words = name.split(" ");
  if (query.split(" ").every((part) => words.some((word) => word.startsWith(part)))) return 50;
  // Another number is another thing, not a typo.
  const hasItsNumbers = (query.match(/\d+/g) ?? []).every((number) => isPartOf(number, name));
  return query.length >= 4 && hasItsNumbers && isNearMiss(query, name) ? NEAR_MISS : 0;
}

/** Forgives one wrong, missing, extra or swapped letter: "gyrados", "sceptlie". */
function isNearMiss(query: string, name: string): boolean {
  return name
    .split(" ")
    .concat(name)
    .some((word) => {
      const target = word.slice(0, query.length + 1);
      return [target, target.slice(0, -1), target.slice(0, -2)].some(
        (candidate) => candidate.length >= 3 && withinOneEdit(query, candidate),
      );
    });
}

function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const restA = a.slice(i);
  const restB = b.slice(i);
  return (
    restA.slice(1) === restB.slice(1) ||
    restA.slice(1) === restB ||
    restA === restB.slice(1) ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

/** What the extra terms find comes after every name, but before a name that takes a typo. */
function rate(query: string, { kind, name, terms }: SearchEntry): number {
  const byName = score(query, normalize(name));
  if (!terms || byName > NEAR_MISS) return byName;
  if (score(query, normalize(`${name} ${terms}`)) <= NEAR_MISS) return byName;
  return kind === "Area" ? BY_SIGN : BY_TERMS;
}

export function search(entries: SearchEntry[], rawQuery: string, limit = 30): SearchEntry[] {
  const query = normalize(rawQuery);
  return entries
    .map((entry) => ({ entry, points: rate(query, entry) }))
    .filter(({ points }) => points > 0)
    .sort(
      (a, b) =>
        b.points - a.points ||
        KIND_ORDER.indexOf(a.entry.kind) - KIND_ORDER.indexOf(b.entry.kind) ||
        // Battles found by their place, and signs, stay in story order.
        (a.points === BY_TERMS || a.points === BY_SIGN
          ? 0
          : a.entry.name.length - b.entry.name.length ||
            a.entry.name.localeCompare(b.entry.name, "en")),
    )
    .slice(0, limit)
    .map(({ entry }) => entry);
}
