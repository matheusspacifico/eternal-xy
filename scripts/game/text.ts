/** Glyphs the game font stores in Unicode's private use area. */
const GLYPHS: Record<number, string> = { 0xe07f: " ", 0xe08d: "…", 0xe08e: "♂", 0xe08f: "♀" };

/** Decrypts a Gen 6 text file: each line is XORed with a key that changes per line and letter. */
export function readText(data: Uint8Array): string[] {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const lineCount = view.getUint16(2, true);
  const section = view.getUint32(0xc, true);
  const lines: string[] = [];

  for (let line = 0; line < lineCount; line++) {
    const start = section + view.getInt32(section + 4 + line * 8, true);
    const length = view.getUint16(section + 8 + line * 8, true);
    let key = (0x7c89 + line * 0x2983) & 0xffff;
    const codes: number[] = [];
    for (let i = 0; i < length; i++) {
      codes.push(view.getUint16(start + i * 2, true) ^ key);
      key = ((key << 3) | (key >> 13)) & 0xffff;
    }

    let text = "";
    for (let i = 0; i < codes.length && codes[i] !== 0; i++) {
      // 0x10 opens a control code (colour, pause, variable), followed by its own length.
      if (codes[i] === 0x10) i += 1 + codes[i + 1]!;
      else text += GLYPHS[codes[i]!] ?? String.fromCharCode(codes[i]!);
    }
    lines.push(text.replace(/\u2019/g, "'"));
  }
  return lines;
}
