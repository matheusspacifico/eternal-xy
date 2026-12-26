import type { Metadata } from "next";
import { MoveBrowser, type MoveEntry } from "@/components/moves/move-browser";
import { machineByMove, moves } from "@/lib/data";

export const metadata: Metadata = {
  title: "Moves",
  description: "Every move in Eternal X, with its power, its effect, and who learns it.",
};

export default function MovesPage() {
  const entries: MoveEntry[] = moves.map(
    ({ id, name, type, category, power, accuracy, pp, effect }) => ({
      id,
      name,
      type,
      category,
      power,
      accuracy,
      pp,
      effect,
      machine: machineByMove.get(id)?.toUpperCase() ?? null,
    }),
  );
  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Moves</h1>
      <p className="mt-3 mb-6 max-w-2xl text-lg">
        Moves work exactly as in the original X and Y. What the hack changed is who learns them, and
        seven of the TMs.
      </p>
      <MoveBrowser moves={entries} />
    </>
  );
}
