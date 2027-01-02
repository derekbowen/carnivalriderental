import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import type { OperatorCard } from "@/lib/catalog/operator-search";
import type { NamedRide } from "@/lib/home";
import { footprintText, heightFigure, heightRange, spaceFigure } from "@/lib/inventory/ride-figures";
import { photoNamed } from "@/lib/photos";
import { COST_RANGES, costShort } from "@/lib/pricing/published-prices";
import { paths } from "@/lib/seo/routes";

/** The parts of the home page (founder, 2027-01-01, "Redo the home page"). Short on purpose: on a phone every section is a few thumb-lengths at most. */
const fmt = (n: number) => n.toLocaleString("en-US");

/** A section's title with its "see all" link, which drops below the words on a phone. */
export function Heading({ id, title, children, more }: { id: string; title: string; children?: React.ReactNode; more?: { href: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div>
        <h2 id={id} className="text-[28px] leading-tight sm:text-4xl">{title}</h2>
        {children && <p className="mt-2 max-w-xl text-muted">{children}</p>}
      </div>
      {more && <Link href={more.href} className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4 hover:decoration-ink">{more.label}</Link>}
    </div>
  );
}

/**
 * The sides of the site as booths on a midway, each with its own awning. Founder's yes, 2027-01-01: the home page
 * is the one place that points to all of them (jobs and fairs since 2027-01-02). They stay separate behind their doors: no ads, counts or listings of one
 * side are shown next to another's.
 */
const BOOTHS = [
  {
    name: "Rent rides", href: paths.rides(), stripe: "#e5352b", photo: "midway-2015634080", crop: "50% 85%",
    text: "For a school carnival, church festival, company picnic or county fair.",
    links: [{ label: "Carnival rides", href: paths.rides() }, { label: "Party rentals", href: paths.rentals() }, { label: "By event", href: paths.occasions() }, { label: "By city", href: paths.directory() }],
  },
  {
    name: "Rides for sale", href: paths.sale(), stripe: "#f5b700", photo: "tilt-a-whirl-wm-0792f81bfa", crop: "50% 50%",
    text: "Used and new carnival equipment. We check the ads every day.",
    links: [{ label: "Rides", href: paths.saleSection("carnival-rides") }, { label: "Games", href: paths.saleSection("games") }, { label: "Food stands", href: paths.saleSection("food-stands") }, { label: "Place an ad", href: paths.salePlaceAd() }],
  },
  {
    name: "Carnivals are hiring", href: paths.jobs(), stripe: "#0f766e", photo: "food-stand-2016630295", crop: "50% 50%",
    text: "Jobs on rides, games, food stands and crew. Most travel with the show.",
    links: [{ label: "Open jobs", href: paths.jobs() }, { label: "Post a job", href: paths.postJob() }],
  },
  {
    name: "Fairs near you", href: paths.fairs(), stripe: "#7c3aed", photo: "midway-2013633013", crop: "50% 50%",
    text: "State fairs, county fairs and carnivals across the country, with their dates.",
    links: [{ label: "Coming up", href: `${paths.fairs()}#coming-up` }, { label: "By state", href: `${paths.fairs()}#states` }],
  },
  {
    name: "Industry", href: paths.industry(), stripe: "#0b1b3f", photo: "wooden-coaster-2017881027", crop: "50% 50%",
    text: "The businesses around the rides: who insures them, builds them and runs them.",
    links: [{ label: "Insurance", href: paths.industryList("ride-insurance") }, { label: "Amusement parks", href: paths.industryList("amusement-parks") }, { label: "Ride makers", href: paths.industryList("ride-manufacturers") }, { label: "Game suppliers", href: paths.industryList("game-suppliers") }],
  },
];

export function Booths() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-10 lg:pt-14" aria-labelledby="booths-heading">
      <h2 id="booths-heading" className="text-[28px] leading-tight sm:text-4xl">What are you here for?</h2>
      <ul className="mt-5 grid gap-4 md:grid-cols-6 md:gap-5" data-testid="booths">
        {BOOTHS.map((b, i) => (
          <li key={b.name} className={`${i < 3 ? "md:col-span-2" : "md:col-span-3"} flex flex-col overflow-hidden rounded-t-md rounded-b-2xl border border-line bg-surface`}>
            <div className="relative h-24 sm:h-40">
              {/* eslint-disable-next-line @next/next/no-img-element -- already the right size */}
              <img src={photoNamed(b.photo)!.src} alt="" width={960} height={640} loading="lazy" decoding="async" className="h-full w-full object-cover" style={{ objectPosition: b.crop }} />
              <div className="booth-awning absolute inset-x-0 top-0" style={{ "--stripe": b.stripe } as React.CSSProperties} aria-hidden="true" />
            </div>
            <div className="flex flex-1 flex-col p-4 sm:p-5">
              <h3 className="text-2xl"><Link href={b.href} className="hover:underline">{b.name}</Link></h3>
              <p className="mt-1 text-[15px] text-muted">{b.text}</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {b.links.map((l) => <li key={l.label}><Link href={l.href} className="inline-flex min-h-11 items-center rounded-lg bg-canvas px-3.5 text-[15px] font-semibold hover:bg-accent-wash">{l.label}</Link></li>)}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function NamedRides({ rides }: { rides: NamedRide[] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10 lg:py-16" aria-labelledby="rides-heading">
      <Heading id="rides-heading" title="Pick a carnival ride" more={{ href: paths.rides(), label: "All ride types" }} />
      <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5 md:grid-cols-4" data-testid="named-rides">
        {rides.map((r, i) => (
          <li key={r.label} className={i === 0 ? "col-span-2 md:row-span-2" : undefined}>
            <Link href={r.href} className="group flex h-full flex-col">
              {/* eslint-disable-next-line @next/next/no-img-element -- already the right size */}
              <img src={r.photo.src} alt="" width={960} height={640} loading="lazy" decoding="async" className={`w-full rounded-lg object-cover ${i === 0 ? "aspect-[3/2] md:aspect-auto md:min-h-0 md:flex-1 md:basis-0" : "aspect-[3/2]"}`} />
              <span className={`mt-2 font-display font-bold leading-tight tracking-tight group-hover:underline ${i === 0 ? "text-2xl sm:text-3xl" : "text-[17px] sm:text-xl"}`}>{r.label}</span>
              <span className="text-sm text-muted">{fmt(r.count)} listed</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm text-muted">Photos show the kind of ride, not a particular one.</p>
    </section>
  );
}

export function Nearby({ cards, place }: { cards: OperatorCard[]; place: string }) {
  if (cards.length === 0) return null;
  return (
    <section className="border-y border-line bg-surface" aria-labelledby="near-heading">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
        <Heading id="near-heading" title={`Carnival rides near ${place}`} more={{ href: paths.search(), label: "See all of them, nearest first" }}>Real rides from the companies closest to you. Miles are to the company&rsquo;s home base.</Heading>
        <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5 lg:grid-cols-4" data-testid="nearby-rides">
          {cards.map((c) => (
            <li key={c.id}>
              <Link href={paths.rideListing(c.id)} className="group block">
                {/* eslint-disable-next-line @next/next/no-img-element -- already the right size */}
                <img src={c.photo!.src} alt="" width={400} height={267} loading="lazy" decoding="async" className="aspect-[3/2] w-full rounded-lg object-cover" />
                <span className="mt-2 block font-display text-[17px] font-bold leading-tight tracking-tight group-hover:underline sm:text-xl">{c.title}</span>
                <span className="text-sm text-muted">{[c.miles !== null ? `About ${fmt(Math.max(1, c.miles))} mi away` : null, c.homeState].filter(Boolean).join(", ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** What rides cost as a menu board, and the guides that answer the next questions. */
export function PricesAndGuides() {
  const wheel = { space: spaceFigure("ferris-wheel"), height: heightFigure("ferris-wheel") };
  const guides = [
    { href: paths.guide("carnival-ride-space-requirements"), title: "Will it fit?", text: wheel.space ? `A typical Ferris wheel listed here needs about ${footprintText(wheel.space.middle)}. See every ride.` : "The space each kind of ride needs." },
    { href: paths.guide("carnival-ride-height-requirements"), title: "Who can ride?", text: wheel.height ? `For a Ferris wheel the minimum is usually ${heightRange(wheel.height)}. See every ride.` : "How tall riders must be, ride by ride." },
    { href: paths.guide("how-to-rent-carnival-rides"), title: "What do I ask before I call?", text: "Power, trucks, crew, insurance, permits and weather, on one page." },
    { href: paths.guide("ride-owner-vs-rental-broker"), title: "Am I talking to the owner?", text: "How to tell a ride owner from a broker, and why it matters." },
  ];
  return (
    <section className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:py-16" aria-labelledby="cost-heading">
      <div className="rounded-2xl bg-ink p-5 text-white sm:p-8 lg:col-span-7">
        <h2 id="cost-heading" className="text-[28px] leading-tight text-white sm:text-4xl">What a ride costs</h2>
        <dl className="mt-5" data-testid="price-board">
          {COST_RANGES.map((r) => (
            <div key={r.id} className="flex items-baseline gap-2 py-2">
              <dt className="text-[15px] leading-snug sm:text-[17px]">{r.label}</dt>
              <span className="min-w-4 flex-1 border-b-2 border-dotted border-white/25" aria-hidden="true" />
              <dd className="whitespace-nowrap font-display text-[17px] font-bold text-accent sm:text-xl">{costShort(r)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm leading-relaxed text-white/75">
          What to plan on for one ride, for four hours or a day. It&rsquo;s a guide, not a quote: distance, hours, crew, power and insurance move the price, and every company sets its own.
        </p>
        <p className="mt-3 text-sm"><Link href={paths.guide("ferris-wheel-rental-cost")} className="font-semibold text-accent underline underline-offset-4">What a Ferris wheel costs, in detail</Link></p>
      </div>
      <div className="lg:col-span-5">
        <h2 className="text-[28px] leading-tight sm:text-4xl">Before you call</h2>
        <ul className="mt-3 divide-y divide-line-strong" data-testid="home-guides">
          {guides.map((g) => (
            <li key={g.href}>
              <Link href={g.href} className="group flex items-center justify-between gap-4 py-4">
                <span><span className="block text-lg font-bold leading-snug group-hover:underline">{g.title}</span><span className="mt-0.5 block text-[15px] text-muted">{g.text}</span></span>
                <ArrowRightIcon className="h-5 w-5 shrink-0 text-pop" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
