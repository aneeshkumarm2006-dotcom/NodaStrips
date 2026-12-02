"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { HOME_FOOTER, SIGNUP } from "@/lib/brand";
import { Emphasised } from "./Emphasised";
import { useReducedMotion } from "./sections/FlashMotion";
import { Wordmark } from "./Wordmark";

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
 *   · bombs, as Palmo's. Nov 30 2026: slicing one no longer ends the
 *     round — it blows away everything else in the air, a point for each
 *     ("to have multiple items blown away not to end the game"); a bomb
 *     that falls away uncut costs nothing;
 *   · reach 100 and the game stops for a sign-up form with the bigger
 *     discount, 15% off.
 *
 * Phones keep vertical swipes for scrolling (touch-action: pan-y), so a
 * sideways swipe slices and an upward one still scrolls the page back.
 */

type Kind = "capsule" | "gummy" | "tablet" | "bottle" | "jar" | "pouch" | "can";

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
  /** Points from the last bomb, while its line shows */
  const [boom, setBoom] = useState<number | null>(null);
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
    let wonOnce = false; // only pop the win modal once per round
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

    const burst = (x: number, y: number) => {
      flash = 0.35;
      const cols = ["#ffb000", "#fd4f42", "#ffe9a8", "#2a2a2e"];
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 120 + Math.random() * 520;
        const life = 0.5 + Math.random() * 0.7;
        bits.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 160,
          r: 2 + Math.random() * 4,
          c: cols[i % cols.length],
          life,
          max: life,
        });
      }
    };

    // A sliced bomb takes everything else in the air with it, a point each
    let boomTimer = 0;
    const explode = (t: Thing) => {
      burst(t.x, t.y);
      armed = true;
      const caught = things.splice(0);
      let n = 0;
      for (const o of caught) {
        if (o.bomb) {
          burst(o.x, o.y);
          continue;
        }
        n++;
        // Each piece flies off away from the blast
        cut(o, Math.atan2(o.y - t.y, o.x - t.x) + Math.PI / 2);
      }
      setBoom(n);
      window.clearTimeout(boomTimer);
      boomTimer = window.setTimeout(() => setBoom(null), 1400);
      timers.push(boomTimer);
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
      if (!wonOnce && points >= HOME_FOOTER.game.winAt) {
        wonOnce = true;
        win();
      }
    };

    const reset = () => {
      points = 0;
      left = LIVES;
      armed = false;
      wonOnce = false;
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

    // "Keep playing": resume from the player's existing score without resetting
    restart.current = () => {
      frozen = false;
      nextWave = clock + 0.6;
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
          className="px-6 font-futura text-[clamp(2.25rem,7vw,7rem)] font-light uppercase leading-[0.95] tracking-[-0.01em] text-energy transition-transform duration-700 [transition-timing-function:var(--ease-quiet)]"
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
        aria-live="polite"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-[25] -translate-y-1/2 text-center font-futura text-[clamp(1.75rem,4vw,3.5rem)] font-light text-white transition-opacity duration-300"
        style={{ opacity: boom !== null ? 1 : 0 }}
      >
        {boom === null
          ? ""
          : boom > 0
            ? HOME_FOOTER.game.boom.replace("{n}", String(boom))
            : HOME_FOOTER.game.boomEmpty}
      </p>

      {/* Goal hint: "Reach 30 to receive 30% off" */}
      <div className="pointer-events-none absolute bottom-[calc(10.6rem+25.2vw)] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-sans text-xs font-medium tracking-[0.06em] text-white/90 backdrop-blur-md md:bottom-auto md:left-auto md:right-[3.5vw] md:top-[max(9.5vw,5.5rem)] md:translate-x-0">
        {HOME_FOOTER.game.goal}
      </div>

      {/* 30 reached: 30% off two-step popup with 30-second countdown */}
      {won && <WinPopup onKeepPlaying={() => restart.current()} />}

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
/* The 30% off win popup — 30s countdown + email-then-phone flow    */

function WinPopup({ onKeepPlaying }: { onKeepPlaying: () => void }) {
  const W = HOME_FOOTER.game.win;
  const id = useId();
  const [seconds, setSeconds] = useState(30);
  const [step, setStep] = useState<"email" | "phone" | "done">("email");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // 30-second countdown; stops at 00:00 and intentionally does nothing when it reaches 00:00
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const formattedTime = `00:${String(seconds).padStart(2, "0")}`;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="game-win-heading"
      className="absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-navy/80 px-4 py-8 backdrop-blur-md"
    >
      <div className="relative flex w-full max-w-[26rem] flex-col items-center rounded-[24px] bg-butter px-6 py-8 text-center text-ink shadow-[0_32px_80px_-24px_rgba(0,0,0,0.6)] sm:px-9 sm:py-10">
        <button
          type="button"
          onClick={onKeepPlaying}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-ink/65 transition-colors hover:bg-ink/5 hover:text-ink"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
            <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.3" />
          </svg>
        </button>

        <Wordmark className="h-7 text-ink" />

        {/* 30-second countdown pill */}
        <div
          aria-live="off"
          className="mt-4 inline-flex items-center justify-center rounded-full bg-ink px-5 py-1.5 font-display text-[1.5rem] font-light leading-none tabular-nums tracking-[0.04em] text-white"
        >
          {formattedTime}
        </div>

        {step === "email" && (
          <>
            <h2
              id="game-win-heading"
              className="display mt-5 text-[clamp(2.1rem,3.6vw,2.85rem)] leading-[1.02] text-ink"
            >
              <Emphasised text={W.title} />
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!email.trim()) return;
                setStep("phone");
              }}
              className="mt-6 flex w-full flex-col gap-3"
            >
              <label htmlFor={`${id}-email`} className="sr-only">
                {SIGNUP.fields.email}
              </label>
              <input
                id={`${id}-email`}
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={W.emailPlaceholder}
                className="h-12 w-full rounded-full border border-ink/70 bg-white px-5 text-center font-sans text-xs tracking-[0.08em] text-ink outline-none placeholder:text-ink/55 focus:border-ink"
              />
              <button
                type="submit"
                className="h-12 w-full rounded-full bg-ink px-6 font-sans text-xs font-medium uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90"
              >
                {W.emailAction}
              </button>
            </form>

            <p className="mt-3 text-[0.6875rem] leading-snug text-ink/60">{W.finePrint}</p>
          </>
        )}

        {step === "phone" && (
          <>
            <h2
              id="game-win-heading"
              className="display mt-5 text-[clamp(2rem,3.4vw,2.6rem)] leading-[1.02] text-ink"
            >
              {W.phoneTitle}
            </h2>
            <p className="mt-2 font-sans text-sm text-ink/85">{W.phoneSub}</p>
            <p className="mt-3 max-w-[21rem] text-[0.6875rem] leading-[1.4] text-ink/65">
              {SIGNUP.consent}{" "}
              <Link href={SIGNUP.privacy.href} className="underline underline-offset-2">
                {SIGNUP.privacy.label}
              </Link>
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!phone.trim()) return;
                setStep("done");
              }}
              className="mt-5 flex w-full flex-col gap-3"
            >
              <label htmlFor={`${id}-phone`} className="sr-only">
                {SIGNUP.fields.phone}
              </label>
              <input
                id={`${id}-phone`}
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={W.phonePlaceholder}
                className="h-12 w-full rounded-full border border-ink/70 bg-white px-5 text-center font-sans text-xs tracking-[0.08em] text-ink outline-none placeholder:text-ink/55 focus:border-ink"
              />
              <button
                type="submit"
                className="h-12 w-full rounded-full bg-ink px-6 font-sans text-xs font-medium uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90"
              >
                {W.phoneAction}
              </button>
            </form>

            <p className="mt-3 text-[0.6875rem] leading-snug text-ink/60">{W.finePrint}</p>
          </>
        )}

        {step === "done" && (
          <>
            <h2
              id="game-win-heading"
              className="display mt-5 text-[clamp(1.85rem,3vw,2.35rem)] leading-[1.08] text-ink"
            >
              <Emphasised text={W.title} />
            </h2>
            <p className="mt-3 max-w-[19rem] text-sm leading-relaxed text-ink/80">{W.done}</p>
            <p className="mt-3 text-[0.6875rem] leading-snug text-ink/60">{W.finePrint}</p>
          </>
        )}

        <button
          type="button"
          onClick={onKeepPlaying}
          className="caps-wide mt-5 text-[0.6875rem] tracking-[0.2em] text-ink/70 underline-offset-4 hover:text-ink hover:underline"
        >
          {W.again}
        </button>
      </div>
    </div>
  );
}

