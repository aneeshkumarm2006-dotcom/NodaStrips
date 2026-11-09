"use client";

import { useEffect, useRef } from "react";
import { Reveal } from "@/components/Reveal";
import { FORMULATED as F } from "@/lib/brand";
import { useReducedMotion } from "./FlashMotion";

/**
 * Thoughtfully Selected / Expertly Formulated — right after FlashRelease®,
 * with "the same layout and animation style" as JoyRush's "Crafted with
 * real functionals" (drinkjoyrush.com/pages/about), measured at 1440px:
 *
 *   · the section pins for a long scroll (theirs: 2,965px at a 900px
 *     screen), the heading held in the middle of it — 90px caps on 81px
 *     leading, a round sunburst icon above;
 *   · six cards, 348 × 407 at a 20px radius with 24px of padding, rise up
 *     through the screen and across the heading, 480px apart — left, right,
 *     centre, left, right, centre — each turned 2°, alternately each way;
 *   · the cards travel 1.25× as far as the page scrolls, from just below
 *     the screen until the last has gone off the top.
 *
 * Here the pin is CSS (a sticky stage inside a tall section) and the rise
 * is one transform on the card track, set from the scroll position. Every
 * size is in the CSS variables on the section, so the section's height —
 * the scroll it takes — is worked out in CSS before any script runs.
 *
 * Card copy is JoyRush's, as a stand-in (see FORMULATED in lib/brand).
 * Reduced motion: no pin; the cards sit in a grid under the heading.
 */

/** How much faster the cards move than the page */
const SPEED = 1.25;

export function Formulated() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const gaps = F.cards.length - 1;

  useEffect(() => {
    const sectionEl = section.current;
    const stageEl = stage.current;
    const trackEl = track.current;
    if (reduced || !sectionEl || !stageEl || !trackEl) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const run = sectionEl.offsetHeight - stageEl.offsetHeight;
      const top = sectionEl.getBoundingClientRect().top;
      const p = run > 0 ? Math.min(1, Math.max(0, -top / run)) : 0;
      // From just below the stage to wholly above it
      const travel = stageEl.offsetHeight + trackEl.offsetHeight;
      trackEl.style.transform = `translate3d(0, ${(-p * travel).toFixed(1)}px, 0)`;
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [reduced]);

  return (
    <section
      ref={section}
      aria-labelledby="formulated-heading"
      className={[
        "relative bg-bone text-brand-deep",
        // Card geometry. Phones: big cards, overlapping a little as they
        // zig-zag. Desktop: JoyRush's 348px card and 480px step at 1440.
        "[--card-w:68vw] [--edge:4vw] [--step:calc(var(--card-h)*0.82)]",
        "sm:[--card-w:42vw] sm:[--edge:3vw]",
        "lg:[--card-w:clamp(260px,24.2vw,420px)] lg:[--edge:1vw] lg:[--step:33.33vw]",
        "[--card-h:calc(var(--card-w)*1.17)]",
      ].join(" ")}
      style={
        reduced
          ? undefined
          : {
              // A screen to pin in, plus the run the cards take: their
              // whole travel (a screen and the track) over SPEED
              height: `calc(100svh + (100svh + ${gaps} * var(--step) + var(--card-h)) / ${SPEED})`,
            }
      }
    >
      <div
        ref={stage}
        className={
          reduced
            ? "px-5 py-20 lg:px-10 lg:py-28"
            : "sticky top-0 flex h-svh items-center justify-center overflow-hidden"
        }
      >
        {/* The heading, held in the middle while the cards cross it */}
        <Reveal className="relative z-0 flex flex-col items-center px-5 text-center">
          <SunburstIcon />
          <h2
            id="formulated-heading"
            className="display mt-6 text-[clamp(2.6rem,6.25vw,6.25rem)] uppercase leading-[0.9] tracking-[-0.01em]"
          >
            {F.title[0]}
            <br />
            {F.title[1]}
          </h2>
        </Reveal>

        {/* The cards — below the stage until the scroll lifts them */}
        <div
          ref={track}
          className={
            reduced
              ? "mx-auto mt-14 grid max-w-[1200px] grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
              : "absolute inset-x-0 top-full z-10 will-change-transform"
          }
          style={reduced ? undefined : { height: `calc(${gaps} * var(--step) + var(--card-h))` }}
        >
          {F.cards.map((card, i) => (
            <Card key={card.ingredient} card={card} index={i} still={reduced} />
          ))}
        </div>
      </div>
    </section>
  );
}

type CardData = (typeof F.cards)[number];

/** Left, right, centre — then again */
const LANE = ["left", "right", "centre"] as const;

function Card({ card, index, still }: { card: CardData; index: number; still: boolean }) {
  const lane = LANE[index % 3];
  // JoyRush turns them 2°, alternately anticlockwise and clockwise
  const turn = index % 2 === 0 ? -2 : 2;

  const place: React.CSSProperties = still
    ? {}
    : {
        position: "absolute",
        top: `calc(${index} * var(--step))`,
        width: "var(--card-w)",
        height: "var(--card-h)",
        ...(lane === "left" && { left: "var(--edge)" }),
        ...(lane === "right" && { right: "var(--edge)" }),
        ...(lane === "centre" && { left: "calc(50% - var(--card-w) / 2)" }),
      };

  return (
    <article
      className={`flex flex-col justify-between rounded-[20px] p-6 shadow-[0_30px_60px_-30px_rgba(10,30,28,0.35)] ${
        still ? "aspect-[348/407]" : ""
      }`}
      style={{
        ...place,
        backgroundColor: card.bg,
        color: card.fg,
        transform: `rotate(${turn}deg)`,
      }}
    >
      <h3 className="display text-[clamp(1.75rem,2.8vw,2.6rem)] uppercase leading-[0.92] tracking-[-0.005em]">
        {card.heading}
      </h3>
      <div>
        <p className="text-[clamp(1rem,1.25vw,1.2rem)] font-bold leading-tight">{card.ingredient}</p>
        <p className="mt-2 text-[clamp(0.9rem,1.15vw,1.1rem)] font-semibold leading-[1.2] tracking-[-0.01em]">
          {card.body}
        </p>
      </div>
    </article>
  );
}

/** The round mark above the heading — a sunburst, as in NODA's own mark */
function SunburstIcon() {
  return (
    <span
      aria-hidden="true"
      className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-deep text-bone lg:h-16 lg:w-16"
    >
      <svg viewBox="-12 -12 24 24" className="h-7 w-7 lg:h-8 lg:w-8">
        {[0, 30, 60, 90, 120, 150].map((a) => (
          <line
            key={a}
            x1="0"
            y1="-9"
            x2="0"
            y2="9"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            transform={`rotate(${a})`}
          />
        ))}
      </svg>
    </span>
  );
}
