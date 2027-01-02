import Link from "next/link";
import { ArrowRightIcon, ExternalLinkIcon } from "lucide-react";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { BuyerForm } from "@/components/sale/BuyerForm";
import type { Kind } from "@/lib/explain";
import { artOf, type SaleArt } from "@/lib/sale/art";
import { PhotoCredit } from "@/components/PhotoCredit";
import { PriceBoard, PriceFacts } from "@/components/PriceBoard";
import { BUY_BUDGETS, BUY_EXPERIENCE, BUY_PAYING, BUY_TIMINGS } from "@/lib/sale/inquiry";
import { badges, goingRate, othersLike, ratesByKind, rateText, sectionRate, type Badge, type GoingRate } from "@/lib/sale/market";
import { OWN, type PublicAd } from "@/lib/sale/own";
import { SOURCES, sourceById } from "@/lib/sale/scan";
import { SALE_SECTIONS, sectionById, type SaleSection } from "@/lib/sale/sections";
import { dollars, kindOf, listingPath, maybePlaceholder, priceText, similarAds } from "@/lib/sale/store";
import type { SaleListing } from "@/lib/sale/types";
import { paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";
import { US_STATES } from "@/lib/taxonomy";

/** The for-sale side of the site (src/lib/sale). Never shows or links a rental listing. */
const day = (ymd: string) => new Date(`${ymd.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const shortDay = (ymd: string) => new Date(`${ymd.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const sourceName = (l: SaleListing) => (l.source === OWN ? "this site" : sourceById(l.source)?.name ?? "another website");
/** "Food stands and trailers" → "Food Stands and Trailers", for page titles. */
const titled = (s: string) => s.replace(/\b(?!and\b|or\b|for\b)[a-z]/g, (c) => c.toUpperCase());
const HOME = { name: "Rides for sale", path: paths.sale() };

/** On the photo itself: a card must never look like it shows the thing for sale when it doesn't. */
const TAG: Record<SaleArt["match"], string> = { same: "Same kind, not this one", alike: "Similar, not this one", midway: "Not this one" };

/** The seller's own photos stay on the website they are on; this button goes straight to them (founder, 2026-12-31). */
const SEE_PHOTOS = "See this one\u2019s photos";

const TONES: Record<Badge["tone"], string> = { good: "bg-ok-wash text-ok", plain: "bg-canvas text-ink-soft ring-1 ring-inset ring-line-strong", careful: "bg-warn-wash text-warn" };
const Chip = ({ b }: { b: Badge }) => <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${TONES[b.tone]}`}>{b.label}</span>;

function AdCard({ l, ads, picture }: { l: SaleListing; ads: SaleListing[]; picture: boolean }) {
  const { kind, sure } = kindOf(l);
  const chips = badges(l, ads).slice(0, 2);
  const rate = goingRate(l, ads);
  return (
    <div className="card relative flex h-full flex-col overflow-hidden transition-colors hover:border-ink">
      {picture && (
        <span className="relative block">
          {/* eslint-disable-next-line @next/next/no-img-element -- already the right size */}
          <img src={l.photos ? paths.salePhoto(l.id, 1) : artOf(l).src} alt="" width={960} height={640} loading="lazy" decoding="async" className="aspect-[3/2] w-full object-cover" />
          {!l.photos && <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-xs font-semibold text-white" data-testid="photo-tag">{TAG[artOf(l).match]}</span>}
        </span>
      )}
      <span className="flex flex-1 flex-col p-5">
        <span className="text-lg font-extrabold">{priceText(l)}</span>
        {/* The whole card opens our page about the ad; the button below lies on top of it and opens the ad itself. */}
        <Link href={listingPath(l)} className="mt-1 font-bold leading-snug after:absolute after:inset-0" data-testid="sale-card">{l.title}</Link>
        <span className="mt-1 text-sm text-ink-soft">{sure ? kind.name : sectionById(l.section)?.name}{l.place ? `, ${l.place}` : ""}</span>
        {rate && <span className="mt-2 text-sm" data-testid="card-rate"><span className="text-muted">Going rate</span> <strong>{rateText(rate)}</strong> <span className="text-muted">from {rate.prices} others</span></span>}
        {chips.length > 0 && <span className="mt-3 flex flex-wrap gap-1.5" data-testid="sale-badges">{chips.map((b) => <Chip key={b.id} b={b} />)}</span>}
        <span className="mt-auto pt-3 text-xs text-muted">{l.postedOn ? `Advertised ${shortDay(l.postedOn)} on` : "On"} {sourceName(l)}</span>
        {picture && l.source !== OWN && !l.endedAt && <a href={paths.saleGo(l.id)} rel="nofollow noopener" target="_blank" className="btn-ghost relative z-10 mt-3 self-start text-sm" data-testid="sale-see-photos">{SEE_PHOTOS} <ExternalLinkIcon className="h-4 w-4" aria-hidden="true" /></a>}
      </span>
    </div>
  );
}

const Cards = ({ show, ads, pictures = true }: { show: SaleListing[]; ads: SaleListing[]; pictures?: boolean }) => <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="sale-list">{show.map((l) => <li key={l.id}><AdCard l={l} ads={ads} picture={pictures} /></li>)}</ul>;

const kindAnchor = (id: string) => `kind-${id}`;
/** Every ad of a long section as a plain list, by kind, so none is more than one click away. */
function ByKind({ show }: { show: SaleListing[] }) {
  const groups = new Map<string, { id?: string; name: string; ads: SaleListing[] }>();
  const rest: SaleListing[] = [];
  for (const l of show) {
    const { kind, sure } = kindOf(l);
    if (!sure) rest.push(l);
    else if (groups.has(kind.id)) groups.get(kind.id)!.ads.push(l);
    else groups.set(kind.id, { id: kind.id, name: kind.many, ads: [l] });
  }
  const many = [...groups.values()].filter((g) => g.ads.length > 1).sort((a, b) => b.ads.length - a.ads.length);
  const single = [...groups.values()].filter((g) => g.ads.length === 1).map((g) => g.ads[0]);
  const lists: { id?: string; name: string; ads: SaleListing[] }[] = [...many, ...(single.length ? [{ name: "one of each", ads: single }] : []), ...(rest.length ? [{ name: "everything else", ads: rest }] : [])];
  return (
    <section className="mt-14" aria-labelledby="all-ads">
      <h2 id="all-ads" className="text-2xl">All {show.length} ads, by kind</h2>
      <div className="mt-4 gap-8 sm:columns-2 lg:columns-3" data-testid="sale-by-kind">
        {lists.map((g) => (
          <div key={g.name} id={g.id && kindAnchor(g.id)} className="mb-6 scroll-mt-28 break-inside-avoid-column">
            <h3 className="font-sans text-base font-bold tracking-normal">{g.name.charAt(0).toUpperCase() + g.name.slice(1)} <span className="font-normal text-muted">({g.ads.length})</span></h3>
            <ul className="mt-1.5 space-y-1 text-sm">
              {g.ads.map((l) => <li key={l.id}><Link href={listingPath(l)} className="underline decoration-line-strong underline-offset-2 hover:decoration-ink">{l.title}</Link>{l.priceCents !== null && !maybePlaceholder(l.priceCents) && <span className="text-muted">, {dollars(l.priceCents)}</span>}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * How many of each kind are out there and what they go for (founder, 2027-01-02: not at the bottom, but part of the
 * category). Each row leads to the ads of that kind.
 */
function GoingRates({ show, ads, here }: { show: SaleListing[]; ads: SaleListing[]; here?: string }) {
  const rates = ratesByKind(show, ads);
  if (!rates.length) return null;
  return (
    <section className="mt-8" aria-labelledby="rates" data-testid="sale-rates">
      <h2 id="rates" className="text-2xl">What they go for right now</h2>
      <PriceBoard className="mt-3" rows={rates.map((r) => ({ id: r.id, href: `${r.section === here ? "" : paths.saleSection(r.section)}#${kindAnchor(r.id)}`, name: r.name.charAt(0).toUpperCase() + r.name.slice(1), count: `${r.ads} out there`, price: rateText(r) }))} />
      <p className="mt-2 text-sm text-muted">Half of today&rsquo;s ads with a price ask between these two numbers. Asking prices, not what anything sold for.</p>
    </section>
  );
}

function Buyers({ listing, section, sourcePath }: { listing?: SaleListing; section?: SaleSection; sourcePath: string }) {
  const own = listing?.source === OWN && !listing.endedAt;
  return (
    <section id="wanted" className="mt-14 scroll-mt-28 rounded-2xl border border-line bg-surface p-6 sm:p-8" aria-labelledby="wanted-heading">
      <h2 id="wanted-heading" className="text-2xl">{own ? "Ask the seller about this one" : listing ? "Want this one, or something like it?" : "Tell us what you want to buy"}</h2>
      <p className="mb-6 mt-2 max-w-2xl text-ink-soft">{own ? "The seller wants to know who’s asking. Your answers go straight to them, and they call or email you." : "We read every request and get in touch when we know of one."} {own ? "" : listing ? "To ask about this ad, use the button to its own page." : "Ride owners tell us when they want to sell, and not every ride gets advertised."}</p>
      <BuyerForm listingId={listing?.id} section={section?.id ?? listing?.section} wants={listing?.title} sourcePath={sourcePath} states={US_STATES.map((s) => ({ abbr: s.abbr.toUpperCase(), name: s.name }))} budgets={BUY_BUDGETS} timings={BUY_TIMINGS} experience={BUY_EXPERIENCE} paying={BUY_PAYING} />
    </section>
  );
}

function SectionLinks({ ads, current }: { ads: SaleListing[]; current?: string }) {
  const bySection = new Map(SALE_SECTIONS.map((s) => [s.id, ads.filter((l) => l.section === s.id)]));
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {SALE_SECTIONS.filter((s) => s.id !== current).map((s) => (
        <li key={s.id}>
          <Link href={paths.saleSection(s.id)} className="card flex h-full items-center justify-between gap-3 p-4 transition-colors hover:border-ink">
            <SectionFacts name={s.name} mine={bySection.get(s.id)!} />
            <ArrowRightIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
function SectionFacts({ name, mine }: { name: string; mine: SaleListing[] }) {
  const rate = sectionRate(mine);
  return (
    <span>
      <span className="block font-bold">{name}</span>
      <span className="block text-sm text-muted">{mine.length} ad{mine.length === 1 ? "" : "s"}{rate ? <>, half ask <strong className="text-ink">{rateText(rate)}</strong></> : ""}</span>
    </span>
  );
}

export function SaleHome({ ads }: { ads: SaleListing[] }) {
  const names = SOURCES.filter((s) => ads.some((l) => l.source === s.id)).map((s) => s.name);
  const sites = names.length;
  const crumbs = [{ name: "Home", path: paths.home() }, HOME];
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: paths.sale(), name: SALE_HOME.title, description: SALE_HOME.description, type: "CollectionPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl sm:text-5xl">Carnival rides and equipment for sale</h1>
      <p className="mt-4 max-w-3xl text-lg text-ink-soft">
        {ads.length ? `${ads.length.toLocaleString("en-US")} ads for used and new equipment${sites > 1 ? ` from ${sites} websites` : ""}, checked every day. ` : "Ads for used and new equipment, checked every day. "}
        Each one has its own page that says in plain English what it is, what it needs and what to check before you buy.
      </p>
      <h2 className="mt-10 text-2xl">Pick a section</h2>
      <SectionLinks ads={ads} />
      <GoingRates show={ads} ads={ads} />
      {ads.length > 0 && (
        <section className="mt-12" aria-labelledby="newest">
          <h2 id="newest" className="text-2xl">Newest ads</h2>
          <Cards show={ads.slice(0, 12)} ads={ads} />
        </section>
      )}
      <p className="mt-10 rounded-2xl border border-line bg-surface p-6"><strong>Selling something?</strong> <span className="text-ink-soft">The ad is free, and buyers tell you their budget before they get to you.</span> <Link href={paths.salePlaceAd()} className="font-semibold underline">Place an ad</Link></p>
      {sites > 0 && (
        <section className="mt-14" aria-labelledby="sources">
          <h2 id="sources" className="text-2xl">Where the ads come from</h2>
          <p className="mt-2 max-w-3xl text-ink-soft">Every day we look at {names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`}. We list the title, the price and the date, explain what it is, and send you to the ad itself for the photos and the seller.</p>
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
export const sectionMeta = (s: SaleSection, n: number) => ({ title: `Used and New ${titled(s.name)} for Sale`, description: `${n ? `${n} ads for` : "Ads for"} ${s.noun}, new and used, updated daily. See asking prices, what each one is and what to check before you buy.` });

/** Ads shown as cards; a longer section lists the rest by kind. */
const CARDS = 48;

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
          <p className="mt-3 text-sm text-muted">{mine.length} ad{mine.length === 1 ? "" : "s"}{priced.length >= 5 ? `, asking ${dollars(priced[0])} to ${dollars(priced[priced.length - 1])}` : ""}. {mine.length > CARDS ? `The newest ${CARDS} come first, then a list of all of them.` : "Newest first."}</p>
          <GoingRates show={mine} ads={ads} here={section.id} />
          <h2 className="mt-10 text-2xl">{mine.length > CARDS ? "Newest ads" : "The ads"}</h2>
          <Cards show={mine.slice(0, CARDS)} ads={ads} />
          {mine.length > CARDS && <ByKind show={mine} />}
        </>
      ) : (
        <p className="card mt-6 p-6 text-ink-soft">Nothing is advertised here right now. We check every day. Tell us what you want below and we&rsquo;ll get in touch when we know of one.</p>
      )}
      <Buyers section={section} sourcePath={path} />
      <section className="mt-14" aria-labelledby="more-sections">
        <h2 id="more-sections" className="text-2xl">More equipment for sale</h2>
        <SectionLinks ads={ads} current={section.id} />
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

/**
 * Right under the title (founder, 2027-01-02): how many others are out there, what they go for and where this ad sits
 * among them. The scale is by ratio, so one very dear ad doesn't squeeze the rest.
 */
function Value({ l, rate, others }: { l: SaleListing; rate: GoingRate; others: number }) {
  const own = rate.below === null ? null : l.priceCents!;
  const low = Math.min(rate.cheapestCents, own ?? Infinity), high = Math.max(rate.dearestCents, own ?? 0);
  const x = (cents: number) => (high > low ? (Math.log(cents / low) / Math.log(high / low)) * 100 : 50);
  const from = x(Math.max(rate.lowCents, low)), to = x(Math.min(rate.highCents, high));
  return (
    <PriceFacts className="mt-5" testId="sale-value" title={`What ${rate.of} go for right now`}
      facts={[...(own === null ? [] : [["This one asks", dollars(own)] as [string, string]]), ["Half ask between", rateText(rate)], ["Others out there", String(others)]]}
      note={`From the ${rate.prices} others with a price on the websites we check. ${dollars(rate.middleCents)} is the middle. These are asking prices, not what they sold for: age, size, condition and a trailer explain most of the difference.`}>
      <div className="mt-4" role="img" aria-label={`Asking prices from ${dollars(low)} to ${dollars(high)}${own === null ? "" : `, this one at ${dollars(own)}`}`}>
        {own !== null && <p className="relative h-6 text-sm font-bold"><span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${Math.min(90, Math.max(10, x(own))).toFixed(1)}%` }}>This one</span></p>}
        <p className="relative h-2 rounded-full bg-line-strong">
          <span className="absolute h-2 rounded-full bg-ok" style={{ left: `${from.toFixed(1)}%`, width: `${Math.max(2, to - from).toFixed(1)}%` }} />
          {own !== null && <span className="absolute -top-1.5 h-5 w-5 -translate-x-1/2 rounded-full bg-pop" style={{ left: `${Math.min(98, Math.max(2, x(own))).toFixed(1)}%` }} />}
        </p>
        <p className="mt-2.5 flex justify-between text-sm text-muted"><span>{dollars(low)}</span><span>{dollars(high)}</span></p>
      </div>
    </PriceFacts>
  );
}

export function SaleAdPage({ l, ads, own = null }: { l: SaleListing; ads: SaleListing[]; own?: PublicAd | null }) {
  const section = sectionById(l.section)!;
  const { kind, sure } = kindOf(l);
  const path = listingPath(l);
  const meta = adMeta(l);
  const crumbs = [{ name: "Home", path: paths.home() }, HOME, { name: section.name, path: paths.saleSection(section.id) }, { name: l.title, path }];
  const source = sourceById(l.source);
  const rate = goingRate(l, ads);
  const chips = badges(l, ads);
  const art = artOf(l);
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
          {rate && <Value l={l} rate={rate} others={othersLike(l, ads) ?? rate.prices} />}
          <dl className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface" data-testid="sale-facts">
            {([
              ...(rate && rate.below !== null ? [] : [["Asking price", priceText(l)] as [string, string]]),
              ["What it is", sure ? kind.name : section.name],
              ["Section", section.name],
              ...(own ? [["Where it is", `${own.city}, ${own.state}`] as [string, string], ["New or used", own.condition === "new" ? "New" : "Used"] as [string, string]] : []),
              l.postedOn ? ["Advertised", day(l.postedOn)] : ["We first saw it", day(l.firstSeenAt)],
              ...(l.source === OWN ? [] : [["Where the ad is", `${sourceName(l)}${source?.adNumbers ? `, ad ${l.id.slice(1)}` : ""}`] as [string, string]]),
              ...(l.source === OWN && !ended ? [] : [[ended ? "Ended" : "Last checked", day(l.endedAt ?? l.lastSeenAt)] as [string, string]]),
            ] as [string, string][]).map(([k, v]) => (
              <div key={k} className="grid gap-1 px-5 py-4 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] sm:gap-4"><dt className="text-muted">{k}</dt><dd className="font-medium sm:text-right">{v}</dd></div>
            ))}
          </dl>
          {own && own.photos > 0 ? (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2" data-testid="sale-photos">
              {Array.from({ length: own.photos }, (_, i) => i + 1).map((n) => (
                // eslint-disable-next-line @next/next/no-img-element -- the seller's own photo, already made small
                <li key={n} className={n === 1 ? "sm:col-span-2" : undefined}><img src={paths.salePhoto(l.id, n)} alt={`${l.title}, photo ${n} from the seller`} loading={n > 1 ? "lazy" : undefined} className="w-full rounded-2xl border border-line" /></li>
              ))}
            </ul>
          ) : <figure className="mt-6">
            {/* eslint-disable-next-line @next/next/no-img-element -- already the right size */}
            <img src={art.src} alt={`${art.alt}, not the one for sale`} width={960} height={640} className="aspect-[3/2] w-full rounded-2xl border border-line object-cover" />
            <figcaption className="mt-2 text-xs text-muted">{art.match === "midway" ? "A general photo, not the one for sale. We have none like it yet." : art.match === "alike" ? "Something similar, not the one for sale." : "The same kind of thing, not the one for sale."} <PhotoCredit photo={art} /> {l.source === OWN ? "The seller sent no photos, so ask for some." : <>The seller&rsquo;s own photos are {ended ? "gone with the ad" : `on ${sourceName(l)}`}.</>}</figcaption>
            {l.source !== OWN && !ended && <a href={paths.saleGo(l.id)} rel="nofollow noopener" target="_blank" className="btn-primary mt-4" data-testid="sale-see-photos">{SEE_PHOTOS} <ExternalLinkIcon className="h-4 w-4" aria-hidden="true" /></a>}
          </figure>}
          {own && (
            <section className="mt-8" aria-labelledby="seller-says" data-testid="seller-says">
              <h2 id="seller-says" className="text-2xl">What the seller says</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-ink-soft">{own.details}</p>
              {own.videoUrl && <p className="mt-3"><a className="font-semibold underline" href={own.videoUrl} rel="nofollow ugc noopener" target="_blank">Watch the seller&rsquo;s video</a></p>}
            </section>
          )}
          {maybePlaceholder(l.priceCents) && <p className="mt-3 text-sm text-muted">The ad says {dollars(l.priceCents!)}. Sellers often type a number like that when they want you to ask.</p>}
        </div>
        <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-10">
          <div className="card p-6 lg:sticky lg:top-36">
            <p className="text-sm text-muted">Asking price</p>
            <p className="mt-1 text-3xl font-extrabold">{priceText(l)}</p>
            {chips.length > 0 && <ul className="mt-4 space-y-3" data-testid="sale-badges">{chips.map((b) => <li key={b.id}><Chip b={b} /><span className="mt-1 block text-xs leading-relaxed text-ink-soft">{b.why}</span></li>)}</ul>}
            {ended ? (
              <Link href="#wanted" className="btn-primary mt-5 w-full">Find me one like it</Link>
            ) : l.source === OWN ? (
              <>
                <Link href="#wanted" className="btn-primary mt-5 w-full" data-testid="sale-ask">Ask the seller</Link>
                <p className="mt-3 text-xs text-muted">Tell the seller what you can spend and when. They call or email you.</p>
              </>
            ) : (
              <>
                <a href={paths.saleGo(l.id)} rel="nofollow noopener" target="_blank" className="btn-primary mt-5 w-full" data-testid="sale-go">See the ad and the seller <ExternalLinkIcon className="h-4 w-4" aria-hidden="true" /></a>
                <p className="mt-3 text-xs text-muted">Opens {sourceName(l)}. The seller&rsquo;s photos, description and contact are there{source?.signIn ? ", and you need to sign in to see the contact" : ""}.</p>
                <Link href="#wanted" className="btn-ghost mt-4 w-full">Tell us what you need</Link>
              </>
            )}
            <p className="mt-4 text-xs text-muted">We don&rsquo;t sell this and haven&rsquo;t seen it. The deal is between you and the seller.</p>
          </div>
        </aside>
        <div className="min-w-0 lg:col-start-1">
          <Explained kind={kind} sure={sure} />
          <section className="mt-10" aria-labelledby="checks">
            <h2 id="checks" className="text-2xl">Before you buy</h2>
            <ol className="mt-4 list-decimal space-y-2.5 pl-5 leading-relaxed text-ink-soft">{checks.map((c) => <li key={c}>{c}</li>)}</ol>
          </section>
        </div>
      </div>
      {similar.length > 0 && (
        <section className="mt-14" aria-labelledby="similar">
          <h2 id="similar" className="text-2xl">Similar ads</h2>
          <Cards show={similar} ads={ads} pictures={false} />
        </section>
      )}
      <Buyers listing={l} sourcePath={path} />
    </div>
  );
}
