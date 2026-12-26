/**
 * Reads the tables the guide needs straight out of the hack's own data files and saves them as
 * data/extracted/game.json. The PDFs contain typos; these files are what the game really uses.
 *
 *   node scripts/game/decode.ts "<pack>/Game Files/Legal version/luma/titles/0004000000055D00"
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { decompress, readGarc } from "./garc.ts";
import { readText } from "./text.ts";

const folder = process.argv[2];
if (!folder) {
  console.error("Usage: node scripts/game/decode.ts <folder containing romfs>");
  process.exit(1);
}
const archive = (path: string) => readGarc(join(folder, "romfs/a", path));
const viewOf = (data: Uint8Array) => new DataView(data.buffer, data.byteOffset, data.byteLength);

const SPECIES_COUNT = 721;

const gameText = archive("0/7/4");
const textFile = (index: number) => readText(gameText[index]!);
const names = {
  move: textFile(13),
  type: textFile(17),
  trainerClass: textFile(20),
  trainer: textFile(21),
  ability: textFile(34),
  place: textFile(72),
  species: textFile(80),
  item: textFile(96),
};

// --- Pokémon ---------------------------------------------------------------------------------

const GROWTH = ["medium-fast", "erratic", "fluctuating", "medium-slow", "fast", "slow"];
const personal = archive("2/1/8");

function personalIndex(species: number, forme: number): number {
  if (forme === 0) return species;
  const data = personal[species]!;
  const firstForme = viewOf(data).getUint16(0x1c, true);
  // Cosmetic formes have no entry of their own and share the base form's.
  return firstForme > 0 && forme < data[0x20]! ? firstForme + forme - 1 : species;
}

function readSpecies(index: number) {
  const data = personal[index]!;
  const view = viewOf(data);
  const [hp, atk, def, spe, spa, spd] = data;
  const item = (offset: number) => names.item[view.getUint16(offset, true)]!;
  const [common, uncommon, rare] = [0xc, 0xe, 0x10].map((o) => view.getUint16(o, true));

  const heldItems: { item: string; rate: number }[] = [];
  // The same item in the first two slots is how the game writes "always".
  if (common && common === uncommon) heldItems.push({ item: item(0xc), rate: 100 });
  else {
    if (common) heldItems.push({ item: item(0xc), rate: 50 });
    if (uncommon) heldItems.push({ item: item(0xe), rate: 5 });
    if (rare) heldItems.push({ item: item(0x10), rate: 1 });
  }

  const machines: string[] = [];
  for (let machine = 0; machine < 105; machine++) {
    if ((data[0x28 + (machine >> 3)]! >> (machine & 7)) & 1) {
      const number = machine < 100 ? machine + 1 : machine - 99;
      machines.push(`${machine < 100 ? "tm" : "hm"}${String(number).padStart(2, "0")}`);
    }
  }

  return {
    stats: [hp, atk, def, spa, spd, spe],
    types: [...new Set([names.type[data[6]!]!, names.type[data[7]!]!])],
    abilities: [data[0x18]!, data[0x19]!, data[0x1a]!].map((id) => names.ability[id]!),
    catchRate: data[8]!,
    growth: GROWTH[data[0x15]!]!,
    friendship: data[0x14]!,
    heldItems,
    machines,
  };
}

const species: Record<string, ReturnType<typeof readSpecies> & { name: string }> = {};
for (let number = 1; number <= SPECIES_COUNT; number++) {
  const name = names.species[number]!;
  species[number] = { name, ...readSpecies(number) };
  const formes = personal[number]![0x20]!;
  for (let forme = 1; forme < formes; forme++) {
    const index = personalIndex(number, forme);
    if (index !== number) species[`${number}-${forme}`] = { name, ...readSpecies(index) };
  }
}

// --- Level-up moves and evolutions -----------------------------------------------------------

const levelUp = archive("2/1/4")
  .slice(0, SPECIES_COUNT + 1)
  .map((data) => {
    const view = viewOf(data);
    const moves: [level: number, move: string][] = [];
    for (let at = 0; at + 4 <= data.length; at += 4) {
      const move = view.getInt16(at, true);
      if (move <= 0) break;
      moves.push([view.getInt16(at + 2, true), names.move[move]!]);
    }
    return moves;
  });

const evolutions = archive("2/1/5")
  .slice(0, SPECIES_COUNT + 1)
  .map((data) => {
    const view = viewOf(data);
    return Array.from({ length: 8 }, (_, i) => ({
      method: view.getUint16(i * 6, true),
      parameter: view.getUint16(i * 6 + 2, true),
      into: names.species[view.getUint16(i * 6 + 4, true)]!,
    })).filter(({ method }) => method > 0);
  });

// --- Trainers --------------------------------------------------------------------------------

const FORMATS = ["Single", "Double", "Triple", "Rotation"];
const trainerInfo = archive("0/3/8");
const trainerParties = archive("0/4/0");

function movesAtLevel(speciesNumber: number, level: number): string[] {
  const known: string[] = [];
  for (const [learnedAt, move] of levelUp[speciesNumber]!) {
    if (learnedAt <= level && !known.includes(move)) known.push(move);
  }
  return known.slice(-4);
}

const trainers = trainerInfo.map((info, id) => {
  const [flags, trainerClass, format, count] = info as unknown as [number, number, number, number];
  const infoView = viewOf(info);
  const hasMoves = (flags & 1) === 1;
  const hasItems = (flags & 2) === 2;
  const size = 8 + (hasItems ? 2 : 0) + (hasMoves ? 8 : 0);
  const partyView = viewOf(trainerParties[id]!);

  const party = Array.from({ length: count }, (_, i) => {
    const at = i * size;
    const ivByte = partyView.getUint8(at);
    const abilitySlot = partyView.getUint8(at + 1) >> 4;
    const level = partyView.getUint16(at + 2, true);
    const number = partyView.getUint16(at + 4, true);
    const forme = partyView.getUint16(at + 6, true);
    const item = hasItems ? partyView.getUint16(at + 8, true) : 0;
    const moveIds = hasMoves
      ? [0, 1, 2, 3].map((m) => partyView.getUint16(at + size - 8 + m * 2, true)).filter(Boolean)
      : [];
    const { abilities } = readSpecies(personalIndex(number, forme));

    return {
      species: number,
      forme,
      level,
      // Slot 0 means the game picks one of the two regular abilities at random.
      abilities:
        abilitySlot > 0 ? [abilities[abilitySlot - 1]!] : [...new Set(abilities.slice(0, 2))],
      item: item ? names.item[item]! : null,
      ivs: Math.min(31, ivByte >> 3),
      moves: moveIds.length > 0 ? moveIds.map((m) => names.move[m]!) : movesAtLevel(number, level),
    };
  });

  return {
    id,
    class: names.trainerClass[trainerClass]!,
    name: names.trainer[id] ?? "",
    format: FORMATS[format]!,
    items: [0, 1, 2, 3]
      .map((i) => infoView.getUint16(4 + i * 2, true))
      .filter(Boolean)
      .map((item) => names.item[item]!),
    ai: info[12]!,
    party,
  };
});

// --- Wild encounters -------------------------------------------------------------------------

/** Every table uses fixed slots, and each slot has a fixed chance. */
const LAND = [10, 10, 10, 10, 10, 10, 10, 10, 10, 5, 4, 1];
const WATER = [50, 30, 15, 4, 1];
const ROD = [60, 35, 5];
const TABLES: [name: string, rates: number[]][] = [
  ["grass", LAND],
  ["yellow", LAND],
  ["purple", LAND],
  ["red", LAND],
  ["rough", LAND],
  ["surf", WATER],
  ["rockSmash", WATER],
  ["oldRod", ROD],
  ["goodRod", ROD],
  ["superRod", ROD],
];
const HORDE_SIZE = 5;

