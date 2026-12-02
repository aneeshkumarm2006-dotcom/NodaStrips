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
    <div className="mt-10 w-full">
      {/* Prompt line + curved navy arrow leading across the rule to the pill button */}
      <div className="mx-auto flex max-w-[36rem] flex-col items-center text-center">
        <p className="font-display text-[clamp(1.25rem,1.9vw,1.65rem)] font-normal italic leading-snug text-navy">
          {SIGNUP.more}
        </p>
        <svg
          viewBox="0 0 180 76"
          fill="none"
          aria-hidden="true"
          className="-mb-3 mt-1 h-[62px] w-[150px] text-navy sm:h-[72px] sm:w-[175px]"
        >
          <path
            d="M28 4 C 36 42, 74 56, 128 68"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M119 60 L 130 68.5 L 117 72.5"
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
          className="group inline-flex items-center gap-2 rounded-full border border-navy bg-transparent px-7 py-2.5 font-display text-[1.15rem] font-normal tracking-[-0.01em] text-navy transition-colors duration-300 [transition-timing-function:var(--ease-quiet)] hover:bg-navy hover:text-white"
        >
          <span>{SIGNUP.gameCta}</span>
          <span
            aria-hidden="true"
            className="text-base leading-none transition-transform duration-300 [transition-timing-function:var(--ease-quiet)] group-hover:translate-x-0.5 group-hover:translate-y-0.5"
          >
            ↘
          </span>
        </button>
      </div>
    </div>
  );
}
