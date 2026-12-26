/** What an evolution asks for, read back from its description so there is one source of truth. */
export type EvolutionNeed =
  | { kind: "level"; level: number }
  | { kind: "item"; name: string }
  | { kind: "move"; id: string }
  | { kind: "route-13" }
  | { kind: "nothing" };

export function evolutionNeed(method: string): EvolutionNeed {
  const level = /^Level (\d+)/.exec(method);
  if (level) return { kind: "level", level: Number(level[1]) };

  const item = /(?:Use|holding) an? (.+?)(?: during| at| \(|$)/.exec(method);
  if (item) return { kind: "item", name: item[1]! };

  // "knowing a Fairy move" is a condition any trainer can meet; a named move is not.
  const move = /knowing ([A-Z][A-Za-z ]+)$/.exec(method);
  if (move) return { kind: "move", id: move[1]!.toLowerCase().replaceAll(" ", "-") };

  return method.includes("Route 13") ? { kind: "route-13" } : { kind: "nothing" };
}
