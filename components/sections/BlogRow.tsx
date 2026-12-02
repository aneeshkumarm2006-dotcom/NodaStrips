"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArtSlot } from "@/components/ArtSlot";
import { RollLabel } from "@/components/RollLabel";
import { Reveal } from "@/components/Reveal";
import { JOURNAL_NAME, JOURNAL_POSTS } from "@/lib/brand";

/**
 * The closing blog row, built from the reference's measured DOM rather than
 * from eyeballing it. Its card is four stacked layers:
 *
 *   1. the photograph, filling the WHOLE card
 *   2. a gradient that darkens the top and bottom only, clear through the
 *      middle — so both the category label and the panel edge stay legible
 *   3. a FROSTED PANEL over the bottom 35%: white at 15% with a 20px
 *      backdrop blur and a hard top edge. This is the effect that makes the
 *      reference's cards distinctive — it frosts the image rather than
 *      darkening it, so each panel picks up the photo behind it.
 *   4. the title and an outlined pill inside that panel
 *
 * Card is 5:7 at an 8px radius. The band was the reference's warm sand;
 * it is white now, with the rest of the site. Titled "Noda Journal" (was
 * "Get the scoop on the science") per the Nov 2026 doc. View All is the
 * hero's button, in cocoa (Nov 23 2026).
 */
export function BlogRow() {
  const rail = useRef<HTMLUListElement>(null);

  const nudge = (dir: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    const card = el.querySelector("li");
    const step = card ? card.clientWidth + 24 : el.clientWidth * 0.8;
    el.scrollBy({ left: step * dir, behavior: "smooth" });
  };

  return (
    <section
      // Short at the top, to sit close under Noda Community ("too much
      // gap between Noda Journal and Noda Community", Nov 2026)
      className="overflow-hidden bg-sand pb-20 pt-10 lg:pb-28 lg:pt-14"
      aria-labelledby="blog-row-heading"
    >
      {/* Heading row */}
      <Reveal className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-5 px-6 lg:px-10">
        <h2
          id="blog-row-heading"
          className="saguy-title font-normal text-[clamp(2.5rem,4.4vw,3.5rem)] text-ink"
        >
          {JOURNAL_NAME}
        </h2>

        {/* The hero's Shop Now button, dark for the white band (Nov 23
            2026: "have the same formatting as the first main page button") */}
        <Link href="/sleep-journal" className="cta-roll cta-roll-dark shrink-0">
          <RollLabel text="View All" />
        </Link>
      </Reveal>

      {/* The rail — four cards in view, running off the right edge */}
      <Reveal delay={120}>
        <ul
          ref={rail}
          className="mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-pl-6 px-6 pb-2 [scrollbar-width:none] lg:scroll-pl-10 lg:px-10 [&::-webkit-scrollbar]:hidden"
        >
          {JOURNAL_POSTS.map((post) => (
            <li
              key={post.slug}
              className="w-[78vw] shrink-0 snap-start sm:w-[44vw] lg:w-[22.5rem]"
            >
              <Link
                href={`/sleep-journal/${post.slug}`}
                // 5:7 at an 8px radius, per the reference
                className="group relative isolate block aspect-5/7 overflow-hidden rounded-lg text-bone"
              >
                {/* 1 — the photograph fills the whole card */}
                <div className="absolute inset-0">
                  <ArtSlot
                    variant="still"
                    showCaption={false}
                    showMark={false}
                    brief={post.brief}
                    className="h-full w-full"
                  />
                </div>

                {/* 2 — darken top and bottom, clear through the middle */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    backgroundImage:
                      "linear-gradient(rgba(0,0,0,0.3) 0%, rgba(0,0,0,0) 24.5%, rgba(0,0,0,0) 58.3%, rgba(0,0,0,0.3) 74%)",
                  }}
                />

                {/* Category label — top, plain sentence-size, not small caps */}
                <p className="saguy-body absolute inset-x-0 top-0 px-6 pt-6 text-[1.0625rem] uppercase">
                  {post.kicker}
                </p>

                {/* 3 — the frosted panel: bottom 35%, white 15%, blur 20px,
                       hard top edge. This is the reference's signature. */}
                <div className="absolute inset-x-0 bottom-0 flex h-[35%] flex-col justify-center bg-white/15 px-6 backdrop-blur-[20px]">
                  {/* 4 — title and outlined pill inside the panel */}
                  <h3 className="saguy-title font-normal text-[clamp(1.6rem,2vw,1.85rem)] leading-[1.1]">
                    {post.title}
                  </h3>
                  <span className="saguy-body mt-4 flex h-[54px] items-center justify-center gap-2.5 rounded-full border border-bone text-[1.0625rem] transition-colors duration-500 [transition-timing-function:var(--ease-quiet)] group-hover:bg-bone/20">
                    Read Blog Post
                    <span
                      aria-hidden="true"
                      className="transition-transform duration-500 [transition-timing-function:var(--ease-quiet)] group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Reveal>

      {/* Rail controls, matching Noda Community's filled circle arrow buttons */}
      <Reveal delay={200} className="mx-auto mt-8 flex max-w-[1600px] justify-end gap-3 px-6 lg:px-10">
        <button
          type="button"
          onClick={() => nudge(-1)}
          aria-label="Previous entries"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-bone shadow-[0_10px_30px_-12px_rgba(22,19,15,0.6)] transition-[opacity,scale] duration-500 [transition-timing-function:var(--ease-quiet)] hover:scale-105"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
            <path
              d="M13 8H3M7 4 3 8l4 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => nudge(1)}
          aria-label="Next entries"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-bone shadow-[0_10px_30px_-12px_rgba(22,19,15,0.6)] transition-[opacity,scale] duration-500 [transition-timing-function:var(--ease-quiet)] hover:scale-105"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
            <path
              d="M3 8h10M9 4l4 4-4 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </Reveal>
    </section>
  );
}
