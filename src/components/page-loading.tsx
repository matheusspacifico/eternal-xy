/** Holds the space while a page's content arrives, so the footer doesn't jump. */
export function PageLoading() {
  return (
    <p role="status" className="min-h-[70vh] pt-4 text-muted">
      Loading…
    </p>
  );
}
