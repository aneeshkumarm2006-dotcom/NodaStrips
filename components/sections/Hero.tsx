import { ArtSlot } from "@/components/ArtSlot";
import { RollLabel } from "@/components/RollLabel";
import { StripDoorway } from "@/components/StripDoorway";
import { HERO } from "@/lib/brand";

/**
 * 01 — Hero: a full-bleed photograph, the header floating over it, and
 * one column of type.
 *
 * Nov 19 2026 doc:
 *   · the column sits to the left, as sipmondays.com sets its hero — a
 *     left-aligned block, centred top to bottom, on the header's margin;
 *   · the type is vonder.ai's: "Wellness takes a new form" in GT Canon
 *     Light italic, the supporting line "Not a pill. Not a gummy." in GT
 *     Canon Regular (see the type note in app/layout.tsx);
 *   · the button is vonder.ai's pre-order button, its roll animation
 *     included (see RollLabel), reading "Shop Now".
 *
 * Nov 23 2026 doc: everything on one left edge; "Not a pill. Not a
 * gummy." in the italic and "Wellness takes a new form" upright; less
 * room between the headline and the button.
 *
 * The button still opens the strip doorway (see StripDoorway) and lands
 * on the shop, its own page.
 */
export function Hero({
  headlineFont,
}: {
  /** A CSS font-family for the headline only — the /type-test pages use
      it to try other faces (Nov 2026). The site itself never passes it. */
  headlineFont?: string;
} = {}) {
  return (
    <section
      className="relative isolate overflow-hidden text-cream"
      aria-labelledby="hero-heading"
    >
      <div className="absolute inset-0 -z-20">
        <ArtSlot
          variant="still"
          brief="hero — warm wall, leaf shadow, sleep carton"
          showCaption={false}
          sizes="100vw"
          className="h-full w-full"
        />
      </div>

      {/* A soft, warm darkening behind the column, and a little at the top
          for the header — the wall is bright enough to swallow cream type
          without it. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(55% 60% at 22% 50%, rgba(60,38,20,0.36) 0%, rgba(60,38,20,0.12) 60%, transparent 100%), linear-gradient(180deg, rgba(40,26,14,0.28) 0%, transparent 22%, transparent 78%, rgba(40,26,14,0.22) 100%)",
        }}
      />

      <div className="mx-auto flex min-h-svh max-w-[1600px] flex-col px-6 pb-10 pt-[calc(5rem+3rem)] lg:px-10">
        <div className="flex flex-1 flex-col items-start justify-center text-left">
          <p className="font-hero text-[clamp(1.125rem,1.5vw,1.5rem)] font-normal italic leading-tight tracking-[-0.01em] [text-shadow:0_1px_18px_rgba(40,24,10,0.25)]">
            {HERO.tagline}
          </p>

          <h1
            id="hero-heading"
            // GT Canon Light, upright, sentence case. The -0.04em pulls
            // the W's left sidebearing back onto the column's edge.
            className="-ml-[0.04em] mt-[clamp(0.5rem,1vw,1rem)] font-hero text-[clamp(2.75rem,5.6vw,5.5rem)] font-light leading-[1.02] tracking-[-0.012em] [text-shadow:0_2px_30px_rgba(40,24,10,0.22)]"
            style={headlineFont ? { fontFamily: headlineFont } : undefined}
          >
            {HERO.title[0]}
            <br />
            {HERO.title[1]}
          </h1>

          <StripDoorway
            href="/shop"
            className="cta-roll mt-[clamp(1.25rem,1.8vw,1.75rem)] min-w-[13rem]"
          >
            <RollLabel text={HERO.cta} />
          </StripDoorway>

          <p className="caps-wide mt-5 text-[0.6875rem] tracking-[0.3em] text-cream/85">
            {HERO.eyebrow}
          </p>
        </div>

        <a
          href="#products"
          className="caps-wide group mt-7 flex flex-col items-center self-center gap-2 text-[0.6875rem] text-cream/85 transition-colors hover:text-cream"
        >
          {HERO.more}
          <span
            aria-hidden="true"
            className="text-lg leading-none transition-transform duration-500 [transition-timing-function:var(--ease-quiet)] group-hover:translate-y-1"
          >
            ↓
          </span>
        </a>
      </div>
    </section>
  );
}
