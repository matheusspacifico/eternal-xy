/** Works out where you are in the story from the battles you have ticked off. */

export interface StoryBattle {
  id: string;
  chapter: number;
  /** Optional battles never hold you up. */
  optional: boolean;
}

export interface Position {
  /** The first battle you haven't won, or null once they are all done. */
  next: string | null;
  chapter: number;
}

export function findPosition(battles: StoryBattle[], beaten: string[]): Position {
  const won = new Set(beaten);
  const next = battles.find((battle) => !battle.optional && !won.has(battle.id));
  return next
    ? { next: next.id, chapter: next.chapter }
    : { next: null, chapter: Math.max(...battles.map((battle) => battle.chapter)) };
}

function addWin(beaten: string[], id: string, implies: string[]): string[] {
  return [...new Set([...beaten, ...implies, id])];
}

/** Adds a win and everything it implies, or takes back just that win. */
export function toggleWin(beaten: string[], id: string, implies: string[]): string[] {
  return beaten.includes(id) ? beaten.filter((other) => other !== id) : addWin(beaten, id, implies);
}

/** What one press of a battle's button did to the list of wins. */
export interface Press {
  id: string;
  before: string[];
  after: string[];
  /** How many earlier battles it marked along with this one. */
  alsoMarked: number;
}

/** Whether `press` was on this battle and nothing has changed the list since. */
export function canTakeBack(press: Press | null, id: string, beaten: string[]): press is Press {
  return press?.id === id && press.after === beaten;
}

/** Toggles a win. Straight after `last`, it puts back exactly what was there before that. */
export function pressBattle(
  beaten: string[],
  id: string,
  implies: string[],
  last: Press | null,
): Press {
  const after = canTakeBack(last, id, beaten) ? last.before : toggleWin(beaten, id, implies);
  const alsoMarked = after.includes(id) ? after.length - beaten.length - 1 : 0;
  return { id, before: beaten, after, alsoMarked };
}

/**
 * Your wins once `last` is the last battle of the journey you won, or none of them if it is empty.
 * Only later battles of the journey are taken back: optional wins before it and everything outside
 * the journey stay.
 */
export function winUpTo(
  beaten: string[],
  journey: { id: string; implies: string[] }[],
  last: string,
): string[] {
  const reached = journey.findIndex(({ id }) => id === last);
  const later = new Set(journey.slice(reached + 1).map(({ id }) => id));
  const kept = beaten.filter((id) => !later.has(id));
  const target = journey[reached];
  return target ? addWin(kept, target.id, target.implies) : kept;
}
