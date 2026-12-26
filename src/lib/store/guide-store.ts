"use client";

import { useSyncExternalStore } from "react";
import type { Rival, Starter } from "@/lib/game/model";

export interface TeamMember {
  species: string;
  ability: string | null;
  item: string | null;
  moves: string[];
}

export interface GuideState {
  /** Ids of battles won. Everything about "where am I" is worked out from these. */
  beaten: string[];
  /** Ids of species caught. */
  caught: string[];
  team: TeamMember[];
  /** Who your rival is and what you started with, which decide your rival's team. */
  rival: Rival | null;
  starter: Starter | null;
}

const STORAGE_KEY = "eternal-x-guide";
const EMPTY: GuideState = { beaten: [], caught: [], team: [], rival: null, starter: null };
export const TEAM_SIZE = 6;

const listeners = new Set<() => void>();
let cached: { raw: string | null; state: GuideState } = { raw: null, state: EMPTY };

function getSnapshot(): GuideState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage is blocked (private mode, strict settings): progress lasts for this visit only.
    return cached.state;
  }
  if (raw !== cached.raw) cached = { raw, state: parseState(raw) };
  return cached.state;
}

/** Accepts anything and keeps only what is well formed, so an old or edited save can't break the page. */
export function parseState(raw: string | null): GuideState {
  if (!raw) return EMPTY;
  try {
    const value = JSON.parse(raw) as Partial<Record<keyof GuideState, unknown>>;
    return {
      beaten: strings(value.beaten),
      caught: strings(value.caught),
      team: (Array.isArray(value.team) ? value.team : [])
        .filter((member) => typeof member?.species === "string")
        .slice(0, TEAM_SIZE)
        .map((member) => ({
          species: member.species,
          ability: typeof member.ability === "string" ? member.ability : null,
          item: typeof member.item === "string" ? member.item : null,
          moves: strings(member.moves).slice(0, 4),
        })),
      rival: oneOf(value.rival, ["calem", "serena"]),
      starter: oneOf(value.starter, ["chespin", "fennekin", "froakie"]),
    };
  } catch {
    return EMPTY;
  }
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : [];
}

function oneOf<T extends string>(value: unknown, allowed: T[]): T | null {
  return allowed.find((option) => option === value) ?? null;
}

export function updateGuide(change: (state: GuideState) => GuideState) {
  const state = change(getSnapshot());
  const raw = JSON.stringify(state);
  try {
    localStorage.setItem(STORAGE_KEY, raw);
    cached = { raw, state };
  } catch {
    // Storage is full or blocked. Keeping the old text here stops getSnapshot from loading the old
    // save over this change, which then lasts for this visit.
    cached = { raw: cached.raw, state };
  }
  for (const notify of listeners) notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keeps two tabs of the same browser in step.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** The saved state, plus whether it has been read yet: the server only knows an empty save. */
export function useGuide(): { state: GuideState; ready: boolean } {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return { state, ready };
}

export function toggle(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((entry) => entry !== id) : [...list, id];
}
