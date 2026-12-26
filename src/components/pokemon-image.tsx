import { cn } from "@/lib/cn";

interface PokemonImageProps {
  /** PokéAPI's numeric id for the species or forme. */
  id: number;
  /** Leave empty when the name is written next to the picture. */
  alt?: string;
  className?: string;
  eager?: boolean;
}

/** The model as it appears in X and Y, boxed so rows line up whatever its shape. */
export function Sprite({ id, alt = "", className, eager = false }: PokemonImageProps) {
  return (
    // Sprites are pre-sized WebP files of about 3 KB; an image optimizer would only add latency.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/sprites/${id}.webp`}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={cn("shrink-0 object-contain", className)}
    />
  );
}

/** Official artwork, for places with room to show it. */
export function Artwork({ id, alt = "", className, eager = false }: PokemonImageProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/artwork/${id}.webp`}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={cn("object-contain", className)}
    />
  );
}
