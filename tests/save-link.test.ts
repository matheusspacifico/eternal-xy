import { describe, expect, it } from "vitest";
import { parseState } from "../src/lib/store/guide-store";
import { readSaveLink, toSaveLink } from "../src/lib/store/save-link";

const save = parseState(
  JSON.stringify({
    beaten: ["viola", "grant"],
    caught: ["flabebe"],
    team: [{ species: "gyarados", ability: "moxie", item: null, moves: ["waterfall"] }],
    rival: "serena",
    starter: "froakie",
  }),
);

describe("save links", () => {
  it("survives a round trip", () => {
    const link = new URL(toSaveLink("https://example.com", save));
    expect(readSaveLink(link.hash)).toEqual(save);
  });

  it("ignores ordinary anchors and damaged links", () => {
    expect(readSaveLink("#viola")).toBeNull();
    expect(readSaveLink("#save=%%%")).toBeNull();
    expect(readSaveLink("#save=bm90IGpzb24")).toBeNull();
  });

  it("reads nothing out of a link that lost a part", () => {
    const { hash } = new URL(toSaveLink("https://example.com", save));
    for (const damaged of [
      hash.slice(0, -1),
      hash.slice(0, 40),
      hash.slice(0, 40) + hash.slice(41),
    ])
      expect(readSaveLink(damaged), damaged).toBeNull();
  });

  it("ignores punctuation a message put behind the link", () => {
    const { href } = new URL(toSaveLink("https://example.com", save));
    for (const added of [".", ")", "),", "_", "…", "%20"])
      expect(readSaveLink(new URL(href + added).hash), added).toEqual(save);
  });

  it("drops anything that isn't part of a save", () => {
    const state = parseState('{"beaten":["viola",7],"team":[{"species":1}],"rival":"gary","x":1}');
    expect(state).toEqual({ beaten: ["viola"], caught: [], team: [], rival: null, starter: null });
  });
});
