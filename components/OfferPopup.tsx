"use client";

import { useEffect, useId, useRef, useState } from "react";
import { OFFER } from "@/lib/brand";

/**
 * The offer pop-up, after JoyRush's (third Nov 2026 doc: "Use the same pop
 * up for the website after they scroll down a bit. Remove the line sign
 * up for exclusive offers, helpful tips, and joy rush perks").
 *
 * Their layout, in NODA's colours: a white card at a 32px radius over a
 * darkened page; "GET 20% OFF" huge in the serif, in Ignite Coral; the
 * greeting in the serif; one bold caps line; first name and email as two
 * outlined pills side by side; a full-width coral pill button; a circled ×
 * top right.
 *
 * Opens once the visitor has scrolled most of a screen, on any page, and
 * only until they close it or sign up — remembered in this browser.
 * Front end only: wire the submit to the list provider with the footer
 * sign-up.
 */

const SEEN_KEY = "noda-offer-seen";

function seen() {
  try {
    return window.localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    window.localStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* private mode — it may show again, which is fine */
  }
}

export function OfferPopup() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  const lastFocus = useRef<Element | null>(null);

  // Wait for a real scroll — most of a screen — then open, once
  useEffect(() => {
    if (seen()) return;
    let timer = 0;
    const onScroll = () => {
      if (window.scrollY < window.innerHeight * 0.75) return;
      window.removeEventListener("scroll", onScroll);
      timer = window.setTimeout(() => {
        lastFocus.current = document.activeElement;
        setOpen(true);
      }, 600);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, []);

  // Fade in on the frame after mounting; focus the first field
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      setShown(true);
      first.current?.focus({ preventScroll: true });
    });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function close() {
    markSeen();
    setShown(false);
    window.setTimeout(() => {
      setOpen(false);
      if (lastFocus.current instanceof HTMLElement) lastFocus.current.focus({ preventScroll: true });
    }, 450);
  }

  if (!open) return null;

  const ease = "[transition-timing-function:var(--ease-quiet)]";
  const field =
    "h-14 w-full rounded-full border-2 border-ink/15 bg-transparent px-6 text-[0.9375rem] font-semibold uppercase tracking-[0.01em] text-ink outline-none transition-colors duration-300 placeholder:text-ink/45 focus:border-ink/70 focus-visible:outline-none!";

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      {/* The darkened page */}
      <div
        aria-hidden="true"
        onClick={close}
        className={`absolute inset-0 bg-[rgba(10,12,20,0.55)] transition-opacity duration-500 ${ease} ${
          shown ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        className={`relative max-h-[calc(100svh-2rem)] w-full max-w-[42rem] overflow-y-auto rounded-[32px] bg-bone px-7 pb-9 pt-12 text-ink shadow-[0_40px_120px_-40px_rgba(0,0,0,0.6)] transition-[opacity,transform] duration-500 sm:px-12 sm:pb-12 sm:pt-14 ${ease} ${
          shown ? "translate-y-0 scale-100 opacity-100" : "translate-y-4 scale-[0.98] opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={close}
          aria-label={OFFER.close}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink text-ink transition-colors duration-300 hover:bg-ink hover:text-bone sm:right-5 sm:top-5"
        >
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
            <path d="M3 3l10 10M13 3 3 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>

        <h2
          id={`${id}-title`}
          className="display pr-10 text-[clamp(3rem,9vw,4.75rem)] uppercase leading-[0.9] text-ignite"
        >
          {OFFER.title}
        </h2>

        <p className="display mt-5 text-[clamp(1.6rem,4vw,2.25rem)] leading-[1.05]">{OFFER.greeting}</p>

        <p className="mt-4 text-[0.9375rem] font-bold uppercase leading-snug tracking-[-0.005em]">
          {OFFER.line}
        </p>

        {done ? (
          <p aria-live="polite" className="mt-8 rounded-full bg-brand-soft px-6 py-4 text-[0.9375rem] font-semibold text-brand-deep">
            {OFFER.done}
          </p>
        ) : (
          <form
            className="mt-8 flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              markSeen();
              setDone(true);
              window.setTimeout(close, 2200);
            }}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="sr-only" htmlFor={`${id}-name`}>
                {OFFER.fields.name}
              </label>
              <input
                ref={first}
                id={`${id}-name`}
                name="firstName"
                type="text"
                autoComplete="given-name"
                placeholder={OFFER.fields.name}
                className={field}
              />
              <label className="sr-only" htmlFor={`${id}-email`}>
                {OFFER.fields.email}
              </label>
              <input
                id={`${id}-email`}
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder={OFFER.fields.email}
                className={field}
              />
            </div>
            <button
              type="submit"
              className="h-14 w-full rounded-full bg-ignite text-[0.9375rem] font-bold uppercase tracking-[0.01em] text-white transition-colors duration-300 hover:bg-[#e8392d]"
            >
              {OFFER.action}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
