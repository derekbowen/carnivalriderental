import type { Metadata } from "next";
import { ArrowRightIcon, CheckIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, FaqSection, JsonLd, LinkGrid } from "@/components/pseo";
import { GUIDES, guideById } from "@/lib/content/guides";
import { FOOTER_EVENTS, FOOTER_RIDE_TYPES } from "@/lib/seo/footer-links";
import { seoMetadata } from "@/lib/seo/metadata";
import { guideGate } from "@/lib/seo/pseo";
import { paths } from "@/lib/seo/routes";
import { articleNode, pageGraph } from "@/lib/seo/structured-data";
import { BRAND } from "@/lib/config";

/**
 * Buyer education: free, public, substantial. Indexable only for the exact paths in the approved
 * indexing cohort (pilot.ts, wave 3) with public indexing on (guideGate); those are in the sitemap.
 */
export const dynamicParams = false;

type P = { guide: string };

const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

export function generateStaticParams(): P[] {
  return GUIDES.map((g) => ({ guide: g.id }));
}

export async function generateMetadata({ params }: { params: Promise<P> }): Promise<Metadata> {
  const g = guideById((await params).guide);
  if (!g) return {};
  return seoMetadata({ path: paths.guide(g.id), title: g.metaTitle, description: g.metaDescription, gate: guideGate(g.id) });
}

