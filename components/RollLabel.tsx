"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * The label inside a `.cta-roll` button — vonder.ai's "Pre-order now"
 * button, rebuilt (Nov 19 2026 doc: "Use the same button type as this
 * reference site for their pre-order button… When you click on the
 * reference site's button, it has a cool animation. Use that as well").
 *
 * On hover, focus or press, the fill shrinks to a 4px dot just left of
 * the label, the label slides 8px right to make room, and each word rolls
 * up and out while a copy rolls in from below, one word after another.
 * The CSS is `.cta-roll` in globals.css; this component splits the words
 * and, as vonder's does, measures where the label starts so the dot lands
 * 4px before it.
 */
export function RollLabel({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const label = ref.current;
    const button = label?.parentElement;
    if (!label || !button) return;
    let frame = 0;
    const measure = () => {
      const x = label.getBoundingClientRect().left - button.getBoundingClientRect().left - 4;
      button.style.setProperty("--blob-x", `${x}px`);
    };
    const queue = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    const observer = new ResizeObserver(queue);
    observer.observe(button);
    observer.observe(label);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  const words = text.split(" ");

  return (
    <>
      <span ref={ref} className="cta-roll-text" aria-hidden="true">
        {words.map((word, i) => (
          <span key={i}>
            {i > 0 && " "}
            <span className="cta-roll-word" style={{ "--i": i } as React.CSSProperties}>
              <span className="cta-roll-out">{word}</span>
              <span className="cta-roll-in">{word}</span>
            </span>
          </span>
        ))}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}
