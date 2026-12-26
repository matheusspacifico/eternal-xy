"use client";

import { useState } from "react";
import { TypeChip, TypeIcon, typeStyle } from "@/components/type-chip";
import { cn } from "@/lib/cn";
import { describeMultiplier, formatMultiplier, heatStyle } from "@/lib/game/multiplier";
import { TYPES, typeMultiplier, type TypeName } from "@/lib/game/type-chart";

interface Cell {
  attacking: TypeName;
  defending: TypeName;
}

/** The whole 18 by 18 chart. Pointing at a cell spells it out in words. */
export function TypeMatrix() {
  const [cell, setCell] = useState<Cell | null>(null);

  const read = (event: React.PointerEvent) => {
    const { attacking, defending } =
      (event.target as HTMLElement).closest<HTMLElement>("[data-attacking]")?.dataset ?? {};
    setCell(attacking && defending ? ({ attacking, defending } as Cell) : null);
  };

  return (
    <div>
      <p aria-hidden="true" className="mb-2 min-h-6">
        {cell ? (
          <>
            <b>{cell.attacking}</b> moves do{" "}
            {describeMultiplier(typeMultiplier(cell.attacking, cell.defending))} to{" "}
            <b>{cell.defending}</b> types.
          </>
        ) : (
          <span className="text-muted">
            Rows attack, columns defend. Empty cells are normal damage.
          </span>
        )}
      </p>
      {/* "relative" keeps the screen-reader labels inside the scroll area. */}
      <div className="relative overflow-x-auto rounded-xl bg-panel p-2 sm:p-3">
        <table
          onPointerOver={read}
          onPointerLeave={() => setCell(null)}
          className="tnum mx-auto border-separate border-spacing-0.5 text-sm"
        >
          <caption className="sr-only">
            Damage multiplier of each attacking type, in rows, against each defending type, in
            columns
          </caption>
          <thead>
            <tr>
              <td className="sticky left-0 z-10 bg-panel" />
              {TYPES.map((type) => (
                <th key={type} scope="col" className="p-0 align-bottom">
                  <span
                    style={typeStyle(type)}
                    className={cn(
                      "flex h-24 w-9 items-center justify-between rounded-t-md px-1 py-2 [writing-mode:sideways-lr]",
                      cell?.defending === type && "ring-3 ring-ink",
                    )}
                  >
                    <TypeIcon type={type} className="size-4" />
                    {type}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TYPES.map((attacking) => (
              <tr key={attacking}>
                <th scope="row" className="sticky left-0 z-10 bg-panel pr-1 text-left">
                  <TypeChip
                    type={attacking}
                    size="sm"
                    className={cn("w-24", cell?.attacking === attacking && "ring-3 ring-ink")}
                  />
                </th>
                {TYPES.map((defending) => {
                  const value = typeMultiplier(attacking, defending);
                  const inLine = cell?.attacking === attacking || cell?.defending === defending;
                  return (
                    <td
                      key={defending}
                      data-attacking={attacking}
                      data-defending={defending}
                      style={heatStyle(value)}
                      className={cn(
                        "size-9 rounded-[0.2em] p-0 text-center font-bold",
                        value === 1 && (inLine ? "bg-sunken" : "bg-ground/50"),
                      )}
                    >
                      {value === 1 ? (
                        <span className="sr-only">1×</span>
                      ) : (
                        formatMultiplier(value).replace("×", "")
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
