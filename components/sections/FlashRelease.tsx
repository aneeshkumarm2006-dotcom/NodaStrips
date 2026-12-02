import Image from "next/image";
import Link from "next/link";
import { ArtSlot } from "@/components/ArtSlot";
import { RollLabel } from "@/components/RollLabel";
import { FLASH_RELEASE as F } from "@/lib/brand";
import { FlashCallouts } from "./FlashCallouts";
import { ScrambleLabel } from "./FlashMotion";
import { FlashSlides } from "./FlashSlides";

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
 * Nov 30 2026 doc: the card holds three slides that move on their own,
 * as Cymbiotika's "Better Absorption" card (see FlashSlides):
 *   1. the section as it was, without the note box — "We don't." now on a
 *      line of its own under "Some supplements make you wait.";
 *   2. "Faster absorption for effective support" as Cymbiotika's bar
 *      chart — NODA strips 5x against standard supplements 1x — with the
 *      source and the way into the science;
 *   3. "Easier to stick with." — 70%, and the client's line.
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
  const slideBackgrounds = [
    "flashrelease — floating strips",
    "sleep — dusk dunes",
    "energy — golden dunes",
  ];

  return (
    <FlashSlides
      frame="rounded-[32px] bg-[rgba(87,94,85,0.35)] p-6 text-[rgb(252,252,247)] backdrop-blur-[37.5px] sm:p-10 lg:px-14 lg:py-11"
      labels={[...F.slideLabels]}
      backgrounds={slideBackgrounds.map((brief) => (
        <ArtSlot
          key={brief}
          variant="still"
          brief={brief}
          showCaption={false}
          sizes="100vw"
          className="h-full w-full"
        />
      ))}
      footer={
        learnMore ? (
          <Link href={F.learnMore.href} className="cta-roll">
            <RollLabel text={F.learnMore.label} />
          </Link>
        ) : null
      }
      slides={[
        <TechnologySlide key="tech" />,
        <AbsorptionSlide key="absorption" />,
        <StickSlide key="stick" />,
      ]}
    />
  );
}

/** 1 — the section as it was: the headline, and the capsule with its callouts */
function TechnologySlide() {
  return (
    <div className="flex flex-col gap-6 lg:min-h-[340px] lg:flex-row lg:items-center">
      <div className="lg:w-[440px] lg:shrink-0">
        <ScrambleLabel
          text={F.label}
          className="flex items-center gap-2 font-sans text-xs font-normal uppercase leading-[18px] tracking-[0.08em]"
        />
        <h2 id="flash-heading" className="display mt-5 text-[clamp(2rem,3.3vw,3rem)]">
          {F.title}
          {/* On a line of its own now there is room (Nov 30 2026) */}
          <span className="mt-1 block">
            <span className="flash-emph">
              <span className="flash-emph-word">{F.titleEmphasis}</span>
            </span>
          </span>
        </h2>
      </div>

      <div className="relative w-full lg:h-[320px] lg:flex-1">
        {/* The capsule — Seed's, as a placeholder */}
        <div className="relative mx-auto aspect-square w-full max-w-[19rem] lg:absolute lg:left-1/2 lg:top-1/2 lg:w-[min(360px,100%)] lg:max-w-none lg:-translate-x-1/2 lg:-translate-y-1/2">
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
  );
}

/** 2 — Cymbiotika's "Better Absorption": a two-bar chart on a 0–5 scale */
function AbsorptionSlide() {
  const A = F.absorption;
  const ticks = Array.from({ length: A.max + 1 }, (_, i) => i);
  return (
    <div className="flex flex-col justify-center lg:min-h-[340px]">
      <h3 className="display text-[clamp(1.85rem,3.2vw,2.85rem)]">
        {F.stat.label}
        <sup className="ml-0.5 text-[0.45em]">{F.stat.mark}</sup>
      </h3>

      {/* The chart — a real table underneath, for screen readers */}
      <table className="sr-only">
        <caption>{F.stat.label}, relative absorption</caption>
        <tbody>
          {A.rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>{r.value}x</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div aria-hidden="true" className="mt-6 grid grid-cols-1 sm:mt-8 sm:grid-cols-[auto_1fr] sm:gap-x-10">
        {A.rows.map((r) => (
          <div key={r.label} className="contents">
            <p className="pb-2 pt-4 font-sans text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-white/85 sm:self-center sm:py-5 sm:text-xs">
              {r.label}
            </p>
            <div className="relative flex items-center border-l border-white/60 py-1 sm:py-5">
              <span
                className={`flash-bar block h-9 rounded-r-[6px] ${r.ours ? "bg-[#f0782c]" : "bg-[rgb(252,252,247)]/85"}`}
                // One scale for bars and ticks: the track less room for the label
                style={{ width: `calc((100% - 4rem) * ${r.value / A.max})` }}
              />
              <span
                className={`ml-3 text-[1.75rem] font-light leading-none ${r.ours ? "text-[#f6a56a]" : ""}`}
              >
                {r.value}x{r.ours && <sup className="ml-0.5 text-[0.5em]">{F.stat.figureMark}</sup>}
              </span>
            </div>
          </div>
        ))}
        {/* The scale */}
        <span className="hidden sm:block" />
        <div className="relative mt-2 h-4 font-sans text-[0.6875rem] text-white/70">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute -translate-x-1/2"
              style={{ left: `calc((100% - 4rem) * ${t / A.max})` }}
            >
              {t}
            </span>
          ))}
        </div>
      </div>

      <p className="mt-6 max-w-[38rem] text-[0.6875rem] font-light leading-[1.5] text-white/65">
        {F.source}
      </p>
    </div>
  );
}

/** 3 — "Easier to stick with." (70%, orange) + "Easy on the go." (95%, navy) */
function StickSlide() {
  const S = F.stick;
  const G = F.onTheGo;
  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:min-h-[340px] lg:grid-cols-2 lg:gap-14">
      <div className="flex flex-col">
        <h3 className="display text-[clamp(1.85rem,3.2vw,2.85rem)]">{S.title}</h3>
        <p className="mt-5 font-display text-[clamp(3.75rem,7.5vw,6.75rem)] font-light leading-none tracking-[-0.03em] text-[#f6a56a]">
          {S.figure}
          {S.unit}
        </p>
        {/* The share, as a bar across the column */}
        <div aria-hidden="true" className="mt-5 h-2 w-full max-w-[34rem] overflow-hidden rounded-full bg-white/20">
          <span className="flash-bar block h-full rounded-full bg-[#f0782c]" style={{ width: `${S.figure}%` }} />
        </div>
        <p className="mt-5 max-w-[30rem] text-[clamp(1rem,1.3vw,1.2rem)] font-light leading-snug">
          {S.body}
        </p>
      </div>

      <div className="flex flex-col">
        <h3 className="display text-[clamp(1.85rem,3.2vw,2.85rem)]">{G.title}</h3>
        <p className="mt-5 font-display text-[clamp(3.75rem,7.5vw,6.75rem)] font-light leading-none tracking-[-0.03em] text-sleep">
          {G.figure}
          {G.unit}
        </p>
        <div aria-hidden="true" className="mt-5 h-2 w-full max-w-[34rem] overflow-hidden rounded-full bg-white/20">
          <span className="flash-bar block h-full rounded-full bg-sleep" style={{ width: `${G.figure}%` }} />
        </div>
        <p className="mt-5 max-w-[30rem] text-[clamp(1rem,1.3vw,1.2rem)] font-light leading-snug">
          {G.body}
        </p>
      </div>
    </div>
  );
}
