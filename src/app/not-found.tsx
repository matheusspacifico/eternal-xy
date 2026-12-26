import Link from "next/link";
import { PlaceSign } from "@/components/place-sign";

export default function NotFound() {
  return (
    <div className="py-10">
      <h1>
        <PlaceSign kind="route" name="Dead end" subtitle="No page at this address" size="lg" />
      </h1>
      <p className="mt-6 text-lg">
        Try the search box above, or go back to{" "}
        <Link href="/" className="link font-bold">
          the start of the road
        </Link>
        .
      </p>
    </div>
  );
}
