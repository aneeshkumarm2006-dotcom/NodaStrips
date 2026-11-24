"use client";

import { useEffect, useRef, useState } from "react";
import { HOME_FOOTER } from "@/lib/brand";
import { Emphasised } from "./Emphasised";
import { useReducedMotion } from "./sections/FlashMotion";
import { SubscribeForm } from "./SubscribeForm";

/**
 * The home footer's slicing game, after palmo.co.in's fruit game (third
 * Nov 2026 doc: "Can we have a similar concept but instead of fruits, it
 * is pills, gummies, tablets, bottles, cans (our competitor products)").
 *
 * As Palmo's: the whole footer is the board. Things are thrown up from
 * below the screen in small waves and fall back under gravity, turning as
 * they go; drawing the pointer quickly across one — no click needed, or a
 * sideways swipe on a phone — cuts it in two along the line of the stroke,
 * the halves tumbling apart in a spray of crumbs. The stroke leaves a
 * white blade trail ("white line"). A pill bottom right keeps the score
 * and three lives: once you have started playing, anything that falls
 * back uncut costs one, and losing all three restarts the round.
 *
 * Every object is drawn here in code — generic shapes, no real brand —
 * and drawn once, to a sprite, so a frame is only a handful of images.
 * The loop only runs while the footer is on screen; reduced motion leaves
 * the game out altogether.
 *
 * Nov 23 2026 doc:
 *   · as the game comes into view, "Discount slash activated / Swipe to
 *     slice" fills the board for a moment, as Palmo's "Slash activated";
 *   · bombs, as Palmo's — slicing one ends the round (a bomb that falls
 *     away uncut costs nothing);
 *   · reach 100 and the game stops for a sign-up form with the bigger
 *     discount, 15% off.
 *
 * Phones keep vertical swipes for scrolling (touch-action: pan-y), so a
 * sideways swipe slices and an upward one still scrolls the page back.
 */

type Kind = "capsule" | "gummy" | "tablet" | "bottle" | "can";

type Thing = {
  sprite: Sprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  /** Drawn size of the sprite box, px */
  box: number;
  /** Hit radius, px */
  r: number;
  bomb?: boolean;
};

type Half = Omit<Thing, "r"> & {
  /** The cut, in the sprite's own frame */
  cut: number;
  side: 1 | -1;
};

type Bit = { x: number; y: number; vx: number; vy: number; r: number; c: string; life: number; max: number };

type Sprite = { img: HTMLCanvasElement; crumb: string };

type Point = { x: number; y: number; t: number };

const LIVES = 3;
/** The fastest a stroke can move and still not cut, px/s */
const MIN_SPEED = 260;
/** How long the blade trail lingers, ms */
const TRAIL_MS = 140;
/** Sprite resolution — the largest an object is drawn, before DPR */
const SPRITE_PX = 150;
/** Share of throws that are bombs, after the first wave */
const BOMB_CHANCE = 0.14;
/** How long the banner holds, ms */
const BANNER_MS = 2200;

