import Link from "next/link";
import { ArrowRightIcon, ExternalLinkIcon } from "lucide-react";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { BuyerForm } from "@/components/sale/BuyerForm";
import type { Kind } from "@/lib/explain";
import { BUY_BUDGETS, BUY_EXPERIENCE, BUY_TIMINGS } from "@/lib/sale/inquiry";
import { sourceById } from "@/lib/sale/scan";
import { SALE_SECTIONS, sectionById, type SaleSection } from "@/lib/sale/sections";
import { comparePrices, dollars, kindOf, listingPath, maybePlaceholder, priceText, similarAds } from "@/lib/sale/store";
import type { SaleListing } from "@/lib/sale/types";
import { paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";
import { US_STATES } from "@/lib/taxonomy";

/** The for-sale side of the site (src/lib/sale). Never shows or links a rental listing. */
const day = (ymd: string) => new Date(`${ymd.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const shortDay = (ymd: string) => new Date(`${ymd.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const sourceName = (l: SaleListing) => sourceById(l.source)?.name ?? "another website";
/** "Food stands and trailers" → "Food Stands and Trailers", for page titles. */
const titled = (s: string) => s.replace(/\b(?!and\b|or\b|for\b)[a-z]/g, (c) => c.toUpperCase());
const HOME = { name: "Rides for sale", path: paths.sale() };

function AdCard({ l }: { l: SaleListing }) {
  const { kind, sure } = kindOf(l);
  return (
    <Link href={listingPath(l)} className="card flex h-full flex-col p-5 transition-colors hover:border-ink" data-testid="sale-card">
      <p className="text-lg font-extrabold">{priceText(l)}</p>
      <h3 className="mt-1 font-sans text-base font-bold tracking-normal">{l.title}</h3>
      <p className="mt-1 text-sm text-ink-soft">{sure ? kind.name : sectionById(l.section)?.name}</p>
      <p className="mt-auto pt-3 text-xs text-muted">{l.postedOn ? `Advertised ${shortDay(l.postedOn)}` : "Date not given"} on {sourceName(l)}</p>
    </Link>
  );
}

const Cards = ({ ads }: { ads: SaleListing[] }) => <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="sale-list">{ads.map((l) => <li key={l.id}><AdCard l={l} /></li>)}</ul>;

function Buyers({ listing, section, sourcePath }: { listing?: SaleListing; section?: SaleSection; sourcePath: string }) {
  return (
    <section id="wanted" className="mt-14 scroll-mt-28 rounded-2xl border border-line bg-surface p-6 sm:p-8" aria-labelledby="wanted-heading">
      <h2 id="wanted-heading" className="text-2xl">{listing ? "Want this one, or something like it?" : "Tell us what you want to buy"}</h2>
      <p className="mb-6 mt-2 max-w-2xl text-ink-soft">We read every request and get in touch when we know of one. {listing ? "To ask about this ad, use the button to its own page." : "Ride owners tell us when they want to sell, and not every ride gets advertised."}</p>
      <BuyerForm listingId={listing?.id} section={section?.id ?? listing?.section} wants={listing?.title} sourcePath={sourcePath} states={US_STATES.map((s) => ({ abbr: s.abbr.toUpperCase(), name: s.name }))} budgets={BUY_BUDGETS} timings={BUY_TIMINGS} experience={BUY_EXPERIENCE} />
    </section>
  );
}

function SectionLinks({ counts, current }: { counts: Map<string, number>; current?: string }) {
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {SALE_SECTIONS.filter((s) => s.id !== current).map((s) => (
        <li key={s.id}>
          <Link href={paths.saleSection(s.id)} className="card flex h-full items-center justify-between gap-3 p-4 transition-colors hover:border-ink">
            <span><span className="block font-bold">{s.name}</span><span className="text-sm text-muted">{counts.get(s.id) ?? 0} ad{counts.get(s.id) === 1 ? "" : "s"}</span></span>
            <ArrowRightIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
const countBySection = (ads: SaleListing[]) => ads.reduce((m, l) => m.set(l.section, (m.get(l.section) ?? 0) + 1), new Map<string, number>());

export function SaleHome({ ads }: { ads: SaleListing[] }) {
  const crumbs = [{ name: "Home", path: paths.home() }, HOME];
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: paths.sale(), name: SALE_HOME.title, description: SALE_HOME.description, type: "CollectionPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl sm:text-5xl">Carnival rides and equipment for sale</h1>
      <p className="mt-4 max-w-3xl text-lg text-ink-soft">
        {ads.length ? `${ads.length} ads for used and new equipment from across the U.S., checked every day. ` : "Ads for used and new equipment from across the U.S., checked every day. "}
        Each one has its own page that says in plain English what it is, what it needs and what to check before you buy.
      </p>
      <h2 className="mt-10 text-2xl">Pick a section</h2>
      <SectionLinks counts={countBySection(ads)} />
      {ads.length > 0 && (
        <section className="mt-12" aria-labelledby="newest">
          <h2 id="newest" className="text-2xl">Newest ads</h2>
          <Cards ads={ads.slice(0, 12)} />
        </section>
      )}
      <Buyers sourcePath={paths.sale()} />
    </div>
  );
}

export const SALE_HOME = {
  title: "Used Carnival Rides and Equipment for Sale",
  description: "Used and new carnival rides, kiddie rides, games, food stands and show equipment for sale, updated daily, each explained in plain English.",
};
export const sectionMeta = (s: SaleSection, n: number) => ({ title: `Used ${titled(s.name)} for Sale`, description: `${n ? `${n} ads for` : "Ads for"} ${s.noun}, new and used, updated daily. See asking prices, what each one is and what to check before you buy.` });

export function SaleSectionPage({ section, ads }: { section: SaleSection; ads: SaleListing[] }) {
  const mine = ads.filter((l) => l.section === section.id);
  const path = paths.saleSection(section.id);
  const crumbs = [{ name: "Home", path: paths.home() }, HOME, { name: section.name, path }];
  const priced = mine.filter((l) => l.priceCents !== null && !maybePlaceholder(l.priceCents)).map((l) => l.priceCents!).sort((a, b) => a - b);
  const meta = sectionMeta(section, mine.length);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path, name: meta.title, description: meta.description, type: "CollectionPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">{section.name} for sale</h1>
      <p className="mt-4 max-w-3xl text-lg text-ink-soft">{section.intro}</p>
      {mine.length > 0 ? (
        <>
          <p className="mt-3 text-sm text-muted">{mine.length} ad{mine.length === 1 ? "" : "s"}{priced.length >= 5 ? `, asking ${dollars(priced[0])} to ${dollars(priced[priced.length - 1])}` : ""}. Newest first.</p>
          <Cards ads={mine} />
        </>
      ) : (
        <p className="card mt-6 p-6 text-ink-soft">Nothing is advertised here right now. We check every day. Tell us what you want below and we&rsquo;ll get in touch when we know of one.</p>
      )}
      <Buyers section={section} sourcePath={path} />
      <section className="mt-14" aria-labelledby="more-sections">
        <h2 id="more-sections" className="text-2xl">More equipment for sale</h2>
        <SectionLinks counts={countBySection(ads)} current={section.id} />
      </section>
    </div>
  );
}

/** What anyone should settle before paying for used equipment. General advice, no claim about one ad. */
const RIDE_CHECKS = [
  "Ask for the maker, model, year and serial number, and check them on the plate on the ride itself.",
  "Ask for the owner’s manual, the maintenance records and the last inspection report.",
  "Ask the maker if there are safety bulletins for that model, and whether parts are still made.",
  "See it set up and running with weight on it. A video is a start, not a check.",
  "Pay an independent, certified ride inspector to look at it before you pay the seller.",
  "Call your state’s ride inspection office and an insurance agent first. Rules and premiums decide if you can run it.",
];
const GENERAL_CHECKS = [
  "Ask for the maker, model, year and serial number, and for photos of the parts that wear.",
  "See it working before you pay, in person or on a live video call.",
  "Ask exactly what is included, and get the list in writing.",
];
const MONEY_CHECKS = [
  "Check who owns it: ask for the title or bill of sale, and whether a bank has a claim on it.",
  "Price the move before you agree. Freight, permits and a crane can cost as much as the equipment.",
];
const RIDES = new Set(["carnival-rides", "kiddie-rides", "thrill-rides"]);

export function adMeta(l: SaleListing) {
  const { kind, sure } = kindOf(l);
  const price = l.priceCents === null || maybePlaceholder(l.priceCents) ? null : dollars(l.priceCents);
  return {
    title: `${l.title} for Sale${price ? `, ${price}` : ""}`,
    description: `${l.title}${price ? `, asking ${price}` : ""}${l.postedOn ? `, advertised ${shortDay(l.postedOn)}` : ""}. ${sure ? `What ${kind.many} are, what they need` : "What it is, what it needs"} and what to check before you buy one.`,
  };
}

function Explained({ kind, sure }: { kind: Kind; sure: boolean }) {
  return (
    <section className="mt-4" aria-labelledby="explained" data-testid="sale-explained">
      <h2 id="explained" className="text-2xl">{sure ? `New to this? What ${kind.many} are` : "New to this? What this is"}</h2>
      <div className="mt-4 space-y-4 leading-relaxed text-ink-soft">
        <p>{kind.what}</p>
        <p>{kind.how}</p>
      </div>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="card p-5"><dt className="font-bold">Who it&rsquo;s for</dt><dd className="mt-1 text-sm leading-relaxed text-ink-soft">{kind.who}</dd></div>
        <div className="card p-5"><dt className="font-bold">What it needs</dt><dd className="mt-1 text-sm leading-relaxed text-ink-soft">{kind.needs}</dd></div>
      </dl>
    </section>
  );
}

export function SaleAdPage({ l, ads }: { l: SaleListing; ads: SaleListing[] }) {
  const section = sectionById(l.section)!;
  const { kind, sure } = kindOf(l);
  const path = listingPath(l);
  const meta = adMeta(l);
  const crumbs = [{ name: "Home", path: paths.home() }, HOME, { name: section.name, path: paths.saleSection(section.id) }, { name: l.title, path }];
  const compared = comparePrices(l, ads);
  const similar = similarAds(l, ads);
  const ended = !!l.endedAt;
  const checks = [...kind.buy, ...(RIDES.has(l.section) ? RIDE_CHECKS : GENERAL_CHECKS), ...MONEY_CHECKS];
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path, name: meta.title, description: meta.description, type: "WebPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      {/* On a phone the price and the button come right after the facts, before the reading matter. */}
      <div className="mt-6 grid gap-x-10 gap-y-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 lg:col-start-1">
          <p className="eyebrow">{ended ? "No longer advertised" : "For sale"}</p>
          <h1 className="mt-2 text-4xl" data-testid="sale-title">{l.title}</h1>
          {ended && <p role="status" className="mt-4 rounded-lg border border-line bg-accent-wash px-4 py-3" data-testid="sale-ended">This ad is gone from {sourceName(l)}, so it may be sold. Similar equipment is below.</p>}
          <dl className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface" data-testid="sale-facts">
            {([
              ["Asking price", priceText(l)],
              ["What it is", sure ? kind.name : section.name],
              ["Section", section.name],
              ["Advertised", l.postedOn ? day(l.postedOn) : "Date not given"],
              ["Where the ad is", `${sourceName(l)}, ad ${l.id.slice(1)}`],
              [ended ? "Ended" : "Last checked", day(l.endedAt ?? l.lastSeenAt)],
            ] as [string, string][]).map(([k, v]) => (
              <div key={k} className="grid gap-1 px-5 py-4 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] sm:gap-4"><dt className="text-muted">{k}</dt><dd className="font-medium sm:text-right">{v}</dd></div>
            ))}
          </dl>
          {maybePlaceholder(l.priceCents) && <p className="mt-3 text-sm text-muted">The ad says {dollars(l.priceCents!)}. Sellers often type a number like that when they want you to ask.</p>}
        </div>
        <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-10">
          <div className="card p-6 lg:sticky lg:top-36">
            <p className="text-sm text-muted">Asking price</p>
            <p className="mt-1 text-3xl font-extrabold">{priceText(l)}</p>
            {ended ? (
              <Link href="#wanted" className="btn-primary mt-5 w-full">Find me one like it</Link>
            ) : (
              <>
                <a href={paths.saleGo(l.id)} rel="nofollow noopener" target="_blank" className="btn-primary mt-5 w-full" data-testid="sale-go">See the ad and the seller <ExternalLinkIcon className="h-4 w-4" aria-hidden="true" /></a>
                <p className="mt-3 text-xs text-muted">Opens {sourceName(l)}. The seller&rsquo;s photos, description and contact are there, and you need to sign in to see the contact.</p>
                <Link href="#wanted" className="btn-ghost mt-4 w-full">Tell us what you need</Link>
              </>
            )}
            <p className="mt-4 text-xs text-muted">We don&rsquo;t sell this and haven&rsquo;t seen it. The deal is between you and the seller.</p>
          </div>
        </aside>
        <div className="min-w-0 lg:col-start-1">
          <Explained kind={kind} sure={sure} />
          {compared && (
            <section className="mt-10" aria-labelledby="compare" data-testid="sale-compare">
              <h2 id="compare" className="text-2xl">What others ask</h2>
              <p className="mt-3 leading-relaxed text-ink-soft">
                The {compared.ads} other ads we have for {compared.of} ask {dollars(compared.lowCents)} to {dollars(compared.highCents)}, with {dollars(compared.middleCents)} in the middle. Age, size, condition and whether it comes with a trailer explain most of the difference. These are asking prices, not what they sold for.
              </p>
            </section>
          )}
          <section className="mt-10" aria-labelledby="checks">
            <h2 id="checks" className="text-2xl">Before you buy</h2>
            <ol className="mt-4 list-decimal space-y-2.5 pl-5 leading-relaxed text-ink-soft">{checks.map((c) => <li key={c}>{c}</li>)}</ol>
          </section>
        </div>
      </div>
      {similar.length > 0 && (
        <section className="mt-14" aria-labelledby="similar">
          <h2 id="similar" className="text-2xl">Similar ads</h2>
          <Cards ads={similar} />
        </section>
      )}
      <Buyers listing={l} sourcePath={path} />
    </div>
  );
}
