"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CURRENCIES, NAV, SECONDARY_NAV } from "@/lib/brand";
import { useCart } from "./CartProvider";
import { useCurrency } from "./CurrencyProvider";
import { Wordmark } from "./Wordmark";

/**
 * The header, laid out exactly as the client's mockup: the two product
 * links on the left, the custom NODA wordmark centred, and currency,
 * account and cart on the right.
 *
 * Behaviour is Arrae's, measured off their live site:
 *   · over the hero it is transparent, with cream type;
 *   · scrolling down slides it away (translateY(-100%));
 *   · scrolling back up brings it back as a solid cream bar —
 *     oklch(0.9959 0.0093 99.98) — with cocoa type;
 *   · transform 0.5s cubic-bezier(0.4, 0, 0.2, 1), background and colour
 *     0.25s — their exact timings.
 *
 * Off the home page there is no hero to float over, so it starts solid.
 *
 * Sizes follow Arrae's header, measured off arrae.com (client, Nov 2026:
 * "the section for the header for CAD, account, and shop is too big…
 * replicate the size… for everything in the header"): a 64px bar with
 * the site's 40px side margins, 12px / 500 caps links, a ~90px-wide wordmark,
 * 22px icons and a compact currency control. The wordmark is set to the
 * width of Arrae's (~100px).
 */
const ARRAE_TRANSITION =
  "transform 0.5s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.25s, color 0.25s, border-color 0.25s";

