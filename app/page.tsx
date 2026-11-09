import { BlogRow } from "@/components/sections/BlogRow";
import { Community } from "@/components/sections/Community";
import { FlashRelease } from "@/components/sections/FlashRelease";
import { Formulated } from "@/components/sections/Formulated";
import { Hero } from "@/components/sections/Hero";
import { OurSupplements } from "@/components/sections/OurSupplements";
import { PeelPossibilities } from "@/components/sections/PeelPossibilities";
import { WhyStrips } from "@/components/sections/WhyStrips";

/**
 * The main page, after the client's second Nov 2026 doc.
 *
 *   Hero — "Shop our products" opens /shop, its own page
 *   Our Supplements — Sleep, and Energy & Focus
 *   FlashRelease® — Seed's ViaCap section, replicated, a full screen
 *   Thoughtfully Selected — JoyRush's "Crafted with real functionals"
 *   Peel the Possibilities — drinkzoi's "A taste above the rest"
 *   The Right Format — why strips, and the other formats
 *   Noda Community — creator posts on Arrae's structure
 *   Noda Journal — the blog row
 *   Footer — on this page only, Palmo's, with the slicing game
 *
 * No section numbers anywhere on the page. The science teaser ("You don't
 * have a sleep problem…") and the member stories ("Better nights…") moved
 * to the Sleep page; the Stories mosaic became Noda Community.
 *
 * Third Nov 2026 doc: the two new sections go "right after" FlashRelease®,
 * in that order; the opening name animation is IntroLogo, in the layout.
 */
export default function HomePage() {
  return (
    <>
      <Hero />
      <OurSupplements />
      <FlashRelease />
      <Formulated />
      <PeelPossibilities />
      <WhyStrips />
      <Community />
      <BlogRow />
    </>
  );
}
