import type { MetadataRoute } from "next";

/** Lets the guide be installed next to the emulator or on a phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Eternal X Guide",
    short_name: "Eternal X",
    description: "A field guide to Pokémon Eternal X, Legal version.",
    start_url: "/",
    display: "standalone",
    background_color: "#e9eef3",
    theme_color: "#e9eef3",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
