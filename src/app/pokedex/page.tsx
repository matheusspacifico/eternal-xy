import type { Metadata } from "next";
import { PokedexBrowser, type PokedexEntry } from "@/components/pokedex/pokedex-browser";
import { baseSpecies } from "@/lib/data";
import { firstChapter } from "@/lib/data/availability";
import { storyBattles } from "@/lib/data/story-battles";
import { POSTGAME } from "@/lib/game/chapters";

export const metadata: Metadata = {
  title: "Pokédex",
  description:
    "All 721 Pokémon in Eternal X, filtered by type, stats and the point in the story where you can have them.",
};

export default function PokedexPage() {
  const entries: PokedexEntry[] = baseSpecies.map(({ id, num, name, sprite, types, stats }) => {
    const chapter = firstChapter(id);
    return {
      id,
      num,
      name,
      sprite,
      types,
      stats,
      chapter: chapter === null || chapter >= POSTGAME ? null : chapter,
    };
  });

  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Pokédex</h1>
      <p className="mt-3 mb-6 max-w-2xl text-lg">
        All 721 Pokémon can be caught, evolved or hatched before or after the credits. Filter by
        chapter to see what could be on your team right now.
      </p>
      <PokedexBrowser entries={entries} battles={storyBattles} />
    </>
  );
}
