import type { BattleVariant, Rival, Starter } from "@/lib/game/model";

/** The two choices from the start of the game that decide some teams; null until you tell the guide. */
export interface Choices {
  rival: Rival | null;
  starter: Starter | null;
}

type Version = Pick<BattleVariant, "rival" | "starter">;

/**
 * The version of a team you will meet. A choice you haven't made yet counts as Calem or Chespin,
 * each on its own, and is listed in `open` when this team really depends on it.
 */
export function chooseVariant<V extends Version>(
  variants: V[],
  { rival, starter }: Choices,
): { variant: V; open: (keyof Choices)[] } {
  const variant =
    variants.find(
      (v) =>
        (!v.rival || v.rival === (rival ?? "calem")) &&
        (!v.starter || v.starter === (starter ?? "chespin")),
    ) ?? variants[0]!;
  const open: (keyof Choices)[] = [];
  if (variant.rival && !rival) open.push("rival");
  if (variant.starter && !starter) open.push("starter");
  return { variant, open };
}

/** What to say in place of a team while a choice behind it is open. */
export function explainChoices({ rival }: Version): string {
  return `The team depends on your starter${rival ? " and your rival" : ""}.`;
}