const encounterFiles = archive("0/1/2");
// The last file is the zone list, stored raw even though it starts like a compressed one.
const zones = encounterFiles.at(-1)!;

const encounters = encounterFiles.slice(0, -1).flatMap((file, index) => {
  const data = decompress(file);
  const view = viewOf(data);
  const start = view.getUint32(0x10, true) + 0x10;
  const slotCount = TABLES.reduce((sum, [, rates]) => sum + rates.length, 0) + 3 * HORDE_SIZE;
  if (data.length < start + slotCount * 4) return [];

  let slot = 0;
  const nextSlot = () => {
    const at = start + slot++ * 4;
    const value = view.getUint16(at, true);
    return {
      species: value & 0x7ff,
      forme: value >> 11,
      levels: [view.getUint8(at + 2), view.getUint8(at + 3)] as [number, number],
    };
  };

  const tables: Record<string, unknown[]> = {};
  for (const [name, rates] of TABLES) {
    const slots = rates.map((rate) => ({ ...nextSlot(), rate })).filter((s) => s.species > 0);
    if (slots.length > 0) tables[name] = slots;
  }
  const hordes = ROD.map((rate) => ({
    rate,
    members: Array.from({ length: HORDE_SIZE }, nextSlot).filter((s) => s.species > 0),
  })).filter(({ members }) => members.length > 0);
  if (hordes.length > 0) tables.hordes = hordes;
  if (Object.keys(tables).length === 0) return [];

  const zone = index * 56 + 0x1c;
  return [{ index, place: names.place[zones[zone]! + 0x100 * (zones[zone + 1]! & 1)]!, tables }];
});

// --- Gifts and one-time encounters -----------------------------------------------------------

/** These two tables sit inside the field code, at the same place in every copy of X and Y. */
const fieldCode = viewOf(readFileSync(join(folder, "romfs/DllField.cro")));
const heldItem = (id: number) => (id > 0 ? names.item[id]! : null);

const gifts = Array.from({ length: 19 }, (_, i) => {
  const at = 0xf805c + i * 0x18;
  return {
    species: fieldCode.getUint16(at, true),
    level: fieldCode.getUint8(at + 5),
    item: heldItem(fieldCode.getInt32(at + 0xc, true)),
  };
});
const statics = Array.from({ length: 13 }, (_, i) => {
  const at = 0xee46c + i * 0xc;
  return {
    species: fieldCode.getUint16(at, true),
    level: fieldCode.getUint8(at + 3),
    item: heldItem(fieldCode.getInt16(at + 4, true)),
  };
});

// --- Prices ----------------------------------------------------------------------------------

const itemData = archive("2/2/0");
const prices = Object.fromEntries(
  itemData.flatMap((data, id) => {
    const price = data.length > 1 ? viewOf(data).getUint16(0, true) * 10 : 0;
    const name = names.item[id];
    return name && name !== "???" && price > 0 ? [[name, price]] : [];
  }),
);

const output = { species, levelUp, evolutions, trainers, encounters, gifts, statics, prices };
const target = join(import.meta.dirname, "../../data/extracted/game.json");
writeFileSync(target, `${JSON.stringify(output)}\n`);
for (const [key, value] of Object.entries(output)) {
  console.log(
    `${key.padEnd(12)} ${Array.isArray(value) ? value.length : Object.keys(value).length}`,
  );
}
