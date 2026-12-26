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

/** Marks everything before a battle as won, for when you start using the guide mid-game. */
export function beatenBefore(battles: StoryBattle[], id: string): string[] {
  const index = battles.findIndex((battle) => battle.id === id);
  return battles.slice(0, Math.max(0, index)).map((battle) => battle.id);
}
