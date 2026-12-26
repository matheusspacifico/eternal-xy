import type { Metadata } from "next";
import { BattleView } from "@/components/battle/battle-view";
import { MissingPage } from "@/components/missing-page";
import { battles, findBattle } from "@/lib/data";

type Props = PageProps<"/battles/[id]/[variant]">;

/** Every page is built ahead, so a link can wait for the real one instead of showing a placeholder. */
export const instant = false;

export const generateStaticParams = () =>
  battles
    .filter((battle) => battle.variants.length > 1)
    .flatMap((battle) =>
      battle.variants.map((variant) => ({ id: battle.id, variant: variant.id })),
    );

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const battle = findBattle((await params).id);
  return battle ? { title: `${battle.name}, ${battle.place}` } : {};
}

export default async function BattleVariantPage({ params }: Props) {
  const { id, variant: variantId } = await params;
  const battle = findBattle(id);
  const variant = battle?.variants.find((v) => v.id === variantId);
  if (!battle || !variant) return <MissingPage />;
  return <BattleView battle={battle} variant={variant} />;
}
