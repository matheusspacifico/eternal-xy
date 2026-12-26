# Eternal X Guide

A web guide for [Pokémon Eternal X](https://www.pokecommunity.com/threads/pok%C3%A9mon-eternal-x-wilting-y-version-2-67-released.362505/), Buffel Saft's difficulty hack of Pokémon X. It covers the **Legal version, 2.67**, in the order you play it.

**Live at [eternal-xy.vercel.app](https://eternal-xy.vercel.app)**

![The journey page: the story drawn as a road, with signs for places and faces for battles](docs/journey.png)

## What it does

- **Journey.** The whole story as one road: what to catch, what to pick up, and who fights you next. Tick battles off and the guide keeps your place.
- **Battles.** Every boss with its full team, weaknesses, and the types to bring, counting abilities, held items, and Mega Evolutions. It also suggests Pokémon you could already have that beat them. Rival teams follow your starter.
- **Areas.** Encounter rates, levels, held items, and hordes for all 37 areas, plus gifts, trades, and items found there.
- **Pokédex.** All 721 Pokémon, filtered by the point in the story where you can have them.
- **Types.** The Gen 6 chart, with calculators for what beats a typing and what a moveset covers.
- **My team.** Your party against any boss, one matchup at a time.
- **Items, moves, notes.** Where to get every Mega Stone and TM, who learns each move, known bugs, and what the creator's documents get wrong.

Progress lives in your browser. There are no accounts and no tracking.

![Viola's page: attacking types compared across the team, what to watch for, and what they hit back with](docs/battle.png)

## Where the data comes from

The guide started from the PDFs the hack's creator published. They contain typos, so the numbers come from the hack's own data files instead, and the site points out each place where the two disagree.

| Folder            | What is in it                                                                            |
| ----------------- | ---------------------------------------------------------------------------------------- |
| `data/extracted/` | The PDFs and game files as JSON, unchanged in meaning                                    |
| `data/curated/`   | Hand-checked facts neither of them has: story order, item locations, one-time encounters |
| `data/reference/` | A pinned snapshot of vanilla data from PokéAPI                                           |
| `src/data/`       | All of the above joined and validated. This is what the site reads                       |

The build fails if a name doesn't resolve, a Pokémon's stats stop matching Gen 6, a gift isn't in the game's own tables, or the journey skips an area.

### Rebuilding it

The creator's files are not redistributed here. To rebuild from scratch:

1. Put the eight documents from the creator's Google Drive in `sources/` and run `pnpm data:docs`.
2. Decode the game files from the hack's release:
   `pnpm data:game "<release>/Game Files/Legal version/luma/titles/0004000000055D00"`
3. Run `pnpm data`, then `pnpm assets` for the images.

After editing anything in `data/curated/`, `pnpm data` is enough, and it needs none of the creator's files. It takes a minute or two, because it plays out every possible matchup.

## Development

You need Node 24 and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # type chart, matchup rules, data integrity
pnpm lint
pnpm typecheck
pnpm build
```

It is a [Next.js](https://nextjs.org) app in which every page is prerendered. Game rules live in `src/lib/game/` as plain functions with no framework code, and the data pipeline in `scripts/` shares them.

## Credits

- **Pokémon Eternal X and Wilting Y**, and the documents this guide is built on, are by [Buffel Saft](https://www.pokecommunity.com/members/buffel-saft.423032/). The area screenshots and trainer art come from those documents.
- **Game data:** [@pkmn/dex](https://github.com/pkmn/ps) and [PokéAPI](https://pokeapi.co). Damage estimates use [@smogon/calc](https://github.com/smogon/damage-calc).
- **Sprites, artwork, and item icons:** [PokéAPI/sprites](https://github.com/PokeAPI/sprites).
- **Type icons:** [partywhale/pokemon-type-icons](https://github.com/partywhale/pokemon-type-icons), MIT.
- **Typeface:** Faune, by Alice Savoie for the CNAP and the Imprimerie nationale, CC BY-ND 4.0.

This is an unofficial fan project, not affiliated with Nintendo, Game Freak, Creatures Inc., or The Pokémon Company, who own Pokémon and its images. The [MIT license](LICENSE) covers the code only.
