import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BattleView } from "@/components/battle/battle-view";
import { PageLoading } from "@/components/page-loading";
import { battles, findBattle } from "@/lib/data";

type Props = PageProps<"/battles/[id]/[variant]">;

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

export default function BattleVariantPage({ params }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <BattleVariantById params={params} />
    </Suspense>
  );
}

async function BattleVariantById({ params }: Pick<Props, "params">) {
  const { id, variant: variantId } = await params;
  const battle = findBattle(id);
  const variant = battle?.variants.find((v) => v.id === variantId);
  if (!battle || !variant) notFound();
  return <BattleView battle={battle} variant={variant} />;
}
