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
];

export function plainWords(text: string): string {
  return REPLACEMENTS.reduce((result, [pattern, words]) => result.replace(pattern, words), text);
}