export function SliceGame() {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [best, setBest] = useState(0);
  const [over, setOver] = useState(false);
  const [boom, setBoom] = useState(false);
  const [banner, setBanner] = useState(false);
  const [won, setWon] = useState(false);
  /** Set by the loop: starts a fresh round after the win form closes */
  const restart = useRef<() => void>(() => {});

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    const zone = cv?.closest("[data-slice-zone]");
    if (reduced || !cv || !ctx || !zone) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sprites = makeSprites(dpr);
    const bombSprite = makeBomb(dpr);

    let W = 0;
    let H = 0;
    let rect = cv.getBoundingClientRect();
    // Where the board is, for pointer maths — cheap, so kept fresh on scroll
    const measure = () => {
      rect = cv.getBoundingClientRect();
    };
    const fit = () => {
      measure();
      W = rect.width;
      H = rect.height;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    };
    fit();

    const things: Thing[] = [];
    const halves: Half[] = [];
    const bits: Bit[] = [];
    const trail: Point[] = [];
    let checked = 0; // trail points already tested for cuts
    let nextWave = 0.6;
    let clock = 0;
    let points = 0;
    let left = LIVES;
    let armed = false; // lives only count once the visitor is playing
    let topScore = 0;
    let waves = 0;
    let flash = 0; // the bomb's white-out, s left
    let frozen = false; // the win form is open
    const timers: number[] = [];

    /* ------------------------------------------------------- input */

    const toLocal = (e: PointerEvent): Point => ({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      t: performance.now(),
    });
    const onMove = (e: PointerEvent) => {
      trail.push(toLocal(e));
    };
    // A fresh stroke never joins up with the last one
    const onBreak = () => {
      trail.length = 0;
      checked = 0;
    };
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerdown", onMove);
    cv.addEventListener("pointerleave", onBreak);
    cv.addEventListener("pointercancel", onBreak);
    const onUp = (e: PointerEvent) => e.pointerType !== "mouse" && onBreak();
    cv.addEventListener("pointerup", onUp);

    /* ------------------------------------------------------- world */

    const g = () => H * 1.25; // gravity, px/s²

    const spawn = (bomb = false) => {
      if (frozen) return;
      const sprite = bomb ? bombSprite : sprites[Math.floor(Math.random() * sprites.length)];
      const base = Math.min(140, Math.max(72, W * 0.07));
      const box = base * (0.85 + Math.random() * 0.3);
      const x = W * (0.1 + Math.random() * 0.8);
      const y = H + box;
      // Peak somewhere in the upper half of the board
      const peak = H * (0.12 + Math.random() * 0.4);
      const vy = -Math.sqrt(2 * g() * (y - peak));
      const flight = (2 * -vy) / g();
      const land = W * (0.25 + Math.random() * 0.5);
      things.push({
        sprite,
        x,
        y,
        vx: (land - x) / flight,
        vy,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 5,
        box,
        r: box * 0.42,
        bomb,
      });
    };

    const explode = (t: Thing) => {
      flash = 0.35;
      const cols = ["#ffb000", "#fd4f42", "#ffe9a8", "#2a2a2e"];
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 120 + Math.random() * 520;
        const life = 0.5 + Math.random() * 0.7;
        bits.push({
          x: t.x,
          y: t.y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 160,
          r: 2 + Math.random() * 4,
          c: cols[i % cols.length],
          life,
          max: life,
        });
      }
      setBoom(true);
      timers.push(window.setTimeout(() => setBoom(false), 1600));
      endRound();
    };

    const cut = (t: Thing, angle: number) => {
      if (t.bomb) return explode(t);
      const nx = Math.cos(angle + Math.PI / 2);
      const ny = Math.sin(angle + Math.PI / 2);
      const push = 70 + Math.random() * 60;
      for (const side of [1, -1] as const) {
        halves.push({
          sprite: t.sprite,
          box: t.box,
          x: t.x + nx * side * 3,
          y: t.y + ny * side * 3,
          vx: t.vx * 0.6 + nx * side * push,
          vy: Math.min(t.vy, 0) * 0.4 + ny * side * push - 60,
          rot: t.rot,
          vr: t.vr + side * (1.5 + Math.random() * 2),
          cut: angle - t.rot,
          side,
        });
      }
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 80 + Math.random() * 320;
        const life = 0.5 + Math.random() * 0.5;
        bits.push({
          x: t.x,
          y: t.y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 120,
          r: 1.5 + Math.random() * 3,
          c: t.sprite.crumb,
          life,
          max: life,
        });
      }
      points += 1;
      armed = true;
      setScore(points);
      if (points >= HOME_FOOTER.game.winAt) win();
    };

    const reset = () => {
      points = 0;
      left = LIVES;
      armed = false;
      setScore(0);
      setLives(LIVES);
    };

    // Round over: keep the best, start again
    const endRound = () => {
      topScore = Math.max(topScore, points);
      setBest(topScore);
      setOver(true);
      timers.push(window.setTimeout(() => setOver(false), 1800));
      // Whatever was still in the air goes, so a new round starts clean
      things.length = 0;
      reset();
    };

    const lose = () => {
      left -= 1;
      setLives(left);
      if (left <= 0) endRound();
    };

    // The bigger discount: stop the throws and open the form
    const win = () => {
      frozen = true;
      topScore = Math.max(topScore, points);
      setBest(topScore);
      things.length = 0;
      trail.length = 0;
      checked = 0;
      setWon(true);
    };

    restart.current = () => {
      frozen = false;
      nextWave = clock + 0.6;
      waves = 0;
      reset();
      setWon(false);
    };

    /** Shortest distance from (px,py) to the segment a→b */
    const toSegment = (px: number, py: number, a: Point, b: Point) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = dx * dx + dy * dy || 1;
      const k = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len));
      return Math.hypot(px - (a.x + k * dx), py - (a.y + k * dy));
    };

    const step = (dt: number) => {
      clock += dt;
      if (flash > 0) flash -= dt;
      if (!frozen && clock >= nextWave) {
        const n = 1 + Math.floor(Math.random() * (W < 640 ? 2 : 3));
        // At most one bomb a wave, and never in the first
        const bombAt = waves > 0 && Math.random() < BOMB_CHANCE * n ? Math.floor(Math.random() * n) : -1;
        for (let i = 0; i < n; i++) timers.push(window.setTimeout(() => spawn(i === bombAt), i * 140));
        nextWave = clock + 1.1 + Math.random() * 0.8;
        waves++;
      }

      const grav = g();
      for (const t of things) {
        t.vy += grav * dt;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        t.rot += t.vr * dt;
      }
      for (const h of halves) {
        h.vy += grav * dt;
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.rot += h.vr * dt;
      }
      for (const b of bits) {
        b.vy += grav * 0.6 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
      }

      // Cuts: every stroke segment since the last frame, if it was quick
      for (let i = Math.max(1, checked); i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const span = (b.t - a.t) / 1000 || 1 / 120;
        const speed = Math.hypot(b.x - a.x, b.y - a.y) / span;
        if (speed < MIN_SPEED) continue;
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        // A bomb or the win can clear the board mid-stroke
        for (let j = things.length - 1; j >= 0; j--) {
          const t = things[j];
          if (!t) continue;
          if (toSegment(t.x, t.y, a, b) <= t.r) {
            things.splice(j, 1);
            cut(t, angle);
          }
        }
      }
      checked = trail.length;

      // Retire what has fallen away
      for (let j = things.length - 1; j >= 0; j--) {
        const t = things[j];
        if (t.vy > 0 && t.y > H + t.box) {
          things.splice(j, 1);
          // A bomb left alone is the right call
          if (armed && !t.bomb) lose();
        }
      }
      for (let j = halves.length - 1; j >= 0; j--) {
        if (halves[j].y > H + halves[j].box) halves.splice(j, 1);
      }
      for (let j = bits.length - 1; j >= 0; j--) {
        if (bits[j].life <= 0) bits.splice(j, 1);
      }

      // The trail only keeps its last moments
      const now = performance.now();
      let drop = 0;
      while (drop < trail.length - 1 && now - trail[drop].t > TRAIL_MS) drop++;
      if (drop) {
        trail.splice(0, drop);
        checked = Math.max(0, checked - drop);
      }
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      for (const t of things) {
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(t.rot);
        ctx.drawImage(t.sprite.img, -t.box / 2, -t.box / 2, t.box, t.box);
        ctx.restore();
      }

      for (const h of halves) {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot);
        // Keep one side of the cut line, in the sprite's own frame
        ctx.save();
        ctx.rotate(h.cut);
        ctx.beginPath();
        ctx.rect(-h.box, h.side > 0 ? 0 : -h.box, h.box * 2, h.box);
        ctx.restore();
        ctx.clip();
        ctx.drawImage(h.sprite.img, -h.box / 2, -h.box / 2, h.box, h.box);
        ctx.restore();
      }

      for (const b of bits) {
        ctx.globalAlpha = Math.max(0, b.life / b.max);
        ctx.fillStyle = b.c;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // The bomb's flash
      if (flash > 0) {
        ctx.fillStyle = `rgba(255,236,200,${0.55 * (flash / 0.35)})`;
        ctx.fillRect(0, 0, W, H);
      }

      // The blade — a white stroke that tapers away behind the pointer
      if (trail.length > 1) {
        const now = performance.now();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowColor = "rgba(255,255,255,0.8)";
        ctx.shadowBlur = 14;
        for (let i = 1; i < trail.length; i++) {
          const a = trail[i - 1];
          const b = trail[i];
          const fresh = 1 - Math.min(1, (now - b.t) / TRAIL_MS);
          if (fresh <= 0) continue;
          ctx.strokeStyle = `rgba(255,255,255,${0.95 * fresh})`;
          ctx.lineWidth = 1 + 6 * fresh;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
      }
    };

    /* -------------------------------------------------------- loop */

    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      const dt = last ? Math.min(1 / 30, (now - last) / 1000) : 1 / 60;
      last = now;
      step(dt);
      draw();
      frame = requestAnimationFrame(loop);
    };
    const play = () => {
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(loop);
    };
    const pause = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    // Only while the footer is showing
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : pause()));
    io.observe(zone);

    // "Discount slash activated", each time the game comes into view
    let bannerTimer = 0;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || frozen) return;
        setBanner(true);
        window.clearTimeout(bannerTimer);
        bannerTimer = window.setTimeout(() => setBanner(false), BANNER_MS);
      },
      { threshold: 0.6 },
    );
    seen.observe(zone);
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    window.addEventListener("scroll", measure, { passive: true });

    return () => {
      pause();
      io.disconnect();
      seen.disconnect();
      window.clearTimeout(bannerTimer);
      timers.forEach((t) => window.clearTimeout(t));
      ro.disconnect();
      window.removeEventListener("scroll", measure);
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerdown", onMove);
      cv.removeEventListener("pointerleave", onBreak);
      cv.removeEventListener("pointercancel", onBreak);
      cv.removeEventListener("pointerup", onUp);
    };
  }, [reduced]);

  if (reduced) return null;

  return (
    <>
      <canvas
        ref={canvas}
        role="img"
        aria-label={HOME_FOOTER.game.label}
        className="absolute inset-0 z-10 h-full w-full cursor-crosshair [touch-action:pan-y]"
      />

      {/* Palmo's "Slash activated", over the board for a moment */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[25] flex flex-col items-center justify-center bg-navy/55 text-center transition-opacity duration-700 [transition-timing-function:var(--ease-quiet)]"
        style={{ opacity: banner ? 1 : 0 }}
      >
        <p
          className="px-6 font-futura text-[clamp(2.25rem,7vw,7rem)] font-light uppercase leading-[0.95] tracking-[-0.01em] text-gilt transition-transform duration-700 [transition-timing-function:var(--ease-quiet)]"
          style={{ transform: banner ? "none" : "scale(0.96)" }}
        >
          {HOME_FOOTER.game.banner}
        </p>
        <p className="caps-wide mt-6 text-xs tracking-[0.4em] text-white/80 md:text-sm">
          {HOME_FOOTER.game.bannerSub}
        </p>
      </div>

      {/* A sliced bomb */}
      <p
        aria-live="assertive"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-[25] -translate-y-1/2 text-center font-futura text-[clamp(1.75rem,4vw,3.5rem)] font-light text-white transition-opacity duration-300"
        style={{ opacity: boom ? 1 : 0 }}
      >
        {boom ? HOME_FOOTER.game.boom : ""}
      </p>

      {/* 100 reached: the bigger discount */}
      {won && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="game-win-heading"
          className="absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-navy/80 px-4 py-8 backdrop-blur-md"
        >
          <div className="flex w-full max-w-[29rem] flex-col">
            <h2
              id="game-win-heading"
              className="display text-[clamp(2rem,3.4vw,2.75rem)] leading-[1] text-white"
            >
              <Emphasised text={HOME_FOOTER.game.win.title} />
            </h2>
            <p className="mt-3 text-[0.9375rem] font-light text-white/80">
              {HOME_FOOTER.game.win.body}
            </p>
            <SubscribeForm className="mt-6 w-full" />
            <button
              type="button"
              onClick={() => restart.current()}
              className="caps-wide mt-6 self-start text-xs tracking-[0.2em] text-white/75 underline-offset-4 hover:text-white hover:underline"
            >
              {HOME_FOOTER.game.win.again}
            </button>
          </div>
        </div>
      )}

      {/* Score and lives, as Palmo's pill — bottom right, or on phones
          just above the name, clear of it */}
      <div
        aria-live="polite"
        className="absolute bottom-[calc(7.4rem+25.2vw)] left-1/2 z-30 flex -translate-x-1/2 select-none items-center gap-3 rounded-full border border-white/15 bg-navy/85 px-4 py-2 backdrop-blur-md md:bottom-[2vw] md:left-auto md:right-[3vw] md:translate-x-0 md:px-[1.2vw] md:py-[0.55vw]"
      >
        <p className="flex items-baseline gap-2 font-futura leading-none">
          <span className="text-xs font-medium uppercase tracking-[0.1em] text-white/70 md:text-[clamp(0.7rem,0.95vw,0.95rem)]">
            {over ? HOME_FOOTER.game.best : HOME_FOOTER.game.score}
          </span>
          <span className="min-w-[1.5ch] text-xl font-bold tabular-nums tracking-tight text-white md:text-[clamp(1.1rem,1.6vw,1.6rem)]">
            {over ? best : score}
          </span>
        </p>
        <span aria-hidden="true" className="h-3.5 w-px bg-white/20 md:h-[1.2vw]" />
        <span className="flex items-center gap-1.5" aria-label={`${lives} of ${LIVES} lives left`}>
          {Array.from({ length: LIVES }, (_, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 md:h-[0.45vw] md:min-h-1.5 md:w-[0.45vw] md:min-w-1.5 ${
                i < lives ? "bg-ignite" : "bg-white/25"
              }`}
            />
          ))}
        </span>
      </div>
    </>
  );
}

/* ================================================================ */
/* The sprites — every competitor format, drawn once                 */

type Draw = (c: CanvasRenderingContext2D, s: number) => string;

function makeSprites(dpr: number): Sprite[] {
  const kinds: [Kind, Draw][] = [
    ["capsule", (c, s) => capsule(c, s, "#e8564a", "#f4f1ea")],
    ["capsule", (c, s) => capsule(c, s, "#3b6fd8", "#f4f1ea")],
    ["capsule", (c, s) => capsule(c, s, "#f2b632", "#c7462f")],
    ["gummy", (c, s) => gummy(c, s, "#ff6b4a")],
    ["gummy", (c, s) => gummy(c, s, "#ffb000")],
    ["gummy", (c, s) => gummy(c, s, "#3fbf6b")],
    ["gummy", (c, s) => gummy(c, s, "#e0407a")],
    ["tablet", (c, s) => tablet(c, s, false)],
    ["tablet", (c, s) => tablet(c, s, true)],
    ["bottle", (c, s) => bottle(c, s, "#8a4a17", "#f4f4f0", "#f4f4f0", "#2f8f5b")],
    ["bottle", (c, s) => bottle(c, s, "#f1f1ee", "#2f6f4f", "#e9e3d3", "#d4562a")],
    ["can", (c, s) => can(c, s, "#1d1d1f", "#c7ff3a")],
    ["can", (c, s) => can(c, s, "#2346d8", "#e9eef7")],
    ["can", (c, s) => can(c, s, "#e3262f", "#ffd23a")],
  ];

  return kinds.map(([, draw]) => {
    const img = document.createElement("canvas");
    img.width = img.height = Math.round(SPRITE_PX * dpr);
    const c = img.getContext("2d")!;
    c.scale(dpr, dpr);
    c.translate(SPRITE_PX / 2, SPRITE_PX / 2);
    // Objects fill ~80% of their box; the rest is room to turn
    const crumb = draw(c, SPRITE_PX * 0.8);
    return { img, crumb };
  });
}

/** Palmo-style bomb: a round black shell, a cap, a fuse and its spark */
function makeBomb(dpr: number): Sprite {
  const img = document.createElement("canvas");
  img.width = img.height = Math.round(SPRITE_PX * dpr);
  const c = img.getContext("2d")!;
  c.scale(dpr, dpr);
  c.translate(SPRITE_PX / 2, SPRITE_PX / 2);
  const s = SPRITE_PX * 0.8;
  const R = s * 0.34;
  const cy = s * 0.08;
  // Shell
  const g = c.createRadialGradient(-R * 0.35, cy - R * 0.4, R * 0.1, 0, cy, R);
  g.addColorStop(0, "#5a5a63");
  g.addColorStop(0.45, "#26262b");
  g.addColorStop(1, "#0b0b0d");
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, cy, R, 0, Math.PI * 2);
  c.fill();
  // Cap
  c.fillStyle = "#3b3b42";
  c.beginPath();
  c.roundRect(-R * 0.28, cy - R - R * 0.22, R * 0.56, R * 0.3, 3);
  c.fill();
  // Fuse
  c.strokeStyle = "#c9a56b";
  c.lineWidth = 3;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(0, cy - R - R * 0.2);
  c.quadraticCurveTo(R * 0.25, cy - R * 1.6, R * 0.6, cy - R * 1.55);
  c.stroke();
  // Spark
  const sx = R * 0.62;
  const sy = cy - R * 1.56;
  const sp = c.createRadialGradient(sx, sy, 0, sx, sy, R * 0.35);
  sp.addColorStop(0, "#fff6d0");
  sp.addColorStop(0.35, "#ffb000");
  sp.addColorStop(1, "rgba(253,79,66,0)");
  c.fillStyle = sp;
  c.beginPath();
  c.arc(sx, sy, R * 0.35, 0, Math.PI * 2);
  c.fill();
  // Shine
  c.fillStyle = "rgba(255,255,255,0.22)";
  c.beginPath();
  c.ellipse(-R * 0.38, cy - R * 0.38, R * 0.2, R * 0.12, -0.7, 0, Math.PI * 2);
  c.fill();
  return { img, crumb: "#2a2a2e" };
}

function shade(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, a = 0.18) {
  const g = c.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, `rgba(0,0,0,${a})`);
  g.addColorStop(0.35, "rgba(255,255,255,0.12)");
  g.addColorStop(0.6, "rgba(255,255,255,0)");
  g.addColorStop(1, `rgba(0,0,0,${a * 1.4})`);
  return g;
}

/** A two-tone hard capsule, lying along x */
function capsule(c: CanvasRenderingContext2D, s: number, a: string, b: string) {
  const L = s;
  const W = s * 0.4;
  const r = W / 2;
  c.save();
  c.beginPath();
  c.roundRect(-L / 2, -W / 2, L, W, r);
  c.clip();
  c.fillStyle = a;
  c.fillRect(-L / 2, -W / 2, L / 2 + 2, W);
  c.fillStyle = b;
  c.fillRect(0, -W / 2, L / 2, W);
  // Round body shading, top to bottom
  const g = c.createLinearGradient(0, -W / 2, 0, W / 2);
  g.addColorStop(0, "rgba(255,255,255,0.35)");
  g.addColorStop(0.35, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(0,0,0,0.22)");
  c.fillStyle = g;
  c.fillRect(-L / 2, -W / 2, L, W);
  // The seam where the halves overlap
  c.fillStyle = "rgba(0,0,0,0.14)";
  c.fillRect(-1, -W / 2, 2.5, W);
  c.restore();
  return a;
}

/** A gummy bear — circles and ellipses filled as one body */
function gummy(c: CanvasRenderingContext2D, s: number, col: string) {
  const u = s / 10;
  const body = new Path2D();
  const blob = (x: number, y: number, rx: number, ry = rx) => {
    body.moveTo(x + rx, y);
    body.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  };
  blob(0, -2.5 * u, 2.3 * u, 2.1 * u); // head
  blob(-1.75 * u, -4.2 * u, 0.95 * u); // ears
  blob(1.75 * u, -4.2 * u, 0.95 * u);
  blob(0, 1.3 * u, 2.7 * u, 3.0 * u); // body
  blob(-2.65 * u, -0.1 * u, 1.0 * u, 1.15 * u); // arms
  blob(2.65 * u, -0.1 * u, 1.0 * u, 1.15 * u);
  blob(-1.55 * u, 3.8 * u, 1.35 * u, 1.2 * u); // feet
  blob(1.55 * u, 3.8 * u, 1.35 * u, 1.2 * u);

  const g = c.createRadialGradient(-u, -2 * u, u * 0.5, 0, 0, 6 * u);
  g.addColorStop(0, "rgba(255,255,255,0.55)");
  g.addColorStop(0.25, col);
  g.addColorStop(1, col);
  c.globalAlpha = 0.94;
  c.fillStyle = g;
  c.fill(body, "nonzero");
  c.globalAlpha = 1;
  c.strokeStyle = "rgba(0,0,0,0.12)";
  c.lineWidth = 1;
  c.stroke(body);
  // Sugar-glass highlights
  c.fillStyle = "rgba(255,255,255,0.45)";
  c.beginPath();
  c.ellipse(-0.8 * u, -3.3 * u, 0.7 * u, 0.4 * u, -0.5, 0, Math.PI * 2);
  c.ellipse(-1.2 * u, 0.3 * u, 0.5 * u, 1.1 * u, 0.2, 0, Math.PI * 2);
  c.fill();
  return col;
}

/** A pressed tablet — round, or an oblong caplet — with its score line */
function tablet(c: CanvasRenderingContext2D, s: number, oblong: boolean) {
  const path = new Path2D();
  if (oblong) path.roundRect(-s * 0.46, -s * 0.21, s * 0.92, s * 0.42, s * 0.21);
  else path.arc(0, 0, s * 0.38, 0, Math.PI * 2);

  const g = c.createRadialGradient(-s * 0.1, -s * 0.12, s * 0.05, 0, 0, s * 0.5);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.7, oblong ? "#f1e9dc" : "#ecebe6");
  g.addColorStop(1, oblong ? "#d9cdb8" : "#cfcdc6");
  c.fillStyle = g;
  c.fill(path);
  c.strokeStyle = "rgba(0,0,0,0.12)";
  c.lineWidth = 1.2;
  c.stroke(path);
  // The bevel and the score line
  c.strokeStyle = "rgba(255,255,255,0.8)";
  c.lineWidth = 2;
  c.beginPath();
  if (oblong) c.roundRect(-s * 0.42, -s * 0.17, s * 0.84, s * 0.34, s * 0.17);
  else c.arc(0, 0, s * 0.32, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = "rgba(0,0,0,0.18)";
  c.lineWidth = 2;
  c.beginPath();
  if (oblong) {
    c.moveTo(0, -s * 0.15);
    c.lineTo(0, s * 0.15);
  } else {
    c.moveTo(-s * 0.3, 0);
    c.lineTo(s * 0.3, 0);
  }
  c.stroke();
  return "#f4f2ec";
}

/** A supplement bottle: cap, shoulder, body and wrap-around label */
function bottle(
  c: CanvasRenderingContext2D,
  s: number,
  bodyCol: string,
  capCol: string,
  labelCol: string,
  stripe: string,
) {
  // Cap, with its grip ridges
  c.fillStyle = capCol;
  c.beginPath();
  c.roundRect(-s * 0.21, -s * 0.5, s * 0.42, s * 0.17, s * 0.03);
  c.fill();
  c.strokeStyle = "rgba(0,0,0,0.12)";
  c.lineWidth = 1;
  for (let x = -s * 0.17; x < s * 0.2; x += s * 0.045) {
    c.beginPath();
    c.moveTo(x, -s * 0.48);
    c.lineTo(x, -s * 0.35);
    c.stroke();
  }
  // Neck and body
  c.fillStyle = bodyCol;
  c.beginPath();
  c.roundRect(-s * 0.17, -s * 0.35, s * 0.34, s * 0.1, s * 0.02);
  c.roundRect(-s * 0.3, -s * 0.28, s * 0.6, s * 0.78, s * 0.09);
  c.fill();
  // Label
  c.fillStyle = labelCol;
  c.fillRect(-s * 0.3, -s * 0.1, s * 0.6, s * 0.4);
  c.fillStyle = stripe;
  c.fillRect(-s * 0.3, -s * 0.1, s * 0.6, s * 0.07);
  c.fillStyle = "rgba(0,0,0,0.28)";
  c.fillRect(-s * 0.18, s * 0.04, s * 0.36, s * 0.05);
  c.fillRect(-s * 0.14, s * 0.13, s * 0.28, s * 0.03);
  c.fillRect(-s * 0.14, s * 0.19, s * 0.2, s * 0.03);
  // Roundness
  c.fillStyle = shade(c, -s * 0.3, 0, s * 0.6, 0);
  c.beginPath();
  c.roundRect(-s * 0.3, -s * 0.28, s * 0.6, s * 0.78, s * 0.09);
  c.fill();
  return bodyCol === "#f1f1ee" ? "#f4f2ec" : "#c98a4b";
}

/** A slim energy-drink can: rims, a bold band, a metal sheen */
function can(c: CanvasRenderingContext2D, s: number, bodyCol: string, band: string) {
  const w = s * 0.46;
  const h = s * 0.96;
  const body = new Path2D();
  body.roundRect(-w / 2, -h / 2, w, h, s * 0.06);
  c.fillStyle = bodyCol;
  c.fill(body);

  c.save();
  c.clip(body);
  // A diagonal flash across the can
  c.fillStyle = band;
  c.beginPath();
  c.moveTo(-w / 2, h * 0.02);
  c.lineTo(w / 2, -h * 0.18);
  c.lineTo(w / 2, -h * 0.02);
  c.lineTo(-w / 2, h * 0.18);
  c.closePath();
  c.fill();
  // Rims, top and bottom, in bare metal
  const metal = c.createLinearGradient(-w / 2, 0, w / 2, 0);
  metal.addColorStop(0, "#8d9198");
  metal.addColorStop(0.4, "#eef0f3");
  metal.addColorStop(1, "#7c8087");
  c.fillStyle = metal;
  c.fillRect(-w / 2, -h / 2, w, h * 0.07);
  c.fillRect(-w / 2, h / 2 - h * 0.06, w, h * 0.06);
  // Sheen
  c.fillStyle = shade(c, -w / 2, 0, w, 0, 0.3);
  c.fillRect(-w / 2, -h / 2, w, h);
  c.restore();
  return band;
}
