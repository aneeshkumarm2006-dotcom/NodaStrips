import type { Metadata } from "next";
import Link from "next/link";
import { ArtSlot } from "@/components/ArtSlot";
import { JournalNewsletter } from "@/components/JournalNewsletter";
import { JOURNAL_NAME, JOURNAL_SIDES, type JournalSide } from "@/lib/brand";

export const metadata: Metadata = {
  title: `${JOURNAL_NAME} — NODA`,
  description:
    "Notes on the Day and Notes on the Night — small rituals, bedtime stories, passages and thoughts from NODA.",
};

const PANELS: readonly JournalSide[] = ["day", "night"];

export default function JournalEntryScreen() {
  return (
    <>
      <section
        aria-label={JOURNAL_NAME}
        className="relative grid min-h-[calc(100svh-3.5rem)] grid-cols-1 md:grid-cols-2 lg:min-h-[calc(100svh-4rem)]"
      >
        {/* Centred journal title across the seam on desktop, after Dior's split */}
        <h1 className="display pointer-events-none absolute inset-0 z-20 hidden select-none items-center justify-center text-[clamp(2.25rem,4vw,3.75rem)] tracking-[0.04em] text-white [text-shadow:0_4px_32px_rgba(0,0,0,0.45)] md:flex">
          {JOURNAL_NAME}
        </h1>

        {PANELS.map((key) => {
          const side = JOURNAL_SIDES[key];
          return (
            <Link
              key={side.slug}
              href={`/sleep-journal/${side.slug}`}
              className="group relative isolate flex min-h-[55svh] flex-col items-center justify-end overflow-hidden px-8 pb-14 pt-24 text-center text-white md:min-h-full lg:px-14 lg:pb-16"
            >
              <div className="absolute inset-0 -z-20 transition-transform duration-1000 [transition-timing-function:var(--ease-quiet)] group-hover:scale-[1.03]">
                <ArtSlot
                  variant="still"
                  brief={side.brief}
                  showCaption={false}
                  showMark={false}
                  eager
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="h-full w-full"
                />
              </div>

              {/* Scrim for legibility across bright day and dark night photos */}
              <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 transition-opacity duration-700 [transition-timing-function:var(--ease-quiet)] group-hover:opacity-90"
                style={{
                  background:
                    key === "day"
                      ? "linear-gradient(180deg, rgba(22,19,15,0.16) 0%, rgba(22,19,15,0.22) 45%, rgba(22,19,15,0.68) 100%)"
                      : "linear-gradient(180deg, rgba(10,14,26,0.22) 0%, rgba(10,14,26,0.28) 45%, rgba(10,14,26,0.78) 100%)",
                }}
              />

              <h2 className="display text-[clamp(2rem,3.4vw,3.25rem)] text-white">
                {side.title}
              </h2>
              <p className="mt-3 max-w-md text-[0.9375rem] font-light leading-relaxed text-white/85">
                {side.description}
              </p>
              <span className="mt-6 inline-block border-b border-white/80 pb-1 text-sm font-light tracking-[0.04em] text-white transition-opacity duration-300 group-hover:border-white group-hover:opacity-100">
                {side.cta}
              </span>
            </Link>
          );
        })}
      </section>

      <JournalNewsletter />
    </>
  );
}
