import { notFound } from "next/navigation";
import { Suspense } from "react";

/** The 404 for an unknown id. Without the boundary Next.js sends an empty file, with no header and no saved theme. */
export function MissingPage() {
  return (
    <Suspense>
      <Missing />
    </Suspense>
  );
}

function Missing(): never {
  notFound();
}
