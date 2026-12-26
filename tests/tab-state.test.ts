import { afterEach, describe, expect, it, vi } from "vitest";
import { loadTabState } from "../src/components/ui/fields";

const holding = (getItem: () => string | null) => vi.stubGlobal("sessionStorage", { getItem });

describe("state that lasts as long as the tab", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("starts with the initial value", () => {
    holding(() => null);
    expect(loadTabState("sort", "name")).toBe("name");
  });

  it("comes back as it was", () => {
    holding(() => '"power"');
    expect(loadTabState("sort", "name")).toBe("power");
    holding(() => '["Fire","Water"]');
    expect(loadTabState<string[]>("types", [])).toEqual(["Fire", "Water"]);
  });

  it("ignores damaged values and values of another kind", () => {
    for (const saved of ["{broken", "7", "null", '["Fire"]']) {
      holding(() => saved);
      expect(loadTabState("sort", "name"), saved).toBe("name");
    }
    holding(() => '"Fire"');
    expect(loadTabState<string[]>("types", [])).toEqual([]);
  });

  it("works when storage is blocked", () => {
    holding(() => {
      throw new Error("blocked");
    });
    expect(loadTabState("sort", "name")).toBe("name");
  });
});
