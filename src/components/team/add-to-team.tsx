"use client";

import Link from "next/link";
import { TEAM_SIZE, updateGuide, useGuide } from "@/lib/store/guide-store";

export function AddToTeam({ speciesId, name }: { speciesId: string; name: string }) {
  const { state, ready } = useGuide();
  const onTeam = state.team.some((member) => member.species === speciesId);
  const full = state.team.length >= TEAM_SIZE;

  if (onTeam || (ready && full)) {
    return (
      <Link
        href="/team"
        className="inline-flex min-h-10 items-center rounded-md bg-panel px-3 font-bold ring-2 ring-line ring-inset hover:ring-link"
      >
        {onTeam ? "On your team" : "Your team is full"}
      </Link>
    );
  }

  return (
    <button
      type="button"
      disabled={!ready}
      onClick={() =>
        updateGuide((guide) => ({
          ...guide,
          team: [...guide.team, { species: speciesId, ability: null, item: null, moves: [] }],
        }))
      }
      className="inline-flex min-h-10 items-center rounded-md bg-ink px-3 font-bold text-ground hover:opacity-90"
    >
      Add to my team
      <span className="sr-only">: {name}</span>
    </button>
  );
}
