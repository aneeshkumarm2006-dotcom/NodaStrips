import Link from "next/link";
import { ArtSlot } from "@/components/ArtSlot";
import { JournalNewsletter } from "@/components/JournalNewsletter";
import { PageHeader } from "@/components/PageHeader";
import { Reveal } from "@/components/Reveal";
import {
  JOURNAL_NAME,
  JOURNAL_POSTS,
  JOURNAL_SIDES,
  type JournalSide,
} from "@/lib/brand";

export function JournalListing({ side }: { side: JournalSide }) {
  const meta = JOURNAL_SIDES[side];
  const otherSide: JournalSide = side === "day" ? "night" : "day";
  const other = JOURNAL_SIDES[otherSide];
  const posts = JOURNAL_POSTS.filter((p) => p.side === side);
  const [lead, ...rest] = posts;

  return (
    <>
      <PageHeader
        index={JOURNAL_NAME}
        title={meta.title}
        intro={meta.description}
      />

      {/* Side navigation bar */}
      <div className="bg-bone pb-10">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 border-b border-hairline px-6 pb-6 lg:px-10">
          <Link href="/sleep-journal" className="micro link-quiet text-ink-soft">
            ← {JOURNAL_NAME}
          </Link>
          <Link
            href={`/sleep-journal/${other.slug}`}
            className="micro link-quiet text-ink"
          >
            {other.title} →
          </Link>
        </div>
      </div>

      {/* Lead article */}
      {lead && (
        <section className="bg-bone pb-20 lg:pb-24" aria-label="Latest entry">
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10">
            <Reveal>
              <Link
                href={`/sleep-journal/${lead.slug}`}
                className="group grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16"
              >
                <ArtSlot
                  variant="still"
                  onDark={false}
                  showCaption={false}
                  brief={lead.brief}
                  className="aspect-16/10 w-full rounded-2xl"
                />
                <div>
                  <div className="flex items-center gap-3">
                    <span className="micro text-ink-soft">{lead.kicker}</span>
                    <span aria-hidden="true" className="text-ink-soft opacity-40">
                      ·
                    </span>
                    <span className="micro text-ink-soft">{lead.readTime}</span>
                  </div>
                  <h2 className="display mt-5 text-[clamp(2rem,4vw,3.25rem)]">
                    <span className="link-quiet">{lead.title}</span>
                  </h2>
                  <p className="prose-quiet mt-6 max-w-md text-ink-soft">
                    {lead.excerpt}
                  </p>
                  <span className="micro mt-8 inline-flex items-center gap-2.5">
                    Read the entry
                    <span
                      aria-hidden="true"
                      className="transition-transform duration-500 [transition-timing-function:var(--ease-quiet)] group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </span>
                </div>
              </Link>
            </Reveal>
          </div>
        </section>
      )}

      {/* Remaining entries */}
      <section className="bg-bone pb-20 lg:pb-28" aria-label="All entries">
        <div className="mx-auto max-w-[1600px] px-6 lg:px-10">
          {rest.length > 0 && (
            <ul className="grid grid-cols-1 gap-x-8 gap-y-14 border-t border-hairline pt-14 md:grid-cols-2 lg:grid-cols-3">
              {rest.map((post, i) => (
                <Reveal as="li" key={post.slug} delay={i * 110}>
                  <Link href={`/sleep-journal/${post.slug}`} className="group block">
                    <ArtSlot
                      variant={i % 2 === 0 ? "macro" : "field"}
                      onDark={i % 2 !== 0}
                      showCaption={false}
                      showMark={false}
                      brief={post.brief}
                      className="aspect-4/3 w-full rounded-2xl"
                    />
                    <div className="mt-6 flex items-center gap-3">
                      <span className="micro text-ink-soft">{post.kicker}</span>
                      <span aria-hidden="true" className="text-ink-soft opacity-40">
                        ·
                      </span>
                      <span className="micro text-ink-soft">{post.readTime}</span>
                    </div>
                    <h3 className="display mt-4 text-[1.6rem] leading-tight">
                      <span className="link-quiet">{post.title}</span>
                    </h3>
                    <p className="mt-3 max-w-sm leading-relaxed text-ink-soft">
                      {post.excerpt}
                    </p>
                  </Link>
                </Reveal>
              ))}
            </ul>
          )}

          <Reveal delay={200}>
            <p className="mt-14 max-w-2xl text-sm leading-relaxed text-ink-soft opacity-70">
              Placeholder entries. Every article on this page is unreviewed and
              written to hold the structure — nothing here is publishable copy.
            </p>
          </Reveal>
        </div>
      </section>

      <JournalNewsletter />
    </>
  );
}
