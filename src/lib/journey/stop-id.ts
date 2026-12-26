/** The anchor of a place on the journey: "Lysandre Café" → "lysandre-cafe". */
export function stopId(place: string): string {
  return place
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
