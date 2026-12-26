/** Battle rules people often carry over from other generations and get wrong in X and Y. */
export const GEN6_RULES: { title: string; detail: string }[] = [
  {
    title: "Steel lost two resistances",
    detail: "Ghost and Dark moves do normal damage to Steel types since Gen 6.",
  },
  {
    title: "Freeze-Dry beats Water",
    detail:
      "The Ice move does double damage to Water types instead of half. In this hack it is TM79, and some bosses use it.",
  },
  {
    title: "Types that shrug off status",
    detail:
      "Electric types can't be paralyzed, Grass types ignore powders and Spore, Fire types can't be burned, and Ghost types can always switch out.",
  },
  {
    title: "Prankster works on everyone",
    detail: "Dark types only became immune to it in Gen 7.",
  },
  {
    title: "Gale Wings works at any HP",
    detail: "Talonflame's Flying moves go first even when it is hurt. Watch for it at Malva's.",
  },
  {
    title: "Paralysis and burns are harsher",
    detail:
      "Paralysis cuts Speed to a quarter, not half, and a burn takes an eighth of max HP each turn.",
  },
  {
    title: "Confusion is a coin flip",
    detail: "A confused Pokémon hits itself half the time, up from a third in newer games.",
  },
  {
    title: "Mega Speed kicks in a turn late",
    detail: "On the turn a Pokémon Mega Evolves, turn order still uses its old Speed.",
  },
];
