import type { Metadata } from "next";
import { Newsreader, Urbanist, Zalando_Sans } from "next/font/google";
import { CartDrawer } from "@/components/CartDrawer";
import { CartProvider } from "@/components/CartProvider";
import { CurrencyProvider } from "@/components/CurrencyProvider";
import { Footer } from "@/components/Footer";
import { GameGate } from "@/components/GameGate";
import { Header } from "@/components/Header";
import { HomeFooter } from "@/components/HomeFooter";
import { OfferPopup } from "@/components/OfferPopup";
import { SiteFooter } from "@/components/SiteFooter";
import "./globals.css";

/**
 * vonder.ai's two families, on every page (Nov 19 2026 doc: "Use this
 * website's font choice across all of the pages"). Read off vonder.ai's
 * own stylesheets rather than taken on trust:
 *
 *   GT Canon     every title (Light 300), the hero headline (Light 300
 *                italic) and the hero's supporting line (Regular 400)
 *   Zalando Sans labels, buttons, captions — vonder's caps are 500
 *
 * Zalando Sans is open, so it is the real face. GT Canon is Grilli Type's
 * and has to be licensed for the web: until its files are in
 * public/fonts (see the @font-face note in globals.css), Newsreader — an
 * open serif with the same light weight, true italics and optical sizes —
 * stands in, and the stack asks for GT Canon first.
 */
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  // Variable, with optical sizes: display cuts at headline sizes, text
  // cuts in paragraphs, as GT Canon's L and M do
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
});

const zalando = Zalando_Sans({
  variable: "--font-zalando",
  subsets: ["latin"],
  display: "swap",
  // Too new for next/font's fallback metrics; the system sans stands in
  // for the moment it loads
  adjustFontFallback: false,
});

/**
 * Saguy's face, on the sections the client listed (Nov 30 2026 doc: "use
 * Saguy's font we have used in this section… Titles in bold and non
 * titles in nonbold"). Saguy's site is set in Gilroy, which is licensed;
 * Urbanist is the open stand-in the client chose. See `font-saguy`.
 */
const urbanist = Urbanist({
  variable: "--font-urbanist",
  subsets: ["latin"],
  display: "swap",
});

/**
 * The favicon (app/icon.png, app/apple-icon.png) is the "n" of the noda™
 * wordmark, cut from the client's file (Nov 2026: "change tab N to our
 * noda n"). The share image is still the old serif N.
 */
export const metadata: Metadata = {
  // Swap for the real domain at launch; needed to resolve social images.
  metadataBase: new URL("https://noda.example"),
  title: "NODA — Sleep, energy & focus, in a strip",
  description:
    "Not a pill. Not a gummy. Fast-dissolving vegan oral strips for sleep, and for energy & focus — no water, nothing to swallow.",
  openGraph: {
    title: "NODA — Wellness takes a new form",
    description:
      "Not a pill. Not a gummy. Fast-dissolving vegan oral strips for sleep, and for energy & focus.",
    type: "website",
    images: [{ url: "/brand/og-n.png", width: 1200, height: 630 }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // Keeps the smooth in-page scroll for anchors, but lets route changes
      // (the hero CTA now goes to /shop) jump straight to the top.
      data-scroll-behavior="smooth"
      className={`${newsreader.variable} ${zalando.variable} ${urbanist.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <CurrencyProvider>
          <CartProvider>
            <Header />
            <main className="flex-1">{children}</main>
            {/* Every page has the Arrae footer; the home page adds
                Palmo's game under it (Nov 23 2026: "Bring this to the
                main page… After the above footer, add the game") */}
            <SiteFooter
              home={
                <>
                  <Footer game />
                  {/* Opens only from the footer's "chance to win" line */}
                  <GameGate>
                    <HomeFooter />
                  </GameGate>
                </>
              }
              rest={<Footer />}
            />
            <OfferPopup />
            <CartDrawer />
          </CartProvider>
        </CurrencyProvider>
      </body>
    </html>
  );
}
