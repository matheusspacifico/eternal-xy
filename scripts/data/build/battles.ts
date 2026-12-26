import type {
  Battle,
  BattleFormat,
  BattleVariant,
  PartyMember,
  Starter,
} from "../../../src/lib/game/model.ts";
import {
  dex,
  requireAbility,
  requireItem,
  requireMove,
  requireSpecies,
  slugify,
} from "../lib/dex.ts";
import type { GameData, GamePartyMember } from "../lib/game.ts";
import type { RawPartyMember, RawTrainer } from "../parsers/trainers.ts";
import { gameSpeciesId } from "./species.ts";

type Described = Omit<Battle, "format" | "healing" | "variants" | "notes">;

/** One entry of data/curated/battles.json. Exactly one of the three trainer fields is set. */
export interface BattleInfo extends Described {
  trainer?: number;
  /** Trainer records for Chespin, Fennekin and Froakie. */
  byStarter?: number[];
  /** The same three, first with Calem as the rival and then with Serena. */
  byRival?: [calem: number[], serena: number[]];
  /** Heading in the creator's PDF. */
  doc?: string;
}

const STARTERS: Starter[] = ["chespin", "fennekin", "froakie"];

/** Footnotes that make no sense away from the page layout they were written for. */
const SKIPPED_NOTES = [/^This is a /, /isn't boosted by Iron Fist/];

export function buildBattles(info: BattleInfo[], game: GameData, docs: RawTrainer[]): Battle[] {
  const docByTitle = new Map(docs.map((doc) => [doc.title, doc]));

  const battles = info.map(({ trainer, byStarter, byRival, doc: title, ...described }) => {
    const doc = title ? docByTitle.get(title) : undefined;
    if (title && !doc) throw new Error(`No party in the PDF for "${title}"`);
    if (title) docByTitle.delete(title);

    const variants: BattleVariant[] = [];
    if (trainer !== undefined) {
      variants.push({
        id: "team",
        rival: null,
        starter: null,
        party: buildParty(game.trainers[trainer]!.party, doc),
      });
    }
    byStarter?.forEach((id, i) => {
      const starter = STARTERS[i]!;
      const party = buildParty(game.trainers[id]!.party);
      variants.push({ id: starter, rival: null, starter, party });
    });
    byRival?.forEach((ids, r) => {
      const rival = r === 0 ? "calem" : "serena";
      ids.forEach((id, i) => {
        const starter = STARTERS[i]!;
        const record = game.trainers[id]!;
        if (record.name.toLowerCase() !== rival) throw new Error(`Trainer ${id} is ${record.name}`);
        const party = buildParty(record.party);
        variants.push({ id: `${rival}-${starter}`, rival, starter, party });
      });
    });
    if (variants.length === 0) throw new Error(`${described.id} has no trainer`);

    const record = game.trainers[trainer ?? byStarter?.[0] ?? byRival![0][0]!]!;
    // The files call every scripted two-on-two battle "Single"; only the guide's data knows better.
    const format: BattleFormat = described.partner ? "Multi" : record.format;
    return {
      ...described,
      format,
      healing: record.items,
      variants,
      notes: (doc?.notes ?? []).filter((note) => !SKIPPED_NOTES.some((skip) => skip.test(note))),
    };
  });

  if (docByTitle.size > 0)
    throw new Error(`Unused PDF teams: ${[...docByTitle.keys()].join(", ")}`);
  return battles;
}

function buildParty(party: GamePartyMember[], doc?: RawTrainer): PartyMember[] {
  const documented = [...(doc?.party ?? [])];
  return party.map((member) => {
    const id = gameSpeciesId(member.species, member.forme);
    const species = requireSpecies(id);
    const item = member.item ? requireItem(member.item) : null;
    // A mega stone lists the species it works on and the forme each one turns into.
    const megaFormes = item?.megaStone as Record<string, string> | undefined;
    const megaName = megaFormes?.[species.name];
    const abilities = member.abilities.map((name) => slugify(requireAbility(name).name));

    const built: PartyMember = {
      species: id,
      mega: megaName ? slugify(dex.species.get(megaName).name) : null,
      level: member.level,
      abilities,
      item: item ? slugify(item.name) : null,
      ivs: member.ivs,
      moves: member.moves.map((move) => slugify(requireMove(move).name)),
      correction: null,
    };
    if (!doc) return built;

    // Prefer the entry with the same item, for teams that carry a species twice (Wulfric).
    const same = documented.filter((d) => requireSpecies(d.name).num === member.species);
    const match = same.find((d) => (d.item ?? null) === member.item) ?? same[0];
    if (!match) throw new Error(`${doc.title}: the PDF has no ${species.name}`);
    documented.splice(documented.indexOf(match), 1);
    return { ...built, correction: describeCorrection(match, built) };
  });
}

function describeCorrection(doc: RawPartyMember, actual: PartyMember): string | null {
  const differences: string[] = [];
  if (doc.level !== actual.level) differences.push(`Level ${doc.level}`);
  if (!actual.abilities.includes(slugify(requireAbility(doc.ability).name))) {
    differences.push(doc.ability);
  }
  const item = doc.item ? slugify(requireItem(doc.item).name) : null;
  if (item !== actual.item) differences.push(doc.item ?? "no item");
  const missing = doc.moves.filter((m) => !actual.moves.includes(slugify(requireMove(m).name)));
  differences.push(...missing);
  return differences.length > 0 ? differences.join(", ") : null;
}
