import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SaveLinkPrompt } from "@/components/save-transfer";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { themeScript } from "@/components/theme-toggle";
import "./globals.css";

const text = localFont({
  variable: "--font-faune-text",
  src: [
    { path: "./fonts/Faune-TextRegular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Faune-TextItalic.woff2", weight: "400", style: "italic" },
    { path: "./fonts/Faune-TextBold.woff2", weight: "700", style: "normal" },
  ],
});

const display = localFont({
  variable: "--font-faune-display",
  src: "./fonts/Faune-DisplayBlack.woff2",
  weight: "900",
});

/** Route numbers are painted in bold italics on every road sign in Kalos. */
const numerals = localFont({
  variable: "--font-faune-numerals",
  src: "./fonts/Faune-DisplayBoldItalic.woff2",
  weight: "700",
  style: "italic",
  preload: false,
});

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: "Eternal X Guide", template: "%s | Eternal X Guide" },
  description:
    "A field guide to Pokémon Eternal X (Legal version): every wild encounter, boss team, weakness, item and evolution change, in the order you reach them.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e9eef3" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1722" },
  ],
};

/** Nothing here depends on the request, so every page is built once and served as a file. */
export const ensureStatic = "navigation";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${text.variable} ${display.variable} ${numerals.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-ink px-4 py-2 text-ground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6 sm:pt-10">
          {children}
        </main>
        <SiteFooter />
        <SaveLinkPrompt />
      </body>
    </html>
  );
}
