import { Reveal } from "@/components/Reveal";
import { SubscribeForm } from "@/components/SubscribeForm";
import { JOURNAL_LETTER } from "@/lib/brand";

/**
 * Compact newsletter band for the journal pages:
 * short-letter title, "Once a month" + body underneath, and an email-only
 * form with a Submit button.
 */
export function JournalNewsletter() {
  return (
    <section className="bg-brand-deep py-12 text-bone lg:py-14" aria-label="Newsletter">
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-8 px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-10">
        <Reveal>
          <h2 className="display text-[clamp(1.75rem,3vw,2.5rem)]">
            {JOURNAL_LETTER.title}
          </h2>
          <p className="micro mt-2 text-bone/70">{JOURNAL_LETTER.cadence}</p>
          <p className="mt-3 max-w-xl text-[0.9375rem] font-light leading-relaxed text-bone/85">
            {JOURNAL_LETTER.body}
          </p>
        </Reveal>
        <Reveal delay={120} className="lg:justify-self-end lg:w-full lg:max-w-[29rem]">
          <SubscribeForm emailOnly />
        </Reveal>
      </div>
    </section>
  );
}
