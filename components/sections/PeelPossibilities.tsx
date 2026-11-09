"use client";

import { useEffect, useRef, useState } from "react";
import { PEEL } from "@/lib/brand";
import { useReducedMotion } from "./FlashMotion";

/**
 * Peel the Possibilities — after Thoughtfully Selected, on the look of
 * drinkzoi.co's "A taste above the rest" (third Nov 2026 doc). Zoi draws
 * it in WebGL: a dark field of soft colour that drifts and swells behind
 * enormous thin white capitals. The blur lives in this section only —
 * "do not replicate this blurry animation to anywhere else".
 *
 *   FIELD   a canvas drawn at a tenth of the size and stretched, so the
 *           browser's scaling does the blurring for nothing: a dark
 *           burnt-umber ground with five soft bodies — washes, dark pools
 *           and one hot orange spot — each on its own slow orbit, and a
 *           sixth glow that eases after the pointer.
 *           It only runs while the section is on screen.
 *   TYPE    PEEL / THE / POSSIBILITIES., white Futura capitals sized to
 *           the width of the screen, coming into focus out of a heavy blur
 *           one line after another each time the section comes into view.
 *
 * Reduced motion: one still frame of the field, the type already sharp.
 */

/**
 * The ground and the bodies drifting over it, in Zoi's orange variant:
 * broad burnt-umber washes, two pools of near-black, and one hot spot.
 * Drawn in this order, each over the last.
 */
const GROUND = "#2a1007";
const BODIES = [
  { c: "118,46,17", a: 0.8, r: 0.8, ax: 0.22, ay: 0.28, sx: 0.04, sy: 0.05, p: 4.4 },
  { c: "170,70,26", a: 0.7, r: 0.62, ax: 0.3, ay: 0.22, sx: 0.05, sy: 0.07, p: 1.7 },
  { c: "22,8,3", a: 0.8, r: 0.42, ax: 0.34, ay: 0.3, sx: 0.06, sy: 0.05, p: 0.4 },
  { c: "34,12,5", a: 0.7, r: 0.36, ax: 0.3, ay: 0.26, sx: 0.08, sy: 0.06, p: 3.3 },
  { c: "214,100,42", a: 0.9, r: 0.44, ax: 0.26, ay: 0.2, sx: 0.07, sy: 0.09, p: 5.6 },
] as const;
const POINTER_BODY = "226,112,52";

/** Resolution of the field, against the section's size */
const SCALE = 0.1;

export function PeelPossibilities() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  // Any of it on screen — runs the field
  const [inView, setInView] = useState(false);
  // A third of it on screen — brings the type into focus; reset once the
  // section has gone, so it plays again on the way back
  const [focusIn, setFocusIn] = useState(false);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.intersectionRatio >= 0.35) setFocusIn(true);
        else if (!entry.isIntersecting) setFocusIn(false);
      },
      { threshold: [0, 0.35] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = section.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;

    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.tx = (e.clientX - r.left) / r.width;
      pointer.ty = (e.clientY - r.top) / r.height;
    };

    const size = () => {
      cv.width = Math.max(32, Math.round(el.clientWidth * SCALE));
      cv.height = Math.max(32, Math.round(el.clientHeight * SCALE));
    };

    const draw = (t: number) => {
      const w = cv.width;
      const h = cv.height;
      const m = Math.max(w, h);
      ctx.fillStyle = GROUND;
      ctx.fillRect(0, 0, w, h);

      const body = (x: number, y: number, r: number, c: string, a: number) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${c},${a})`);
        g.addColorStop(0.55, `rgba(${c},${a * 0.45})`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      };

      for (const b of BODIES) {
        const x = w * (0.5 + b.ax * Math.sin(t * b.sx + b.p));
        const y = h * (0.5 + b.ay * Math.cos(t * b.sy + b.p * 1.3));
        // Each body breathes a little as it drifts
        const r = m * b.r * (0.9 + 0.12 * Math.sin(t * 0.3 + b.p));
        body(x, y, r, b.c, b.a);
      }

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      body(pointer.x * w, pointer.y * h, m * 0.26, POINTER_BODY, 0.4);

      // Deep shadow pooling in the corners, as Zoi's field has
      const v = ctx.createRadialGradient(w / 2, h / 2, m * 0.2, w / 2, h / 2, m * 0.75);
      v.addColorStop(0, "rgba(10,4,2,0)");
      v.addColorStop(1, "rgba(10,4,2,0.7)");
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, w, h);
    };

    size();
    const ro = new ResizeObserver(() => {
      size();
      if (reduced || !inView) draw(4);
    });
    ro.observe(el);

    if (reduced || !inView) {
      draw(4);
      return () => ro.disconnect();
    }

    let frame = 0;
    const start = performance.now();
    const loop = (now: number) => {
      draw(8 + (now - start) / 1000);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    el.addEventListener("pointermove", onMove);

    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", onMove);
      ro.disconnect();
    };
  }, [reduced, inView]);

  const focused = focusIn || reduced;

  return (
    <section
      ref={section}
      aria-label={PEEL.lines.join(" ")}
      className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-[#2a1007] py-24 text-white"
    >
      {/* The field — scaled past the edges so the stretched blur never
          shows a hard border */}
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="absolute inset-0 -z-10 h-full w-full scale-110 blur-2xl"
      />

      <h2 aria-hidden="true" className="w-full px-[2vw] text-center font-futura font-normal uppercase">
        {PEEL.lines.map((line, i) => (
          <span
            key={line}
            className="block leading-[0.98] tracking-[-0.01em]"
            style={{
              // Every line at one size, set so the longest fills the screen
              fontSize: "min(14.6vw, 24svh)",
              opacity: focused ? 1 : 0,
              filter: focused ? "blur(0px)" : "blur(28px)",
              transform: focused ? "scale(1)" : "scale(1.08)",
              transition: reduced
                ? "none"
                : `opacity 1.2s var(--ease-quiet) ${i * 180}ms, filter 1.6s var(--ease-quiet) ${i * 180}ms, transform 1.8s var(--ease-quiet) ${i * 180}ms`,
            }}
          >
            {line}
          </span>
        ))}
      </h2>
    </section>
  );
}