export function Header() {
  const pathname = usePathname();
  // The hero type tests (/type-test/…) are the home hero too
  const overHero = pathname === "/" || pathname.startsWith("/type-test/");

  const [atTop, setAtTop] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setAtTop(y < 10);
      // A few pixels of slack so trackpad jitter doesn't flicker it
      if (y > lastY.current + 4 && y > 120) setHidden(true);
      else if (y < lastY.current - 4 || y < 120) setHidden(false);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const transparent = overHero && atTop;

  return (
    <>
      <header
        className={[
          "fixed inset-x-0 top-0 z-50",
          transparent
            ? "bg-transparent text-cream"
            : "bg-butter text-cocoa", // Nov 30 2026: #fff8e7
        ].join(" ")}
        // Inline transform, not a translate utility: Tailwind v4 utilities
        // set the `translate` property, which Arrae's `transform` timing
        // would not animate.
        style={{
          transition: ARRAE_TRANSITION,
          transform: hidden && !menuOpen ? "translateY(-100%)" : "translateY(0)",
        }}
      >
        <div className="mx-auto grid h-14 max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 lg:h-16 lg:px-10">
          {/* Left — the two product links */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className="-ml-2 p-2 lg:hidden"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <path d="M3 7h18M3 12h18M3 17h18" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </button>

            <nav className="hidden items-center gap-10 lg:flex" aria-label="Main">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="nav-caps link-quiet whitespace-nowrap"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Centre — the wordmark */}
          <Link href="/" aria-label="NODA — home" className="justify-self-center">
            <Wordmark id="header-wordmark" className="h-6 lg:h-[30px]" />
          </Link>

          {/* Right — currency, account, cart */}
          <div className="flex items-center justify-end gap-4 lg:gap-6">
            <span className="hidden lg:block">
              <CurrencySelector />
            </span>
            <Link
              href="/account"
              aria-label="Account"
              className="hidden opacity-90 transition-opacity hover:opacity-100 sm:block"
            >
              <AccountIcon />
            </Link>
            <CartLink onHero={transparent} />
          </div>
        </div>
      </header>

      {/* Off the home page the content starts below the bar, not under it */}
      {!overHero && <div aria-hidden="true" className="h-14 lg:h-16" />}

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}

function AccountIcon() {
  return (
    <svg
      viewBox="0 0 28 28"
      className="h-[22px] w-[22px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden="true"
    >
      <circle cx="14" cy="14" r="12.6" />
      <circle cx="14" cy="11.2" r="4.1" />
      <path d="M6.6 22.4c1.5-3.3 4.3-5 7.4-5s5.9 1.7 7.4 5" />
    </svg>
  );
}

function CartLink({ onHero }: { onHero: boolean }) {
  const { count, setDrawerOpen } = useCart();
  return (
    // Opens the cart drawer (Nov 23 2026); the full cart stays at /cart
    <button
      type="button"
      onClick={() => setDrawerOpen(true)}
      aria-haspopup="dialog"
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="relative opacity-90 transition-opacity hover:opacity-100"
    >
      <svg
        viewBox="0 0 28 28"
        className="h-[22px] w-[22px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5.2 9.4h17.6l-1.3 15.1H6.5L5.2 9.4Z" />
        <path d="M10.2 12V7.6a3.8 3.8 0 0 1 7.6 0V12" />
      </svg>
      {count > 0 && (
        <span className="absolute -right-1.5 -top-1 flex h-[0.95rem] min-w-[0.95rem] items-center justify-center rounded-full bg-current px-1 text-[0.5625rem] leading-none tabular-nums">
          {/* Inverted against whichever colour the bar currently is */}
          <span className={onHero ? "text-cocoa" : "text-cream"}>{count}</span>
        </span>
      )}
    </button>
  );
}

/** Switches every price on the site — see CurrencyProvider */
function CurrencySelector() {
  const [open, setOpen] = useState(false);
  const { currency: current, setCurrency: setCurrent } = useCurrency();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Currency: ${current}`}
        className="nav-caps flex h-7 items-center gap-2 rounded-[4px] border-[0.8px] border-current/45 pl-2.5 pr-2 transition-colors duration-300 hover:border-current"
      >
        {current}
        <svg viewBox="0 0 12 12" className="h-2 w-2" aria-hidden="true">
          <path d="M2 4.2 6 8l4-3.8" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Currency"
          className="absolute right-0 top-[calc(100%+8px)] min-w-full overflow-hidden rounded-[4px] border border-cocoa/10 bg-cream py-1 text-cocoa shadow-[0_18px_40px_-18px_rgba(32,26,19,0.35)]"
        >
          {CURRENCIES.map((code) => (
            <li key={code}>
              <button
                type="button"
                role="option"
                aria-selected={code === current}
                onClick={() => {
                  setCurrent(code);
                  setOpen(false);
                }}
                className="nav-caps w-full px-2.5 py-2 text-left transition-colors duration-200 hover:bg-cocoa/5"
              >
                {code}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <div
      className={[
        "fixed inset-0 z-[60] lg:hidden",
        open ? "pointer-events-auto" : "pointer-events-none",
      ].join(" ")}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={[
          "absolute inset-0 bg-cocoa/30 transition-opacity duration-700",
          "[transition-timing-function:var(--ease-quiet)]",
          open ? "opacity-100" : "opacity-0",
        ].join(" ")}
      />
      <div
        className={[
          "absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-cream px-7 pb-10 pt-6 text-cocoa",
          "transition-transform duration-700 [transition-timing-function:var(--ease-quiet)]",
          open ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="-ml-2 mb-12 w-fit p-2"
          tabIndex={open ? 0 : -1}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>

        <nav className="flex flex-col gap-6" aria-label="Main">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="font-serif text-[2.25rem] leading-none tracking-[-0.01em]"
              tabIndex={open ? 0 : -1}
              onClick={onClose}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <nav className="mt-10 flex flex-col gap-4 border-t border-cocoa/10 pt-8" aria-label="More">
          {SECONDARY_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="nav-caps"
              tabIndex={open ? 0 : -1}
              onClick={onClose}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto flex flex-col items-start gap-5 pt-12">
          <CurrencySelector />
          <Link
            href="/account"
            className="nav-caps"
            tabIndex={open ? 0 : -1}
            onClick={onClose}
          >
            Account
          </Link>
        </div>
      </div>
    </div>
  );
}
