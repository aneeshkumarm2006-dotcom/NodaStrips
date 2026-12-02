"use client";

import { useEffect, useRef, useState } from "react";
import { SIGNUP } from "@/lib/brand";

/**
 * Holds the home page's game back until it is asked for (Nov 30 2026 doc:
 * "They should not be able to scroll down without clicking 'or the chance
 * to win a bigger discount'"). Until then the page ends on the sign-up
 * footer; OpenGameButton, the line under the sign-up, opens the game
 * beneath it and scrolls down onto it.
 */

const OPEN_GAME = "noda:open-game";

export function GameGate({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      // Already open: just go back down to it
      ref.current?.scrollIntoView({ behavior: "smooth" });
    };
    window.addEventListener(OPEN_GAME, onOpen);
    return () => window.removeEventListener(OPEN_GAME, onOpen);
  }, []);

  // Once it has rendered, bring it into view
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() =>
      ref.current?.scrollIntoView({ behavior: "smooth" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [open]);

  if (!open) return null;
  return <div ref={ref}>{children}</div>;
}

export function OpenGameButton({
  children: _children,
  className: _className = "",
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="mt-6 w-full">
      {/* Prompt line + centered curved downward navy arrow leading to the pill button */}
      <div className="mx-auto flex max-w-[36rem] flex-col items-center text-center">
        <p className="font-display text-[clamp(1.25rem,1.9vw,1.65rem)] font-normal italic leading-snug text-navy">
          {SIGNUP.more}
        </p>
        <svg
          viewBox="0 0 44 48"
          fill="none"
          aria-hidden="true"
          className="my-2 h-11 w-10 text-navy"
        >
          <path
            d="M24 3 C 16 15, 16 28, 22 42"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M15.5 36.5 L 22 43.5 L 28.5 36.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Divider + prominent navy-outlined pill CTA */}
      <div className="flex justify-center border-t border-ink/15 pt-5">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(OPEN_GAME))}
          className="group inline-flex items-center justify-center rounded-full border border-navy bg-transparent px-7 py-2.5 font-display text-[1.15rem] font-normal tracking-[-0.01em] text-navy transition-colors duration-300 [transition-timing-function:var(--ease-quiet)] hover:bg-navy hover:text-white"
        >
          <span>{SIGNUP.gameCta}</span>
        </button>
      </div>
    </div>
  );
}
