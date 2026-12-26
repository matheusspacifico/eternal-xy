import type { Metadata } from "next";
import { BattleView } from "@/components/battle/battle-view";
import { VariantPicker } from "@/components/battle/variant-picker";
import { MissingPage } from "@/components/missing-page";
import { battles, findBattle } from "@/lib/data";

type Props = PageProps<"/battles/[id]">;

/** Every page is built ahead, so a link can wait for the real one instead of showing a placeholder. */
export const instant = false;

export const generateStaticParams = () => battles.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const battle = findBattle((await params).id);
  if (!battle) return {};
  return {
    title: `${battle.name}, ${battle.place}`,
    description: `The full team for ${battle.name} at ${battle.place} in Eternal X, with every weakness and the attacking types to bring.`,
  };
}

export default async function BattlePage({ params }: Props) {
  const battle = findBattle((await params).id);
  if (!battle) return <MissingPage />;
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
