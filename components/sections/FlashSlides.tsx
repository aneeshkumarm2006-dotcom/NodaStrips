"use client";

import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/Reveal";
import { useReducedMotion } from "./FlashMotion";

/**
 * The FlashRelease® card's three slides, moving on their own as
 * Cymbiotika's "Better Absorption" card does (Nov 30 2026 doc: "They have
 * 3 slides moving on their own for the information").
 *
 * As Cymbiotika's: the slides share the card, one at a time, and a dark
 * pill under it reads "01 / 03" beside three bars, the current one
 * filling over the slide's time. The fill drives the carousel — when it
 * completes, the next slide comes in — so pausing it pauses everything.
 * It pauses while the pointer or focus is on the card, while the card is
 * off screen, and for reduced motion (where the bars are just buttons).
 * Each bar jumps to its slide.
 *
 * The card itself is drawn here (`frame`), so the pill can sit under it,
 * outside, where Cymbiotika's does.
 *
 * The slides sit in one grid cell, so the card is as tall as the tallest
 * and nothing jumps as they change. Each carries data-active, which the
 * slide's own animations key off (.flash-slide in globals.css).
 */

const SLIDE_MS = 7000;

export function FlashSlides({
  slides,
  labels,
  backgrounds = [],
  footer,
  frame = "",
}: {
  slides: React.ReactNode[];
  /** Classes for the card the slides sit in */
  frame?: string;
  /** For the bars and screen readers, one per slide */
  labels: string[];
  /** Full-bleed background element per slide, crossfaded with the active slide */
  backgrounds?: React.ReactNode[];
  /** Shared action rendered in the same bottom-left spot on every slide */
  footer?: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {
      threshold: 0.35,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const playing = visible && !hovered && !reduced;
  const n = slides.length;
  const next = () => setActive((i) => (i + 1) % n);

  return (
    <section
      // A full screen of it, edge to edge (third Nov 2026 doc: "Make it
      // cover the full screen with no white space")
      className="relative isolate flex min-h-svh items-center overflow-hidden px-4 py-16 sm:px-8 lg:py-12"
      aria-labelledby="flash-heading"
    >
      {/* One full-bleed background image per slide, crossfading with the active slide */}
      <div className="absolute inset-0 -z-10">
        {backgrounds.map((bg, i) => (
          <div
            key={i}
            aria-hidden="true"
            className={`absolute inset-0 transition-opacity duration-700 [transition-timing-function:var(--ease-quiet)] ${
              i === active ? "opacity-100" : "opacity-0"
            }`}
          >
            {bg}
          </div>
        ))}
        {/* Seed's ground is a deep green render; ours is lighter. A sage
            shade brings it down to the same depth so the type keeps
            contrast through the card. */}
        <div aria-hidden="true" className="absolute inset-0 bg-[rgba(52,62,48,0.38)]" />
      </div>

      <Reveal className="mx-auto w-full max-w-[1376px]">
        <div
          ref={ref}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setHovered(false);
          }}
        >
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="FlashRelease technology"
            className={`flex flex-col ${frame}`}
          >
            <div className="grid flex-1">
              {slides.map((slide, i) => (
                <div
                  key={i}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${i + 1} of ${n}: ${labels[i]}`}
                  aria-hidden={i !== active}
                  inert={i !== active}
                  data-active={i === active}
                  className="flash-slide [grid-area:1/1]"
                >
                  {slide}
                </div>
              ))}
            </div>

            {footer && <div className="mt-8 flex justify-start">{footer}</div>}
          </div>

          {/* Cymbiotika's pill: "01 / 03" and the bars */}
          <div className="mt-6 flex justify-center">
            <div className="flex items-center gap-4 rounded-full bg-[rgba(40,46,38,0.55)] px-5 py-2.5 text-[rgb(252,252,247)] backdrop-blur-md">
              <span className="font-sans text-xs font-medium tracking-[0.12em]" aria-live="polite">
                {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
              </span>
              <div className="flex items-center gap-1.5">
                {labels.map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setActive(i)}
                    aria-label={`Show slide ${i + 1}: ${label}`}
                    aria-current={i === active}
                    // A taller hit area than the 3px bar it draws
                    className="group flex h-6 items-center"
                  >
                    <span
                      className={`relative block h-[3px] overflow-hidden rounded-full bg-white/30 transition-[width] duration-500 [transition-timing-function:var(--ease-quiet)] ${
                        i === active ? "w-16" : "w-6 group-hover:bg-white/55"
                      }`}
                    >
                      {i === active &&
                        (reduced ? (
                          // No autoplay: the current bar is simply full
                          <span className="absolute inset-0 rounded-full bg-white" />
                        ) : (
                          <span
                            // Re-mounted per slide so the fill starts over
                            key={active}
                            onAnimationEnd={next}
                            className="flash-progress absolute inset-0 origin-left rounded-full bg-white"
                            style={{
                              animationDuration: `${SLIDE_MS}ms`,
                              animationPlayState: playing ? "running" : "paused",
                            }}
                          />
                        ))}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