/* ================================================================ */
/* The sprites — every competitor format, drawn once                 */

type Draw = (c: CanvasRenderingContext2D, s: number) => string;

function makeSprites(dpr: number): Sprite[] {
  // Nov 30 2026 doc: "The can and gummies and cans look a bit fake. Can
  // we resemble them to actual products… without actually using their
  // names?" Each is drawn after a real competitor's look — no names, no
  // logos, no wording:
  //   the slim silver-and-blue energy can with a sun disc   (Red Bull)
  //   the tall white can under a loud colour band           (Celsius)
  //   the pastel sparkling can                               (Bloom)
  //   the matte white bottle with a soft-coloured label      (Arrae)
  //   the clear tinted jar of gummies                        (Lemme)
  //   the flat foil liquid pouch                             (Cymbiotika)
  //   sugar-dusted, translucent gummy bears
  const kinds: [Kind, Draw][] = [
    ["capsule", (c, s) => capsule(c, s, "#e8564a", "#f4f1ea")],
    ["capsule", (c, s) => capsule(c, s, "#3b6fd8", "#f4f1ea")],
    ["capsule", (c, s) => capsule(c, s, "#f2b632", "#c7462f")],
    ["gummy", (c, s) => gummy(c, s, "#ff5a3c")],
    ["gummy", (c, s) => gummy(c, s, "#ffb21a")],
    ["gummy", (c, s) => gummy(c, s, "#47c26b")],
    ["gummy", (c, s) => gummy(c, s, "#e23f7d")],
    ["tablet", (c, s) => tablet(c, s, false)],
    ["tablet", (c, s) => tablet(c, s, true)],
    ["can", (c, s) => energyCan(c, s)],
    ["can", (c, s) => tallCan(c, s, "#ff5f1f")],
    ["can", (c, s) => tallCan(c, s, "#c4e537")],
    ["can", (c, s) => sparklingCan(c, s, "#f6b7c8", "#fcd7b5")],
    ["can", (c, s) => sparklingCan(c, s, "#c9b8f0", "#f3c9e6")],
    ["bottle", (c, s) => matteBottle(c, s, "#b9c9a6")],
    ["bottle", (c, s) => matteBottle(c, s, "#efc3b2")],
    ["jar", (c, s) => gummyJar(c, s, "#7b4fc9", ["#ff7aa8", "#ffd166", "#b38cff"])],
    ["pouch", (c, s) => pouch(c, s, "#1f596b", "#c95412")],
    ["pouch", (c, s) => pouch(c, s, "#c95a2b", "#e2a52c")],
    ["pouch", (c, s) => pouch(c, s, "#e6d992", "#d88918")],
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

/** A gummy bear — one translucent body, darker at the rim, lit from
    the top left, with a dusting of sugar */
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

  c.save();
  c.clip(body, "nonzero");
  // Translucent: light passes through the middle, the edges go deep
  const g = c.createRadialGradient(-0.6 * u, -0.8 * u, 0.4 * u, 0, 0.5 * u, 6.2 * u);
  g.addColorStop(0, mix(col, "#ffffff", 0.45));
  g.addColorStop(0.45, col);
  g.addColorStop(1, mix(col, "#000000", 0.38));
  c.globalAlpha = 0.92;
  c.fillStyle = g;
  c.fillRect(-6 * u, -6 * u, 12 * u, 12 * u);
  c.globalAlpha = 1;
  // Moulded details: belly, eyes, nose
  c.fillStyle = "rgba(255,255,255,0.16)";
  c.beginPath();
  c.ellipse(0, 1.6 * u, 1.5 * u, 1.9 * u, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = mix(col, "#000000", 0.3);
  c.beginPath();
  c.arc(-0.8 * u, -2.8 * u, 0.28 * u, 0, Math.PI * 2);
  c.arc(0.8 * u, -2.8 * u, 0.28 * u, 0, Math.PI * 2);
  c.fill();
  // Sugar, scattered
  c.fillStyle = "rgba(255,255,255,0.38)";
  for (let i = 0; i < 90; i++) {
    const a = (i * 137.5 * Math.PI) / 180;
    const r = Math.sqrt(i / 90) * 4.8 * u;
    c.beginPath();
    c.arc(Math.cos(a) * r, Math.sin(a) * r * 1.1 - 0.4 * u, 0.1 * u + (i % 3) * 0.04 * u, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  // Gloss on the head and the belly
  c.fillStyle = "rgba(255,255,255,0.5)";
  c.beginPath();
  c.ellipse(-0.9 * u, -3.4 * u, 0.75 * u, 0.38 * u, -0.5, 0, Math.PI * 2);
  c.ellipse(-1.3 * u, 0.2 * u, 0.42 * u, 1.05 * u, 0.25, 0, Math.PI * 2);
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

/** Blends two #rrggbb colours: t = 0 is a, 1 is b */
function mix(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`;
}

/** Bare aluminium, lit from the left: for lids and silver bodies */
function aluminium(c: CanvasRenderingContext2D, x: number, w: number) {
  const g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, "#7d828a");
  g.addColorStop(0.22, "#f3f5f7");
  g.addColorStop(0.5, "#c9cdd3");
  g.addColorStop(0.78, "#eef0f3");
  g.addColorStop(1, "#6f747b");
  return g;
}

/** A can's outline: a straight body that necks in to a narrower lid */
function canPath(w: number, h: number, neck = 0.08) {
  const p = new Path2D();
  const top = -h / 2;
  const n = h * neck;
  const lid = w * 0.84;
  p.moveTo(-lid / 2, top);
  p.lineTo(lid / 2, top);
  p.quadraticCurveTo(w / 2, top + n * 0.4, w / 2, top + n);
  p.lineTo(w / 2, h / 2 - h * 0.03);
  p.quadraticCurveTo(w / 2, h / 2, w / 2 - w * 0.1, h / 2);
  p.lineTo(-w / 2 + w * 0.1, h / 2);
  p.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - h * 0.03);
  p.lineTo(-w / 2, top + n);
  p.quadraticCurveTo(-w / 2, top + n * 0.4, -lid / 2, top);
  p.closePath();
  return p;
}

/** The roundness of a can: dark at both edges, a highlight left of centre */
function canShade(c: CanvasRenderingContext2D, w: number, h: number, strength = 1) {
  const g = c.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, `rgba(0,0,0,${0.32 * strength})`);
  g.addColorStop(0.18, "rgba(255,255,255,0)");
  g.addColorStop(0.3, `rgba(255,255,255,${0.4 * strength})`);
  g.addColorStop(0.42, "rgba(255,255,255,0)");
  g.addColorStop(1, `rgba(0,0,0,${0.38 * strength})`);
  c.fillStyle = g;
  c.fillRect(-w / 2, -h / 2, w, h);
}

/** The top rim, in bare metal */
function canLid(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = aluminium(c, -w / 2, w);
  c.fillRect(-w / 2, -h / 2, w, h * 0.075);
  c.fillStyle = "rgba(0,0,0,0.18)";
  c.fillRect(-w / 2, -h / 2 + h * 0.075, w, 1);
}

/** The slim 250 ml energy can: silver above, deep blue below, a band of
    silver-and-blue diamonds between, a red-ringed gold sun on the front */
function energyCan(c: CanvasRenderingContext2D, s: number) {
  const w = s * 0.34;
  const h = s * 0.96;
  const body = canPath(w, h);
  c.save();
  c.clip(body);
  c.fillStyle = aluminium(c, -w / 2, w);
  c.fillRect(-w / 2, -h / 2, w, h);
  const split = h * 0.08;
  c.fillStyle = "#1c2f6e";
  c.fillRect(-w / 2, split, w, h);
  // The diamond band
  const d = w / 6;
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col < 7; col++) {
      const x = -w / 2 + col * d + (row % 2 ? d / 2 : 0);
      const y = split - d * (row + 1) + d / 2;
      c.fillStyle = (col + row) % 2 ? "#1c2f6e" : "#d7dbe0";
      c.beginPath();
      c.moveTo(x, y - d / 2);
      c.lineTo(x + d / 2, y);
      c.lineTo(x, y + d / 2);
      c.lineTo(x - d / 2, y);
      c.closePath();
      c.fill();
    }
  }
  // The sun, on the silver
  const cy = -h * 0.2;
  c.fillStyle = "#d8262f";
  c.beginPath();
  c.arc(0, cy, w * 0.27, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#f6c419";
  c.beginPath();
  c.arc(0, cy, w * 0.2, 0, Math.PI * 2);
  c.fill();
  canLid(c, w, h);
  canShade(c, w, h);
  c.restore();
  return "#1c2f6e";
}

/** The tall fitness can: white, with a loud colour band across the top
    and a bold black stripe running down it */
function tallCan(c: CanvasRenderingContext2D, s: number, band: string) {
  const w = s * 0.33;
  const h = s * 1.0;
  const body = canPath(w, h, 0.06);
  c.save();
  c.clip(body);
  c.fillStyle = "#f7f7f5";
  c.fillRect(-w / 2, -h / 2, w, h);
  c.fillStyle = band;
  c.fillRect(-w / 2, -h / 2, w, h * 0.42);
  // The stripe — where the wordmark would run, left blank
  c.fillStyle = "#121212";
  c.fillRect(-w * 0.13, -h * 0.36, w * 0.26, h * 0.62);
  c.fillStyle = band;
  c.fillRect(-w * 0.06, -h * 0.3, w * 0.12, h * 0.5);
  // A thin rule under the band
  c.fillStyle = "#121212";
  c.fillRect(-w / 2, -h / 2 + h * 0.42, w, h * 0.012);
  canLid(c, w, h);
  canShade(c, w, h, 0.8);
  c.restore();
  return band;
}

/** The pastel sparkling can: a soft two-tone wash, a white label lozenge
    and bubbles rising */
function sparklingCan(c: CanvasRenderingContext2D, s: number, a: string, b: string) {
  const w = s * 0.38;
  const h = s * 0.92;
  const body = canPath(w, h);
  c.save();
  c.clip(body);
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  c.fillStyle = g;
  c.fillRect(-w / 2, -h / 2, w, h);
  // Label lozenge
  c.fillStyle = "rgba(255,255,255,0.9)";
  c.beginPath();
  c.roundRect(-w * 0.32, -h * 0.12, w * 0.64, h * 0.2, h * 0.1);
  c.fill();
  c.fillStyle = mix(a, "#000000", 0.35);
  c.fillRect(-w * 0.2, -h * 0.04, w * 0.4, h * 0.035);
  // Bubbles
  c.strokeStyle = "rgba(255,255,255,0.85)";
  c.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) {
    const x = -w * 0.35 + ((i * 37) % 70) / 100 * w;
    const y = h * 0.12 + ((i * 53) % 32) / 100 * h;
    c.beginPath();
    c.arc(x, y, 1.4 + (i % 3), 0, Math.PI * 2);
    c.stroke();
  }
  canLid(c, w, h);
  canShade(c, w, h, 0.7);
  c.restore();
  return a;
}

/** The minimal supplement bottle: matte white, a white cap, a soft-coloured
    label band with a few lines of type left blank */
function matteBottle(c: CanvasRenderingContext2D, s: number, label: string) {
  const w = s * 0.5;
  const h = s * 0.82;
  const top = -h / 2;
  // Cap
  c.fillStyle = "#f4f2ee";
  c.beginPath();
  c.roundRect(-w * 0.36, top, w * 0.72, h * 0.2, s * 0.025);
  c.fill();
  c.strokeStyle = "rgba(0,0,0,0.08)";
  c.lineWidth = 1;
  for (let x = -w * 0.3; x <= w * 0.3; x += w * 0.06) {
    c.beginPath();
    c.moveTo(x, top + h * 0.03);
    c.lineTo(x, top + h * 0.17);
    c.stroke();
  }
  // Body
  const body = new Path2D();
  body.roundRect(-w / 2, top + h * 0.2, w, h * 0.8, s * 0.07);
  c.save();
  c.clip(body);
  c.fillStyle = "#fbfaf7";
  c.fillRect(-w / 2, top, w, h);
  c.fillStyle = label;
  c.fillRect(-w / 2, top + h * 0.48, w, h * 0.34);
  c.fillStyle = "rgba(20,20,20,0.75)";
  c.fillRect(-w * 0.3, top + h * 0.56, w * 0.6, h * 0.04);
  c.fillStyle = "rgba(20,20,20,0.35)";
  c.fillRect(-w * 0.22, top + h * 0.64, w * 0.44, h * 0.022);
  c.fillRect(-w * 0.16, top + h * 0.69, w * 0.32, h * 0.022);
  canShade(c, w, h * 2, 0.55);
  c.restore();
  return label;
}

/** The clear tinted jar of gummies: a white screw cap, the gummies
    showing through, a tint over everything */
function gummyJar(c: CanvasRenderingContext2D, s: number, tint: string, sweets: string[]) {
  const w = s * 0.56;
  const h = s * 0.78;
  const top = -h / 2;
  c.fillStyle = "#ffffff";
  c.beginPath();
  c.roundRect(-w * 0.42, top, w * 0.84, h * 0.18, s * 0.03);
  c.fill();
  c.fillStyle = "rgba(0,0,0,0.08)";
  c.fillRect(-w * 0.42, top + h * 0.15, w * 0.84, h * 0.03);
  const body = new Path2D();
  body.roundRect(-w / 2, top + h * 0.18, w, h * 0.82, s * 0.09);
  c.save();
  c.clip(body);
  c.fillStyle = mix(tint, "#ffffff", 0.55);
  c.fillRect(-w / 2, top, w, h);
  // The gummies inside, packed from the bottom
  for (let i = 0; i < 20; i++) {
    const x = -w * 0.4 + ((i * 41) % 80) / 100 * w;
    const y = h / 2 - h * 0.08 - Math.floor(i / 4) * h * 0.11;
    c.fillStyle = sweets[i % sweets.length];
    c.beginPath();
    c.ellipse(x, y, w * 0.1, w * 0.085, i, 0, Math.PI * 2);
    c.fill();
  }
  // Tint and a label across the middle
  c.fillStyle = `${tint}55`;
  c.fillRect(-w / 2, top, w, h);
  c.fillStyle = "rgba(255,255,255,0.92)";
  c.fillRect(-w / 2, top + h * 0.42, w, h * 0.24);
  c.fillStyle = tint;
  c.fillRect(-w * 0.28, top + h * 0.5, w * 0.56, h * 0.05);
  canShade(c, w, h * 2, 0.6);
  // Glass glint
  c.fillStyle = "rgba(255,255,255,0.45)";
  c.fillRect(-w * 0.36, top + h * 0.24, w * 0.07, h * 0.6);
  c.restore();
  return sweets[0];
}

/** The flat liquid pouch with a narrow spout neck and a visible glossy
    liquid spill oozing out the top and dripping down the front */
function pouch(c: CanvasRenderingContext2D, s: number, col: string, spill: string) {
  const w = s * 0.52;
  const h = s * 0.84;
  const neckW = w * 0.44;
  const top = -h / 2 + h * 0.04;
  const bottom = h / 2;
  const shoulderY = top + h * 0.16;

  // Stepped-neck pouch silhouette (narrow spout top, angled shoulders, flat body)
  const body = new Path2D();
  body.moveTo(-neckW / 2, top);
  body.lineTo(neckW / 2, top);
  body.lineTo(neckW / 2, shoulderY - h * 0.03);
  body.quadraticCurveTo(neckW / 2, shoulderY, neckW / 2 + w * 0.12, shoulderY + h * 0.02);
  body.lineTo(w / 2, shoulderY + h * 0.05);
  body.lineTo(w / 2, bottom);
  body.lineTo(-w / 2, bottom);
  body.lineTo(-w / 2, shoulderY + h * 0.05);
  body.lineTo(-neckW / 2 - w * 0.12, shoulderY + h * 0.02);
  body.quadraticCurveTo(-neckW / 2, shoulderY, -neckW / 2, shoulderY - h * 0.03);
  body.closePath();

  c.save();
  c.clip(body);
  const g = c.createLinearGradient(-w / 2, top, w / 2, bottom);
  g.addColorStop(0, mix(col, "#ffffff", 0.2));
  g.addColorStop(0.45, col);
  g.addColorStop(1, mix(col, "#000000", 0.28));
  c.fillStyle = g;
  c.fillRect(-w / 2, top, w, h);

  // Side heat-seal crimps
  c.fillStyle = "rgba(0,0,0,0.12)";
  c.fillRect(-w / 2, shoulderY, w * 0.08, h);
  c.fillRect(w / 2 - w * 0.08, shoulderY, w * 0.08, h);

  // Subtle blank label bars (no brand name)
  const darkPouch = col === "#1f596b" || col === "#c95a2b";
  c.fillStyle = darkPouch ? "rgba(255,255,255,0.72)" : "rgba(22,19,15,0.58)";
  c.fillRect(-w * 0.3, top + h * 0.44, w * 0.6, h * 0.045);
  c.fillStyle = darkPouch ? "rgba(255,255,255,0.42)" : "rgba(22,19,15,0.34)";
  c.fillRect(-w * 0.24, top + h * 0.53, w * 0.48, h * 0.026);
  c.fillRect(-w * 0.18, top + h * 0.59, w * 0.36, h * 0.022);
  // Small outlined flavour box
  c.strokeStyle = darkPouch ? "rgba(255,255,255,0.45)" : "rgba(22,19,15,0.4)";
  c.lineWidth = 1;
  c.strokeRect(-w * 0.26, top + h * 0.67, w * 0.52, h * 0.09);
  c.restore();

  // Prominent glossy liquid spill oozing out of the open top rim & dripping down
  const dripX = neckW * 0.28;
  const dripEndY = top + h * 0.42;
  const spillPath = new Path2D();
  // Pool cresting over the open top spout
  spillPath.moveTo(-neckW * 0.35, top + 1);
  spillPath.quadraticCurveTo(0, top - h * 0.08, neckW * 0.52, top - h * 0.03);
  // Thick stream spilling down the right side of the neck & front of the pouch
  spillPath.quadraticCurveTo(neckW * 0.62, top + h * 0.06, dripX + w * 0.12, top + h * 0.18);
  spillPath.quadraticCurveTo(dripX + w * 0.18, dripEndY - h * 0.04, dripX + w * 0.04, dripEndY);
  // Plump rounded teardrop tip
  spillPath.quadraticCurveTo(dripX - w * 0.1, dripEndY + h * 0.02, dripX - w * 0.09, dripEndY - h * 0.08);
  spillPath.quadraticCurveTo(dripX - w * 0.06, top + h * 0.16, neckW * 0.05, top + h * 0.06);
  spillPath.quadraticCurveTo(-neckW * 0.14, top + h * 0.04, -neckW * 0.35, top + 1);
  spillPath.closePath();

  const lg = c.createLinearGradient(dripX - w * 0.1, top - h * 0.06, dripX + w * 0.18, dripEndY);
  lg.addColorStop(0, mix(spill, "#ffffff", 0.32));
  lg.addColorStop(0.4, spill);
  lg.addColorStop(1, mix(spill, "#000000", 0.32));
  c.fillStyle = lg;
  c.fill(spillPath);

  // Secondary smaller drip on the left of the spout
  const leftDrip = new Path2D();
  leftDrip.moveTo(-neckW * 0.22, top + 1);
  leftDrip.quadraticCurveTo(-neckW * 0.06, top + h * 0.12, -neckW * 0.18, top + h * 0.18);
  leftDrip.quadraticCurveTo(-neckW * 0.3, top + h * 0.16, -neckW * 0.28, top + h * 0.06);
  leftDrip.closePath();
  c.fillStyle = spill;
  c.fill(leftDrip);

  // Bright glossy specular highlight along the main drip so it reads as wet liquid
  c.fillStyle = "rgba(255,255,255,0.68)";
  c.beginPath();
  c.ellipse(dripX + w * 0.01, top + h * 0.21, w * 0.032, h * 0.085, 0.08, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(dripX + w * 0.02, dripEndY - h * 0.055, w * 0.028, 0, Math.PI * 2);
  c.fill();

  // Falling liquid droplet detached below the drip
  const dropY = dripEndY + h * 0.1;
  c.fillStyle = lg;
  c.beginPath();
  c.moveTo(dripX + w * 0.02, dropY - h * 0.045);
  c.quadraticCurveTo(dripX + w * 0.09, dropY + h * 0.02, dripX + w * 0.02, dropY + h * 0.045);
  c.quadraticCurveTo(dripX - w * 0.05, dropY + h * 0.02, dripX + w * 0.02, dropY - h * 0.045);
  c.fill();
  c.fillStyle = "rgba(255,255,255,0.65)";
  c.beginPath();
  c.arc(dripX + w * 0.005, dropY + h * 0.01, w * 0.016, 0, Math.PI * 2);
  c.fill();

  return spill;
}
