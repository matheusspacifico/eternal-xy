/** Minimal CSV reader for PokéAPI's tables: a header row and no quoted commas in the columns used here. */
export function parseCsv(text: string): Record<string, string>[] {
  const [header, ...rows] = text.trim().split(/\r?\n/);
  const keys = header!.split(",");
  return rows.map((row) => {
    const cells = row.split(",");
    return Object.fromEntries(keys.map((key, i) => [key, cells[i] ?? ""]));
  });
}