export default async function GuidePage({ params }: { params: Promise<P> }) {
  const g = guideById((await params).guide);
  if (!g) notFound();
  const path = paths.guide(g.id);
  const crumbs = [{ name: "Home", path: paths.home() }, { name: g.title, path }];
  const checklistTitle = g.checklistTitle ?? "Quote comparison checklist";
  const contents = [...(g.figures ? [{ id: "figures", heading: g.figures.heading }] : []), ...g.sections, { id: "checklist", heading: checklistTitle }];
  const related = (g.related ?? []).flatMap((r) => {
    const other = guideById(r.id);
    return other ? [{ ...r, title: other.title, href: paths.guide(other.id) }] : [];
  });
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <JsonLd nodes={[...pageGraph({ path, name: g.title, description: g.metaDescription, type: "WebPage", crumbs, faq: g.faq, video: g.video && { ...g.video, name: g.video.title }, hasArticle: true }), articleNode({ path, headline: g.title, description: g.answer, published: g.published, updated: g.updated })]} />
      <Breadcrumbs items={crumbs} />
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_320px]">
        {/* min-w-0: a grid cell grows to its widest content otherwise, and the figures table would widen the page on phones. */}
        <article className="min-w-0">
          <p className="eyebrow">Buyer guide</p>
          <h1 className="mt-2 text-4xl sm:text-5xl">{g.title}</h1>
          <p className="mt-3 text-sm text-muted">By {BRAND.name} · Updated <time dateTime={g.updated}>{longDate(g.updated)}</time></p>
          <div className="mt-5 max-w-3xl rounded-2xl border border-line bg-accent-wash p-5" data-testid="guide-answer">
            <p className="text-sm font-semibold">Short answer</p>
            <p className="mt-1 text-lg leading-relaxed">{g.answer}</p>
          </div>
          <p className="mt-6 max-w-3xl leading-relaxed text-ink-soft">{g.intro}</p>

          {g.video && (
            <section aria-labelledby="video-heading" className="mt-8 grid items-start gap-6 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-[240px_1fr]">
              {/* Self-hosted, loads nothing until played; captions match the voiceover. */}
              <video controls playsInline preload="none" poster={g.video.poster} width={720} height={1280} aria-describedby="video-transcript" className="mx-auto aspect-[9/16] h-auto w-full max-w-[240px] rounded-xl bg-ink">
                <source src={g.video.src} type="video/mp4" />
                <track kind="captions" src={g.video.captions} srcLang="en" label="English" />
              </video>
              <div>
                <p className="eyebrow">Watch</p>
                <h2 id="video-heading" className="mt-1 text-2xl">{g.video.title}</h2>
                <p className="mt-2 leading-relaxed text-ink-soft">{g.video.description}</p>
                <details className="mt-4 text-sm">
                  <summary className="cursor-pointer font-semibold">Read the transcript</summary>
                  <div id="video-transcript" className="mt-3 space-y-2 leading-relaxed text-ink-soft">
                    {g.video.transcript.map((line) => <p key={line}>{line}</p>)}
                  </div>
                </details>
              </div>
            </section>
          )}

          <nav aria-label="In this guide" className="mt-8 rounded-2xl border border-line bg-surface p-5">
            <p className="text-sm font-semibold">In this guide</p>
            <ol className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
              {contents.map((c, i) => <li key={c.id}><a href={`#${c.id}`} className="text-ink-soft hover:text-ink hover:underline">{i + 1}. {c.heading}</a></li>)}
            </ol>
          </nav>

          {g.figures && (
            <section id="figures" className="mt-12 scroll-mt-24" aria-labelledby="figures-heading">
              <h2 id="figures-heading" className="text-3xl">{g.figures.heading}</h2>
              {/* Scrolls sideways on a phone; focusable so it can be scrolled from the keyboard. */}
              <div className="mt-5 overflow-x-auto rounded-2xl border border-line bg-surface" tabIndex={0} role="region" aria-labelledby="figures-heading">
                <table className="w-full min-w-[560px] text-left text-sm" data-testid="guide-figures">
                  <thead className="border-b border-line-strong">
                    <tr>{g.figures.columns.map((c) => <th key={c} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{c}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {g.figures.rows.map(([name, ...cells]) => (
                      <tr key={name}>
                        <th scope="row" className="px-4 py-2.5 font-medium">{name}</th>
                        {cells.map((c, i) => <td key={i} className="whitespace-nowrap px-4 py-2.5 text-ink-soft">{c}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-sm text-muted">{g.figures.note}</p>
            </section>
          )}

          {g.sections.map((s) => (
            <section key={s.id} id={s.id} className="mt-12 scroll-mt-24" aria-labelledby={`${s.id}-heading`}>
              <h2 id={`${s.id}-heading`} className="text-3xl">{s.heading}</h2>
              <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">{s.intro}</p>
              <ul className="mt-5 space-y-2.5">
                {s.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[15px] leading-relaxed"><CheckIcon className="mt-1 h-4 w-4 shrink-0 text-accent-strong" aria-hidden="true" />{item}</li>
                ))}
              </ul>
              {s.note && <p className="mt-4 rounded-xl bg-accent-wash p-4 text-sm text-ink-soft">{s.note}</p>}
            </section>
          ))}

          <section id="checklist" className="mt-12 scroll-mt-24" aria-labelledby="checklist-heading">
            <h2 id="checklist-heading" className="text-3xl">{checklistTitle}</h2>
            <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">{g.checklistIntro ?? "Ask every operator the same questions and write the answers side by side. The cheapest headline price is rarely the cheapest quote once transport, crew, power and hours are included."}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {g.checklist.map((c) => (
                <div key={c.group} className="rounded-2xl border border-line bg-surface p-5">
                  <h3 className="font-sans text-lg font-bold tracking-normal">{c.group}</h3>
                  <ol className="mt-3 space-y-2 text-sm text-ink-soft">
                    {c.questions.map((q, i) => <li key={q} className="flex gap-2"><span className="font-semibold text-ink">{i + 1}.</span>{q}</li>)}
                  </ol>
                </div>
              ))}
            </div>
          </section>

          <FaqSection faq={g.faq} />

          {related.length > 0 && (
            <section className="mt-12 rounded-2xl border border-line bg-surface p-5" aria-labelledby="related-guides-heading" data-testid="related-guides">
              <h2 id="related-guides-heading" className="text-2xl">{related.length > 1 ? "Related guides" : "Related guide"}</h2>
              {related.map((r) => (
                <p key={r.id} className="mt-2 leading-relaxed text-ink-soft">{r.text} <Link href={r.href} className="font-semibold text-accent-strong hover:underline">{r.title} →</Link></p>
              ))}
            </section>
          )}
        </article>

        <aside className="space-y-4 lg:pt-14" aria-label="Next steps">
          <div className="card p-5">
            <h2 className="text-lg">Ready to find rides?</h2>
            <p className="mt-2 text-sm text-ink-soft">Browse carnival rides from operators near your event, then use Event Access to contact the operators who list them.</p>
            <Link href={paths.search()} className="btn-primary mt-4 w-full">Find carnival rides <ArrowRightIcon className="h-4 w-4" aria-hidden="true" /></Link>
            <Link href={paths.connect()} className="btn-ghost mt-2 w-full">Connect with operators</Link>
          </div>
          <div className="card p-5 text-sm">
            <h2 className="text-lg">Rides by type</h2>
            <ul className="mt-3 space-y-2 text-ink-soft">
              {FOOTER_RIDE_TYPES.map((l) => <li key={l.href}><Link href={l.href} className="hover:text-ink hover:underline">{l.label}</Link></li>)}
            </ul>
          </div>
        </aside>
      </div>
      <LinkGrid title="Rides for your kind of event" links={FOOTER_EVENTS} />
    </div>
  );
}
