export interface Chapter {
  number: number;
  title: string;
  /** The stretch of road it covers. */
  span: string;
}

/** The story, split at each Gym Badge. Chapter n is the one you play with n - 1 badges. */
export const CHAPTERS: Chapter[] = [
  { number: 1, title: "The Bug Badge", span: "Aquacorde Town to Santalune City" },
  { number: 2, title: "The Cliff Badge", span: "Lumiose City to Cyllage City" },
  { number: 3, title: "The Rumble Badge", span: "Geosenge Town to Shalour City" },
  { number: 4, title: "The Plant Badge", span: "Route 12 to Coumarine City" },
  { number: 5, title: "The Voltage Badge", span: "Route 13 to northern Lumiose City" },
  { number: 6, title: "The Fairy Badge", span: "Route 14 to Laverre City" },
  { number: 7, title: "The Psychic Badge", span: "Poké Ball Factory to Anistar City" },
  { number: 8, title: "The Iceberg Badge", span: "Lysandre Labs to Snowbelle City" },
  { number: 9, title: "The Pokémon League", span: "Route 21, Victory Road and the Elite Four" },
];

export const POSTGAME = 10;

export function chapterLabel(chapter: number): string {
  return chapter >= POSTGAME ? "After the credits" : `Chapter ${chapter}`;
}
