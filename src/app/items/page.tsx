import type { Metadata } from "next";
import { ItemBrowser, type Holder, type ItemEntry } from "@/components/items/item-browser";
import { ShopList } from "@/components/items/shop-list";
import { baseSpecies, battles, wildLocations } from "@/lib/data";
import { items } from "@/lib/data/items";
import { storyBattles } from "@/lib/data/story-battles";

export const metadata: Metadata = {
  title: "Items",
  description:
    "Where to get every Mega Stone, TM, evolution item and held item in Eternal X, with prices and wild holders.",
};

function findHolders(itemId: string): Holder[] {
  return baseSpecies
    .flatMap(({ id, name, heldItems }) => {
      const held = heldItems.find(({ item }) => item === itemId);
      const first = wildLocations(id)[0];
      if (!held || !first) return [];
      return [{ id, name, rate: held.rate, area: first.area.name, chapter: first.chapter }];
    })
    .sort((a, b) => a.chapter - b.chapter || b.rate - a.rate);
}

const heldByTrainers = new Set(
  battles.flatMap(({ variants }) => variants.flatMap(({ party }) => party.map(({ item }) => item))),
);

export default function ItemsPage() {
  const entries: ItemEntry[] = items.map((item) => ({
    ...item,
    holders: findHolders(item.id),
    trainerHasIt: heldByTrainers.has(item.id),
  }));
  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Items</h1>
      <p className="mt-3 mb-6 max-w-2xl text-lg">
        Where to get everything worth having. The hack put most Mega Stones and dozens of TMs in
        shops, and made wild Pokémon carry items far more often.
      </p>
      <ShopList />
      <ItemBrowser items={entries} battles={storyBattles} />
    </>
  );
}
