"use client";

import { useId, useState } from "react";
import { SIGNUP } from "@/lib/brand";

/**
 * The sign-up form.
 *
 * Set for a dark ground by default — the journal's sign-up band;
 * `tone="light"` sets it in ink for the cream footer.
 * `emailOnly` renders a compact single-field email + submit layout (used
 * in the journal newsletter band).
 * Front end only: wire the submit handler to the list provider when one
 * is chosen.
 */
export function SubscribeForm({
  className = "",
  tone = "dark",
  emailOnly = false,
}: {
  className?: string;
  /** What it sits on: a dark ground (bone type) or a light one (ink) */
  tone?: "dark" | "light";
  /** Compact email-only mode (no first name or phone fields) */
  emailOnly?: boolean;
}) {
  const id = useId();
  const [done, setDone] = useState(false);
  const light = tone === "light";

  const field = light
    ? "h-12 w-full border-b-[0.8px] border-ink/40 bg-transparent py-2 text-base text-ink outline-none transition-colors duration-500 [transition-timing-function:var(--ease-quiet)] placeholder:text-ink/75 focus:border-ink"
    : "h-12 w-full border-b-[0.8px] border-bone/60 bg-transparent py-2 text-base text-bone outline-none transition-colors duration-500 [transition-timing-function:var(--ease-quiet)] placeholder:text-bone/85 focus:border-bone";

  const buttonClass = `h-10 shrink-0 rounded-full border-[0.8px] px-5 text-sm font-light uppercase tracking-[0.04em] transition-colors duration-500 [transition-timing-function:var(--ease-quiet)] ${
    light
      ? "border-ink bg-ink text-butter hover:bg-transparent hover:text-ink"
      : "border-bone bg-bone text-ink hover:bg-transparent hover:text-bone"
  }`;

  if (emailOnly) {
    return (
      <div className={`flex max-w-[29rem] flex-col gap-3 ${className}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.currentTarget.reset();
            setDone(true);
          }}
          className={`flex flex-col gap-4 rounded-[20px] border-[0.8px] p-5 sm:flex-row sm:items-end ${
            light ? "border-ink/60" : "border-bone/80"
          }`}
        >
          <div className="min-w-0 flex-1">
            <label htmlFor={`${id}-email`} className="sr-only">
              {SIGNUP.fields.email}
            </label>
            <input
              id={`${id}-email`}
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={SIGNUP.fields.email}
              className={field}
            />
          </div>
          <button type="submit" className={buttonClass}>
            {SIGNUP.action}
          </button>
        </form>
        <p
          aria-live="polite"
          className="min-h-[1.25rem] text-sm font-light transition-opacity duration-700 [transition-timing-function:var(--ease-quiet)]"
          style={{ opacity: done ? 0.85 : 0 }}
        >
          {done ? SIGNUP.done : ""}
        </p>
      </div>
    );
  }

  return (
    <div className={`flex max-w-[29rem] flex-col gap-4 ${className}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.currentTarget.reset();
          setDone(true);
        }}
        className={`flex flex-col gap-2 rounded-[24px] border-[0.8px] p-6 ${light ? "border-ink/60" : "border-bone"}`}
      >
        <label htmlFor={`${id}-name`} className="sr-only">
          {SIGNUP.fields.name}
        </label>
        <input
          id={`${id}-name`}
          name="firstName"
          type="text"
          autoComplete="given-name"
          placeholder={SIGNUP.fields.name}
          className={field}
        />

        <label htmlFor={`${id}-email`} className="sr-only">
          {SIGNUP.fields.email}
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder={SIGNUP.fields.email}
          className={field}
        />

        <label htmlFor={`${id}-phone`} className="sr-only">
          {SIGNUP.fields.phone}
        </label>
        <input
          id={`${id}-phone`}
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder={SIGNUP.fields.phone}
          className={field}
        />

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="submit" className={buttonClass}>
            {SIGNUP.action}
          </button>
          <p
            aria-live="polite"
            className="text-sm font-light transition-opacity duration-700 [transition-timing-function:var(--ease-quiet)]"
            style={{ opacity: done ? 0.85 : 0 }}
          >
            {done ? SIGNUP.done : ""}
          </p>
        </div>
      </form>
    </div>
  );
}
