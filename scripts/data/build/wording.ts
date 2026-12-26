/** Turns the reference data's battle-simulator shorthand into words a player uses. */
const REPLACEMENTS: [RegExp, string][] = [
  [/\bPokemon\b/g, "Pokémon"],
  [/\bPkmn\b/g, "Pokémon"],
  [/\bis hit super effectively\b/g, "takes a super-effective hit"],
  [/\bsuper ?effective\b/g, "super-effective"],
  [/\bSuper ?effective\b/g, "Super-effective"],
  // "the foe(s) Sp. Atk" → "the target's Sp. Atk"
  [/\b(?:the )?foe\(s\)(?= (?:Attack|Defense|Sp\.|Speed|accuracy|evasi|Berry))/g, "the target's"],
  [/\bHits foe\(s\)/g, "Hits adjacent opponents"],
  [/\b(?:the )?foe\(s\)/g, "the target"],
  [/\bfoes\b/g, "opponents"],
  [/\ba foe\b/g, "an opponent"],
  [/\bfoe\b/g, "opponent"],
  [/\bOHKOs the target\b/g, "Knocks the target out in one hit"],
  [/\bOHKO move(s?)\b/g, "one-hit knockout move$1"],
  [/\bOHKO\b/g, "one-hit knockout moves"],
  [/\bwould KO it\b/g, "would knock it out"],
  [/\bis KOed with\b/g, "is knocked out by"],
  [/\bimmune to bullet moves\b/g, "immune to ball and bomb moves"],
  [/\bacc\/eva\b/g, "accuracy or evasion"],
  [/\bHigh crit(?: ratio)?\./g, "High critical hit ratio."],
  [/ in its priority bracket\b/g, " among moves of the same priority"],
  [/\bchance lower adjacent Pokémon Speed\b/g, "chance to lower the Speed of adjacent Pokémon"],
  [/\bnon-volatile status(?: condition(s?))?\b/g, "status condition$1"],
  [/\bcannot be statused\b/g, "can't get a status condition"],
  [/\bis statused\b/g, "has a status condition"],
  [/-1 Spe, \+1 Atk, \+1 Def\b/g, "-1 Speed, +1 Attack, +1 Defense"],
  [
    /^\+1 SpD, user's Electric move next turn 2[x×] power\./g,
    "Raises the user's Sp. Def by 1. Its Electric move does double damage next turn.",
  ],
  [
    /\bLowers Def, SpD by 1; raises Atk, SpA, Spe by 2\./g,
    "Lowers Defense and Sp. Def by 1, raises Attack, Sp. Atk and Speed by 2.",
  ],
  [/\braises SpA, SpD, Spe by 2 turn 2\./g, "raises Sp. Atk, Sp. Def and Speed by 2 on turn 2."],
  [/\bRock: 1\.5(x|×) SpD\./g, "Rock types get 1.5$1 Sp. Def."],
  [
    /^5 turns\. Can't status,-Dragon power vs grounded\./g,
    "For 5 turns, Pokémon on the ground can't get a status condition and take half damage from Dragon moves.",
  ],
  [/^ \+ 20 power for each\b/g, "20 power, and 20 more for each"],
  [/^No competitive use\.$/g, "Does nothing in battle."],
];

/** What these do outside battle, which the battle-focused reference data leaves out. */
export const FIELD_ABILITIES: Record<string, string> = {
  "honey-gather": "If it holds nothing, it may pick up Honey after a battle.",
  pickup: "If it holds nothing, it may pick up an item after a battle.",
  "run-away": "It can always run from wild Pokémon.",
};

export function plainWords(text: string): string {
  return REPLACEMENTS.reduce((result, [pattern, words]) => result.replace(pattern, words), text);
}
