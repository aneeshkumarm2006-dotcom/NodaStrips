"use client";

import { useEffect, useRef, useState } from "react";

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
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_GAME))}
      className={className}
    >
      {children}
    </button>
  );
}
