import Link from "next/link";
import { BRAND, HOME_FOOTER as F } from "@/lib/brand";
import { SliceGame } from "./SliceGame";
import { Wordmark } from "./Wordmark";

/**
 * The home page's footer, on palmo.co.in's (third Nov 2026 doc: "We can
 * remove the current layout of the footer for the main page and use the
 * below layout. For the rest, keep the actual footer"). Measured off
 * Palmo at 1440px:
 *
 *   · a full screen tall, revealed rather than scrolled in: the footer is
 *     fixed to the bottom of the screen and clipped to its slot at the end
 *     of the page, so the page above slides off it;
 *   · a row of round scallops hangs from the page above, ~18vw across;
 *   · top left (9.5vw down) a short line and a statement; top right the
 *     nav; the name enormous across the foot; a pill bar beneath it
 *     (50vw, at a full radius) with the copyright and the credit;
 *   · the game across all of it (see SliceGame), the score bottom right.
 *
 * Per the doc: navy ground with white; "Made under the sun" → "Made by
 * Davnoot Digital"; "Noda 2026. All Rights Reserved"; the slash line →
 * "CUT THE CLUTTER. / Make room for something better."; the cold-pressed
 * line → "Not a pill. Not a gummy. A new form of better"; the nav is Shop,
 * Learn, Support, Social; the white noda™ file, enlarged; no palm trees.
 */
export function HomeFooter() {
  return (
    <div
      data-slice-zone
      // The slot the fixed footer shows through; clip-path also keeps it
      // from catching pointer events anywhere else on the page
      className="relative h-svh min-h-[600px] w-full [clip-path:inset(0)]"
    >
      <footer className="fixed inset-x-0 bottom-0 flex h-svh min-h-[600px] flex-col justify-between overflow-hidden bg-navy pb-[max(1.5vw,1rem)] pt-[max(9.5vw,5.5rem)] text-white">
        <SliceGame />

        {/* ------------------------------------------------------- top */}
        <div className="pointer-events-none relative z-20 flex flex-col items-start justify-between gap-8 px-6 md:flex-row md:gap-[4vw] md:px-[3.5vw]">
          <div className="max-w-[34rem] md:w-[34vw]">
            <p className="font-futura text-[clamp(1rem,1.7vw,1.75rem)] font-medium uppercase leading-none tracking-[0.08em]">
              {F.kicker}
            </p>
            <p className="mt-2 font-futura text-[clamp(0.95rem,1.2vw,1.2rem)] text-white/70">
              {F.kickerSub}
            </p>
            <p className="mt-[max(1.4vw,1rem)] font-futura text-[clamp(1.4rem,2.5vw,2.4rem)] font-medium leading-[1.1] tracking-[-0.005em]">
              {F.statement}
            </p>
          </div>

          <nav aria-label="Footer" className="md:pt-[3.2vw]">
            <ul className="flex flex-wrap gap-x-[max(2vw,1.25rem)] gap-y-2 font-futura text-[clamp(1.15rem,2.1vw,2rem)]">
              {F.nav.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="link-quiet pointer-events-auto text-white transition-colors duration-300 hover:text-white/75"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* ---------------------------------------------------- bottom */}
        <div className="relative flex flex-col items-center">
          {/* The name, under the game, so things fly across it */}
          <Wordmark
            label={BRAND.name}
            className="relative z-0 block w-[86vw] text-white md:w-[58vw]"
          />

          <div className="pointer-events-auto relative z-20 mt-[max(1.6vw,1.25rem)] flex w-[90vw] flex-col items-center justify-between gap-1 rounded-2xl bg-white px-4 py-3 text-center text-[0.8rem] text-navy md:w-[50vw] md:flex-row md:rounded-full md:px-[1.5vw] md:py-[0.9vw] md:text-[clamp(0.75rem,1vw,1rem)]">
            <p>{F.copyright}</p>
            <p>{F.credit}</p>
          </div>
        </div>
      </footer>

      {/* The scallops hanging off the page above — part of the page, so
          they scroll away with it while the footer holds still */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-30 flex -translate-y-[calc(100%-2.7vw)] justify-center overflow-hidden"
      >
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className="size-[calc(100vw/5.5)] shrink-0 rounded-full bg-bone" />
        ))}
      </div>
    </div>
  );
}
