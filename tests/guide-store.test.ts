import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GuideState } from "../src/lib/store/guide-store";

/** The browser's storage, and what goes wrong with it. */
const storage = { saved: null as string | null, full: false };
let store: typeof import("../src/lib/store/guide-store");

beforeEach(async () => {
  Object.assign(storage, { saved: null, full: false });
  vi.stubGlobal("localStorage", {
    getItem: () => storage.saved,
    setItem: (_key: string, value: string) => {
      if (storage.full) throw new Error("QuotaExceededError");
      storage.saved = value;
    },
  });
  vi.resetModules();
  store = await import("../src/lib/store/guide-store");
});

const win = (id: string) =>
  store.updateGuide((guide) => ({ ...guide, beaten: [...guide.beaten, id] }));

function currentWins(): string[] {
  let current: GuideState | undefined;
  store.updateGuide((guide) => (current = guide));
  return current!.beaten;
}

describe("the saved state", () => {
  it("keeps changes for the visit when storage is full", () => {
    win("shauna-1");
    storage.full = true;
    win("viola");
    win("sycamore-1");
    expect(currentWins()).toEqual(["shauna-1", "viola", "sycamore-1"]);
  });

  it("saves everything again once there is room", () => {
    storage.full = true;
    win("shauna-1");
    storage.full = false;
    win("viola");
    expect(JSON.parse(storage.saved!).beaten).toEqual(["shauna-1", "viola"]);
  });

  it("follows what another tab saves", () => {
    win("shauna-1");
    storage.saved = JSON.stringify({ beaten: ["shauna-1", "viola"] });
    expect(currentWins()).toEqual(["shauna-1", "viola"]);
  });
});
