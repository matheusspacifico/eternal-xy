/** "Level 35", or "Level 35 to 36". */
export function describeLevels([low, high]: [number, number]): string {
  return low === high ? `Level ${low}` : `Level ${low} to ${high}`;
}
