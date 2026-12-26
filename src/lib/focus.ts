/**
 * Moves focus to the heading of a page or a card, so a screen reader reads it out and Tab carries on
 * from there. Pages you left stay in the document, hidden, so only a visible heading counts.
 */
export function focusPlace(place: HTMLElement) {
  const headings = [...place.querySelectorAll<HTMLElement>("h1, h2, h3")];
  const target = headings.find((heading) => heading.checkVisibility()) ?? place;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}
