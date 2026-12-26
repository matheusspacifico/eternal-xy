import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BattleView } from "@/components/battle/battle-view";
import { VariantPicker } from "@/components/battle/variant-picker";
import { PageLoading } from "@/components/page-loading";
import { battles, findBattle } from "@/lib/data";

type Props = PageProps<"/battles/[id]">;

export const generateStaticParams = () => battles.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const battle = findBattle((await params).id);
  if (!battle) return {};
  return {
    title: `${battle.name}, ${battle.place}`,
    description: `The full team for ${battle.name} at ${battle.place} in Eternal X, with every weakness and the attacking types to bring.`,
  };
}

export default function BattlePage({ params }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <BattleById params={params} />
    </Suspense>
  );
}

async function BattleById({ params }: Pick<Props, "params">) {
  const battle = findBattle((await params).id);
  if (!battle) notFound();
  const variant = battle.variants[0]!;
  return (
    <>
      {battle.variants.length > 1 && (
        <div hidden>
          <VariantPicker battleId={battle.id} current={variant} forward />
        </div>
      )}
      <BattleView battle={battle} variant={variant} />
    </>
  );
}
