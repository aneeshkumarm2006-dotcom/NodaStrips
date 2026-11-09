"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "./Wordmark";

/**
 * The opening of the home page, after more-nutrition.webflow.io (third
 * Nov 2026 doc: "When you enter this website, their name is first
 * illustrated in full screen and then it is placed where it should be…
 * make the noda name bigger with the same illustration and then place it
 * where it currently is").
 *
 *   1. A white cover with the noda™ wordmark at ~64vw, writing itself in
 *      from the left — a CSS animation, so it starts on first paint,
 *      before the page has hydrated (.intro-write in globals.css).
 *   2. A beat, then the wordmark flies into the header's own wordmark —
 *      measured, then moved with one transform (translate + scale) — and
 *      turns to the header's colour while the cover fades away under it.
 *   3. The cover unmounts and the header's wordmark, hidden until now,
 *      takes over in exactly the same place.
 *
 * Only on a fresh load of the home page — not when arriving at it from
 * another page of the site. Reduced motion skips it. If the script never
 * runs, the cover lifts itself after six seconds.
 */

/** When the write-in has finished, in ms from navigation start */
const WRITTEN_AT = 1400;
const HOLD = 300;
const FLY = 1100;
const EASE = "cubic-bezier(0.76, 0, 0.24, 1)";

export function IntroLogo() {
  const pathname = usePathname();
  // Decided once: the layout keeps this mounted across navigations, so
  // coming back to the home page later never replays it
  const [on, setOn] = useState(() => pathname === "/");
  const cover = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!on) return;
    const coverEl = cover.current;
    const markEl = mark.current;
    if (!coverEl || !markEl) return;

    const timers: number[] = [];
    const finish = () => setOn(false);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timers.push(window.setTimeout(finish, 0));
      return () => timers.forEach(clearTimeout);
    }

    // Start at the top, with the page held still under the cover
    const root = document.documentElement;
    const overflow = root.style.overflow;
    const gutter = root.style.scrollbarGutter;
    // Keep the scrollbar's room, so nothing shifts when it comes back
    root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
    const restoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const flyIn = Math.max(0, WRITTEN_AT + HOLD - performance.now());
    timers.push(
      window.setTimeout(() => {
        const target = document.getElementById("header-wordmark");
        if (!target) return finish();

        const from = markEl.getBoundingClientRect();
        const to = target.getBoundingClientRect();
        const scale = to.width / from.width;
        const dx = to.left + to.width / 2 - (from.left + from.width / 2);
        const dy = to.top + to.height / 2 - (from.top + from.height / 2);

        markEl.style.transition = `transform ${FLY}ms ${EASE}, color ${FLY}ms ${EASE}`;
        markEl.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
        markEl.style.color = getComputedStyle(target).color;
        coverEl.style.transition = `background-color ${Math.round(FLY * 0.85)}ms ${EASE}`;
        coverEl.style.backgroundColor = "transparent";

        timers.push(window.setTimeout(finish, FLY + 40));
      }, flyIn),
    );

    return () => {
      timers.forEach(clearTimeout);
      root.style.overflow = overflow;
      root.style.scrollbarGutter = gutter;
      history.scrollRestoration = restoration;
    };
  }, [on]);

  if (!on) return null;

  return (
    <div
      ref={cover}
      data-intro-cover
      aria-hidden="true"
      className="intro-cover fixed inset-0 z-[100] flex items-center justify-center bg-bone"
    >
      <div ref={mark} className="text-ink will-change-transform">
        <Wordmark label="" className="intro-write block w-[82vw] max-w-[1100px] lg:w-[64vw]" />
      </div>
    </div>
  );
}
