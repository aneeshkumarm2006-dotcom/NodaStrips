import { Reveal } from "@/components/Reveal";
import { THREE_STEPS as T } from "@/lib/brand";

/**
 * Three Simple Steps — on each product page, straight after "Science in a
 * strip" (client, Nov 2026), on Mondays' "Don't Overthink It": a centred
 * heading over three soft cards, each a numbered disc top left, a line
 * icon, a title and one line. Mix / Sip / Repeat became Peel / Place /
 * Dissolve, with the client's wording.
 *
 * Nov 30 2026 doc: "Remove symbols and just keep the text" — the
 * numbered discs and the line icons are gone; each card is its title and
 * its line. The steps stay an ordered list, so the order still reads.
 */
export function ThreeSteps() {
  return (
    <section className="bg-bone py-12 lg:py-16" aria-labelledby="steps-heading">
      <div className="mx-auto max-w-[1600px] px-6 lg:px-10">
        <Reveal>
          <h2
            id="steps-heading"
            className="display text-center text-[clamp(2.25rem,4vw,3.5rem)] text-ink"
          >
            {T.title}
          </h2>
        </Reveal>

        <ol className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3 lg:mt-12 lg:gap-5">
          {T.steps.map((step, i) => (
            <Reveal as="li" key={step.title} delay={i * 120}>
              <article className="flex h-full flex-col items-center rounded-[24px] bg-bone-deep px-8 py-12 text-center lg:py-14">
                <h3 className="text-[1.75rem] font-normal leading-tight tracking-[-0.01em] text-ink">
                  <span className="sr-only">Step {i + 1}: </span>
                  {step.title}
                </h3>
                <p className="mt-2 max-w-[17rem] text-[1.0625rem] font-light leading-relaxed text-ink-soft">
                  {step.body}
                </p>
              </article>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
