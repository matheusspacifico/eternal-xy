import { readFileSync } from "node:fs";

/**
 * Reads a GARC, the archive format 3DS Pokémon games keep their tables in. It has a header
 * (CRAG), a list of offsets (OTAF), a list of file ranges (BTAF) and then the file contents.
 * Entries can hold several sub-files; the tables read here only ever use the first.
 */
export function readGarc(path: string): Uint8Array[] {
  const bytes = new Uint8Array(readFileSync(path));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  const u32 = (at: number) => view.getUint32(at, true);
  if (magic(0) !== "CRAG") throw new Error(`${path} is not a GARC`);

  const offsets = u32(4);
  if (magic(offsets) !== "OTAF") throw new Error(`${path}: offset table not found`);
  const count = view.getUint16(offsets + 8, true);

  const ranges = offsets + u32(offsets + 4);
  if (magic(ranges) !== "BTAF") throw new Error(`${path}: range table not found`);
  const contents = u32(0x10);

  return Array.from({ length: count }, (_, i) => {
    const entry = ranges + 12 + u32(offsets + 12 + i * 4);
    const hasFirstFile = (u32(entry) & 1) === 1;
    if (!hasFirstFile) return new Uint8Array();
    const start = contents + u32(entry + 4);
    return bytes.subarray(start, start + u32(entry + 12));
  });
}

/** Undoes Nintendo's LZ11 compression. Uncompressed files are returned as they are. */
export function decompress(input: Uint8Array): Uint8Array {
  if (input[0] !== 0x11) return input;
  const size = input[1]! | (input[2]! << 8) | (input[3]! << 16);
  const output = new Uint8Array(size);
  let read = 4;
  let written = 0;

  while (written < size) {
    const flags = input[read++]!;
    for (let bit = 7; bit >= 0 && written < size; bit--) {
      if (((flags >> bit) & 1) === 0) {
        output[written++] = input[read++]!;
        continue;
      }
      const [a, b, c, d] = [input[read]!, input[read + 1]!, input[read + 2]!, input[read + 3]!];
      let length: number;
      let distance: number;
      if (a >> 4 === 0) {
        length = (((a & 0xf) << 4) | (b >> 4)) + 0x11;
        distance = (((b & 0xf) << 8) | c) + 1;
        read += 3;
      } else if (a >> 4 === 1) {
        length = (((a & 0xf) << 12) | (b << 4) | (c >> 4)) + 0x111;
        distance = (((c & 0xf) << 8) | d) + 1;
        read += 4;
      } else {
        length = (a >> 4) + 1;
        distance = (((a & 0xf) << 8) | b) + 1;
        read += 2;
      }
      for (let i = 0; i < length; i++, written++) output[written] = output[written - distance]!;
    }
  }
  return output;
}
