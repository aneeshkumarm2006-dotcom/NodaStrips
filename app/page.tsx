import { BlogRow } from "@/components/sections/BlogRow";
import { Community } from "@/components/sections/Community";
import { FlashRelease } from "@/components/sections/FlashRelease";
import { Hero } from "@/components/sections/Hero";
import { OurSupplements } from "@/components/sections/OurSupplements";

/**
 * The main page, after the client's Nov 19 2026 doc.
 *
 *   Hero — "Shop Now" opens /shop, its own page
 *   Our Supplements — Sleep, and Energy & Focus
 *   FlashRelease® — Seed's ViaCap section, replicated, a full screen,
 *     with a link on to /science
 *   Noda Community — creator posts on Arrae's structure
 *   Noda Journal — the blog row
 *   Footer — on this page only, Palmo's, with the slicing game
 *
 * No section numbers anywhere on the page. The science teaser ("You don't
 * have a sleep problem…") and the member stories ("Better nights…") moved
 * to the Sleep page; the Stories mosaic became Noda Community.
 *
 * Nov 19 2026: Peel the Possibilities is gone, and Thoughtfully Selected
 * and The Right Format moved to /science.
 *
 * Nov 23 2026: the opening name animation is gone ("Remove animation"),
 * and the page ends on the green sign-up footer with the game under it
 * (see SiteFooter).
 */
export default function HomePage() {
  return (
    <>
      <Hero />
      <OurSupplements />
      <FlashRelease />
      <Community />
      <BlogRow />
    </>
  );
}
