import Image from "next/image";
import Link from "next/link";
import { ArtSlot } from "@/components/ArtSlot";
import { Reveal } from "@/components/Reveal";
import { FLASH_RELEASE as F } from "@/lib/brand";
import { FlashCallouts } from "./FlashCallouts";
import { ScrambleLabel, StatCount } from "./FlashMotion";

/**
 * 03 — FlashRelease® technology. A replica of Seed's ViaCap® section,
 * built to measurements taken off seed.com:
 *
 *   SECTION    full-bleed photographic ground, 80px / 32px padding
 *   CARD       32px radius, rgba(87,94,85,0.35) veil, 37.5px backdrop blur,
 *              80px padding, two columns 32px apart
 *   LEFT       507px. Mono label 12px/300 caps with a dot; headline
 *              40/44 at weight 350, −0.4px; a 380px note box — 0.8px
 *              white/25 hairline, 16px radius, 32px padding — holding an
 *              18px line and a 32px light stat. 24px between each.
 *   RIGHT      677px. The capsule animation, 484px, centred; "Outer" top
 *              left and "Inner" lower right, each a 12px/500 caps heading
 *              and 12px copy in a 200px column, joined to the capsule by a
 *              rule that draws itself in on scroll, as Seed's do — see
 *              FlashCallouts.
 *
 * Nov 2026: the ° after the stat is an asterisk, and its "placeholder
 * figure" footnote is gone. On scroll the label decodes itself and the
 * stat counts up, as Seed's do — see FlashMotion.
 *
 * Nov 23 2026: the headline is "Some supplements make you wait. We
 * don't.", with "We don't." in a light gold that rises in and underlines
 * itself once the card is on screen (.flash-emph in globals.css); the
 * note box steps out by its own padding, so its words start on the same
 * edge as the headline and the source.
 *
 * Seed's capsule animation stands in as a placeholder, per the client
 * ("use their capsule illustration for right now"). It is Seed's artwork
 * and must be replaced with a strip animation before launch.
 */
export function FlashRelease({
  learnMore = true,
}: {
  /** The link to /science — off on the science page itself */
  learnMore?: boolean;
} = {}) {
  return (
    <section
      // A full screen of it, edge to edge (third Nov 2026 doc: "Make it
      // cover the full screen with no white space")
      className="relative isolate flex min-h-svh items-center overflow-hidden px-4 py-16 sm:px-8 lg:py-12"
      aria-labelledby="flash-heading"
    >
      <div className="absolute inset-0 -z-10">
        <ArtSlot
          variant="still"
          brief="flashrelease — floating strips"
          showCaption={false}
          sizes="100vw"
          className="h-full w-full"
        />
        {/* Seed's ground is a deep green render; ours is a pale one. A sage
            shade brings it down to the same depth so the cream type keeps
            Seed's contrast through the card. */}
        <div aria-hidden="true" className="absolute inset-0 bg-[rgba(52,62,48,0.38)]" />
      </div>

      <Reveal className="mx-auto w-full max-w-[1376px]">
        <div className="flex flex-col gap-8 rounded-[32px] bg-[rgba(87,94,85,0.35)] p-7 text-[rgb(252,252,247)] backdrop-blur-[37.5px] sm:p-12 lg:min-h-[560px] lg:flex-row lg:items-start lg:p-20">
          {/* ------------------------------------------------ left */}
          <div className="lg:w-[507px] lg:shrink-0">
            <ScrambleLabel
              text={F.label}
              className="flex items-center gap-2 font-sans text-xs font-normal uppercase leading-[18px] tracking-[0.08em]"
            />

            <h2
              id="flash-heading"
              className="display mt-6 text-[clamp(2.125rem,3.3vw,3rem)]"
            >
              {F.title}{" "}
              <span className="flash-emph">
                <span className="flash-emph-word">{F.titleEmphasis}</span>
              </span>
            </h2>

            {/* The note box, out by its padding so the words inside line
                up with the headline above and the source below */}
            <div className="-ml-6 mt-6 flex w-[calc(100%+1.5rem)] max-w-[404px] items-center justify-between gap-6 rounded-2xl border-[0.8px] border-white/25 p-6 sm:-ml-8 sm:w-[calc(100%+2rem)] sm:max-w-[412px] sm:p-8">
              <p className="max-w-[12rem] text-lg font-[350] leading-[1.3] tracking-[-0.01em]">
                {F.stat.label}
                <sup className="ml-0.5 text-[0.6em]">{F.stat.mark}</sup>
              </p>
              <StatCount
                to={Number(F.stat.figure)}
                unit={F.stat.unit}
                mark={F.stat.figureMark}
                label={`${F.stat.figure}${F.stat.unit} faster`}
              />
            </div>

            {/* The source, small, under the box (Nov 19 2026) */}
            <p className="mt-3 max-w-[380px] text-[0.6875rem] font-light leading-[1.5] text-white/65">
              {F.source}
            </p>

            {/* And the way into the science, for anyone who wants more */}
            {learnMore && (
              <Link
                href={F.learnMore.href}
                className="group mt-7 inline-flex items-center gap-2 font-sans text-xs uppercase tracking-[0.08em]"
              >
                <span className="link-quiet">{F.learnMore.label}</span>
                <span
                  aria-hidden="true"
                  className="transition-transform duration-500 [transition-timing-function:var(--ease-quiet)] group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            )}
          </div>

          {/* ----------------------------------------------- right */}
          <div className="relative w-full lg:h-[400px] lg:flex-1">
            {/* The capsule — Seed's, as a placeholder */}
            <div className="relative mx-auto aspect-square w-full max-w-[22rem] lg:absolute lg:left-1/2 lg:top-1/2 lg:w-[min(484px,100%)] lg:max-w-none lg:-translate-x-1/2 lg:-translate-y-1/2">
              <Image
                src="/photos/placeholder-viacap.gif"
                alt="Placeholder animation: a capsule opening to release its contents. To be replaced with a NODA strip animation."
                fill
                unoptimized
                sizes="484px"
                className="object-contain"
              />
            </div>

            {/* Outer and inner, with the rules that draw in on scroll */}
            <FlashCallouts outer={F.outer} inner={F.inner} />
          </div>
        </div>
      </Reveal>
    </section>
  );
}
