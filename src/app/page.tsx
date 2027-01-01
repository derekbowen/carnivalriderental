import { ArrowRightIcon, CheckIcon, FerrisWheelIcon, MapPinIcon } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { Booths, Heading, NamedRides, Nearby, PricesAndGuides } from "@/components/home/HomeSections";
import { TypeCards } from "@/components/party/PartyPages";
import { PhotoCredit } from "@/components/PhotoCredit";
import { JsonLd } from "@/components/pseo";
import { CTA_LABEL, FREE_FAQ } from "@/lib/access/free-copy";
import { ipLocation, US_CENTER } from "@/lib/catalog/operator-search";
import { BRAND, SITE_DESCRIPTION } from "@/lib/config";
import { NAMED_RIDES, nearbyMix, SEARCH_CHOICES } from "@/lib/home";
import { coreHubGate, operatorCount, RIDES } from "@/lib/inventory";
import { PARTY_TYPES } from "@/lib/party";
import { photoNamed } from "@/lib/photos";
import { ANY_RIDE_COST, COST_RANGES, costText } from "@/lib/pricing/published-prices";
import { FOOTER_CITIES, FOOTER_EVENTS } from "@/lib/seo/footer-links";
import { canonicalUrl, paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";
import { US_STATES, type Faq } from "@/lib/taxonomy";

// Live inventory near the visitor (approximate IP location), so the page renders per request.
export const dynamic = "force-dynamic";

// Search Console 2026-10-24: most impressions are Ferris wheel searches; name both in the title (≤ 60 characters).
const TITLE = `Carnival Ride & Ferris Wheel Rentals | ${BRAND.name}`;

export function generateMetadata() {
  const gate = coreHubGate("/");
  return { title: TITLE, description: SITE_DESCRIPTION, alternates: { canonical: canonicalUrl("/") }, openGraph: { title: TITLE, description: SITE_DESCRIPTION, url: canonicalUrl("/"), images: [{ url: "/brand/carnival-ride-rental-logo.png", alt: BRAND.name }] }, robots: gate.indexable ? { index: true, follow: true } : { index: false, follow: true } };
}

const wheels = COST_RANGES.find((r) => r.id === "ferris-wheel")!;
const FAQ: Faq[] = [
  { q: "Does Carnival Ride Rental rent the rides?", a: "No. Every ride here is listed by an independent carnival ride operator. We show their inventory, help you find the rides that fit your event and area, and, once you're ready to rent, give you the operators' contact details, free. The rental is arranged and paid directly with the operator." },
  { q: "Is a ride available on my date?", a: "Only the operator knows. A listing means an operator lists the ride and serves the area; it is not a confirmation that the ride is free on your date. Confirm availability with each operator you contact." },
  { q: "How much does it cost to rent a carnival ride?", a: `The prices ${ANY_RIDE_COST.companies} U.S. rental companies publish run from ${costText(ANY_RIDE_COST)} for one ride, and a Ferris wheel from ${costText(wheels)}. Most operators price per event: travel distance, hours, crew, power, permits and insurance all change the figure, so they quote after hearing your date, location and site details. We don't set or collect rental prices.` },
  { ...FREE_FAQ },
  { q: "Why do you ask for my event and email?", a: "The ride, place and date decide which operators we show you, and we email you a copy of the list. We save your search and may pass it on to ride companies that can help with your event. The privacy page has the details." },
];

const STEPS = [
  { title: "Pick your rides", body: "Look through real rides with photos, and see which companies are close to you." },
  { title: "Tell us about your event", body: "The ride, the place, the date and your budget. We show what that kind of ride costs before you go on." },
  { title: "Call the operators", body: "If you’re ready to rent, you get the phone, email and website of the companies near you. You agree the date, price and contract with them." },
];
const FREE_POINTS = ["No fee and no commission", "You deal with the ride company directly", "A copy of your list by email"];

const HERO = photoNamed("ferris-wheel-2013633010")!;
const HERO_MORE = ["carousel-2010640549", "family-coaster-2016630301", "swings-2013633014"].map((n) => photoNamed(n)!);

/** Chips that link to pages: events and cities. */
const Chips = ({ links }: { links: { href: string; label: string }[] }) => (
  <ul className="mt-4 flex flex-wrap gap-2">
    {links.map((l) => <li key={l.href}><Link href={l.href} className="inline-flex min-h-11 items-center rounded-lg border border-line-strong bg-surface px-3.5 text-[15px] font-medium hover:border-ink">{l.label}</Link></li>)}
  </ul>
);

/**
 * The front door (founder, 2027-01-01): carnival rides first, every other part of the site one tap away, prices out in
 * the open, and nothing said twice. Keep it short on phones: e2e/home.spec.ts holds it to a length.
 */
export default async function HomePage() {
  const approx = ipLocation(await headers());
  const nearby = nearbyMix(approx ?? US_CENTER, 8);
  const total = RIDES.filter((r) => r.rideClass !== null).length;
  const fmt = (n: number) => n.toLocaleString("en-US");
  return (
    <>
      <JsonLd
        nodes={pageGraph({
          path: paths.home(),
          name: "Carnival Ride Rentals Nationwide",
          description: SITE_DESCRIPTION,
          type: "WebPage",
          service: { name: "Carnival ride discovery and operator access" },
          faq: FAQ,
        })}
      />

      <section className="relative isolate overflow-hidden bg-ink text-white">
        {/* On phones the big photo sits behind the headline instead of below the search. */}
        <div className="absolute inset-x-0 top-0 -z-10 h-[360px] lg:hidden" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- already the right size */}
          <img src={HERO.src} alt="" width={960} height={640} fetchPriority="high" className="h-full w-full object-cover object-[50%_30%]" />
          <div className="absolute inset-0 bg-gradient-to-b from-ink/35 via-ink/55 to-ink" />
        </div>
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-8 pt-8 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-10 lg:pb-16 lg:pt-14">
          <div className="lg:col-span-6">
            <p className="font-display text-lg font-semibold text-accent sm:text-xl">Adding a touch of magic to every event.</p>
            <h1 className="mt-2 text-[42px] leading-[1.02] text-white sm:text-[58px] lg:text-[66px]">Carnival Ride Rentals Nationwide</h1>
            <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-white/90">
              Look through {fmt(total)} carnival rides from {fmt(operatorCount(RIDES))} independent operators, then get the phone numbers and emails of the ones near you. Free.
            </p>
            <form action={paths.search()} method="get" data-chat-clear="" className="mt-6 rounded-2xl bg-surface p-5 text-ink shadow-[0_24px_48px_-24px_rgba(0,0,0,0.5)]" aria-label="Find carnival rides near your event">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="label">What are you looking for?</span>
                  <span className="relative block">
                    <FerrisWheelIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pop" aria-hidden="true" />
                    <select name="type" className="input pl-9" defaultValue="">
                      <option value="">All carnival rides</option>
                      {SEARCH_CHOICES.map((g) => <optgroup key={g.group} label={g.group}>{g.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>)}
                    </select>
                  </span>
                </label>
                <label className="block">
                  <span className="label">Where is your event?</span>
                  <span className="relative block">
                    <MapPinIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pop" aria-hidden="true" />
                    <select name="state" className="input pl-9" defaultValue="">
                      <option value="">Near me</option>
                      {US_STATES.map((st) => <option key={st.slug} value={st.slug}>{st.name}</option>)}
                    </select>
                  </span>
                </label>
              </div>
              <button className="btn-primary mt-4 w-full">Find carnival rides <ArrowRightIcon className="h-4 w-4" aria-hidden="true" /></button>
            </form>
          </div>
          <div className="hidden lg:col-span-6 lg:block">
            {/* eslint-disable-next-line @next/next/no-img-element -- already the right size */}
            <img src={HERO.src} alt={HERO.alt} width={960} height={640} className="aspect-[4/3] w-full rounded-2xl object-cover" />
            <div className="mt-4 grid grid-cols-3 gap-4">
              {HERO_MORE.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element -- already the right size
                <img key={p.src} src={p.src} alt={p.alt} width={960} height={640} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
              ))}
            </div>
            <p className="mt-3 text-xs text-white/60"><PhotoCredit photo={HERO} /></p>
          </div>
        </div>
      </section>

      <Booths />
      <NamedRides rides={NAMED_RIDES} />
      <Nearby cards={nearby} place={approx ? approx.label : "you"} />
      <PricesAndGuides />

      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-10 lg:pb-16" aria-labelledby="party-heading">
        <Heading id="party-heading" title="Party rentals" more={{ href: paths.rentals(), label: "All party rentals" }}>Bounce houses, water slides, games, tents and more from rental companies across the country.</Heading>
        <TypeCards types={PARTY_TYPES.slice(0, 6).map((type) => ({ type, items: type.items }))} />
      </section>

      <section id="how-it-works" className="scroll-mt-16 bg-accent text-ink" aria-labelledby="how-heading">
        <div className="awning h-3" aria-hidden="true" />
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
          <h2 id="how-heading" className="text-[28px] leading-tight sm:text-4xl">How it works</h2>
          <ol className="mt-6 grid gap-6 md:grid-cols-3 md:gap-8">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4 md:block">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg font-bold text-white" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3 className="text-xl md:mt-3">{s.title}</h3>
                  <p className="mt-1 text-[16px] leading-relaxed text-ink-soft">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <ul className="mt-8 flex flex-col gap-x-6 gap-y-2 font-semibold sm:flex-row sm:flex-wrap" data-testid="home-free">
            {FREE_POINTS.map((x) => <li key={x} className="flex items-center gap-2"><CheckIcon className="h-5 w-5 shrink-0" aria-hidden="true" />{x}</li>)}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href={paths.connect()} className="btn-dark">{CTA_LABEL}</Link>
            <Link href={paths.accessPolicy()} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">More about the free directory</Link>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-10 lg:py-16">
        <section aria-labelledby="events-heading">
          <h2 id="events-heading" className="text-[28px] leading-tight sm:text-4xl">Rides for your event</h2>
          <Chips links={FOOTER_EVENTS} />
        </section>
        <section aria-labelledby="places-heading">
          <h2 id="places-heading" className="text-[28px] leading-tight sm:text-4xl">Rides near your city</h2>
          <Chips links={[...FOOTER_CITIES, { href: paths.directory(), label: "Every state and city" }]} />
        </section>
      </div>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-[28px] leading-tight sm:text-4xl">Questions people ask</h2>
        <div className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface" data-testid="home-faq">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">{f.q}<span className="text-2xl leading-none text-pop transition-transform group-open:rotate-45" aria-hidden="true">+</span></summary>
              <p className="max-w-3xl pb-5 text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
