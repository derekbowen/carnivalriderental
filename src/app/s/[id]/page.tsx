import type { Metadata } from "next";
import { MapPinIcon } from "lucide-react";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { rideExcerpt, rideOverview, ridePlanning } from "@/lib/catalog/ride-description";
import { RideGallery } from "@/components/search/RideGallery";
import { Breadcrumbs, JsonLd, LinkGrid } from "@/components/pseo";
import { RideResult } from "@/components/search/RideResult";
import { countNear, linkedNearbyCities, liveListingIdFor, moreInState, operatorCount, PSEO_INVENTORY, rideCitiesShowing, RIDES, rideHome, rideListingGate, similarRides, toCard } from "@/lib/inventory";
import { rideDetail, rideListingTitle } from "@/lib/inventory/listings";
import { explainRide } from "@/lib/explain";
import { rideTypeCopy } from "@/lib/inventory/ride-type-copy";
import { rideHub } from "@/lib/seo/ride-hub";
import { pageGraph } from "@/lib/seo/structured-data";
import { BRAND } from "@/lib/config";
import { stateByCode } from "@/lib/taxonomy";
import { PriceFacts } from "@/components/PriceBoard";
import { GUIDE_NOTE, rentGuide } from "@/lib/inventory/rent-guide";
import { REQUEST_A_QUOTE } from "@/lib/pricing/public-price";
import { costText } from "@/lib/pricing/published-prices";
import { canonicalUrl, paths } from "@/lib/seo/routes";

export const revalidate = 600;

type P = { id: string };

/** None built ahead; each ride page is stored after its first visit. Without this, every visit rebuilds the page. */
export function generateStaticParams(): P[] {
  return [];
}

/** A pre-cutover (Test) listing id moves permanently to the same listing in Live; unknown ids 404 as before. */
function redirectIfMoved(id: string) {
  const live = RIDES.some((r) => r.id === id) ? null : liveListingIdFor(id);
  if (live) permanentRedirect(paths.rideListing(live));
}

export async function generateMetadata({ params }: { params: Promise<P> }): Promise<Metadata> {
  const { id } = await params;
  redirectIfMoved(id);
  const ride = rideDetail(id);
  const snap = RIDES.find((x) => x.id === id);
  return {
    title: ride ? rideListingTitle(ride.title, (snap?.homeState && stateByCode(snap.homeState)?.name) || null) : BRAND.name,
    description: ride ? rideExcerpt(ride, 155) : undefined,
    ...(ride ? { alternates: { canonical: canonicalUrl(paths.rideListing(id)) } } : {}),
    robots: ride && rideListingGate(id).indexable ? { index: true, follow: true } : { index: false, follow: true },
  };
}

/**
 * Our ride detail page. Shows only approved public facts and screened description text;
 * operator identities, contact details, and identifying locations stay private.
 */
/**
 * Where the ride sits in the site: breadcrumbs (Home › State › nearest city › ride-type page) and
 * links back to the pSEO pages that list it, so every card link has a link in return.
 */
function placement(id: string) {
  const snap = RIDES.find((x) => x.id === id);
  if (!snap) return null;
  const home = rideHome(snap);
  if (!home) return null;
  const copy = snap.rideType ? rideTypeCopy(snap.rideType, snap.rideType) : null;
  const crumbs = [{ name: "Home", path: paths.home() }, { name: home.state.name, path: paths.state(home.state.slug) }];
  if (home.city) crumbs.push({ name: home.city.name, path: paths.city(home.city.stateSlug, home.city.slug) });
  if (home.rideCityPath && copy) crumbs.push({ name: `${copy.label} rentals`, path: home.rideCityPath });
  const links: { href: string; label: string }[] = [rideHub(snap)];
  if (copy && snap.rideType) for (const x of rideCitiesShowing(snap)) links.push({ href: paths.rideCity(snap.rideType, x.stateSlug, x.slug), label: `${copy.label} rentals near ${x.name}, ${x.state.toUpperCase()}` });
  if (home.city) {
    links.push({ href: paths.city(home.city.stateSlug, home.city.slug), label: `Carnival rides near ${home.city.name}` });
    for (const x of linkedNearbyCities(home.city).filter((x) => countNear(x) >= PSEO_INVENTORY.cityMinRides).slice(0, 3)) links.push({ href: paths.city(x.stateSlug, x.slug), label: `Carnival rides near ${x.name}, ${x.state.toUpperCase()}` });
  }
  links.push({ href: paths.directoryState(home.state.slug), label: `All ride listings from operators based in ${home.state.name}` });
  return { crumbs, links, state: home.state.name };
}

export default async function RideListingPage({ params }: { params: Promise<P> }) {
  const id = (await params).id;
  redirectIfMoved(id);
  const ride = rideDetail(id);
  if (!ride) notFound();
  const place = placement(id);
  const snap = RIDES.find((x) => x.id === id) ?? null;
  const typeLabel = snap?.rideType ? rideTypeCopy(snap.rideType, snap.rideType) : null;
  const explained = explainRide(snap ?? { title: ride.title, rideType: null, rideClass: null });
  const similar = snap ? similarRides(snap) : [];
  const guide = snap ? rentGuide(snap) : null;
  const shown = new Set(similar.slice(0, 4).map((r) => r.id));
  const more = snap ? moreInState(snap).filter((r) => !shown.has(r.id)) : [];
  const otherOperators = operatorCount(similar);
  const crumbs = [...(place?.crumbs ?? [{ name: "Home", path: paths.home() }, { name: "Find a ride", path: paths.search() }]), { name: ride.title, path: paths.rideListing(id) }];
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: paths.rideListing(id), name: ride.title, description: rideExcerpt(ride, 160), type: "WebPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
    <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_340px]">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {ride.rideClassLabel && <span className="rounded-full bg-accent-wash px-3 py-1 text-xs font-semibold text-accent-strong">{ride.rideClassLabel}</span>}
          <span className="rounded-full border border-line px-3 py-1 text-xs font-medium text-muted">Independent operator listing</span>
        </div>
        <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">{ride.title}</h1>
        {ride.homeState && (
          <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-soft"><MapPinIcon className="h-4 w-4" aria-hidden="true" /> Operator based in {ride.homeState}</p>
        )}
        {guide && <PriceFacts className="mt-5" testId="rent-guide" title={`What ${guide.many} rent for`} facts={[["Plan on", costText(guide.cost)], ["Out there", guide.listed.toLocaleString("en-US")], ["Companies that list them", guide.companies.toLocaleString("en-US")]]} note={GUIDE_NOTE} />}
        <div className="mt-6"><RideGallery key={ride.id} photos={ride.photos} title={ride.title} /></div>
        <section className="mt-7 rounded-2xl border border-line bg-surface p-6 sm:p-7" aria-labelledby="ride-description-heading">
          <p className="eyebrow">Ride overview</p>
          <h2 id="ride-description-heading" className="mt-2 text-2xl">About {ride.title}</h2>
          <p className="mt-4 whitespace-pre-line text-base leading-8 text-ink-soft" data-testid="ride-description">{rideOverview(ride)}</p>
          {!ride.description && <p className="mt-3 text-xs text-muted">This overview uses the listing&rsquo;s published specifications. Ask the operator about the ride experience and confirm the requirements for your event.</p>}
        </section>
        <section className="mt-7" aria-labelledby="ride-explained-heading" data-testid="ride-explained">
          <h2 id="ride-explained-heading" className="text-2xl">New to carnival rides? What {explained.kind.many} are</h2>
          <div className="mt-3 space-y-3 text-base leading-8 text-ink-soft"><p>{explained.kind.what}</p><p>{explained.kind.how}</p></div>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-line bg-surface p-5"><dt className="font-semibold">Who it&rsquo;s for</dt><dd className="mt-1 text-sm leading-7 text-ink-soft">{explained.kind.who}</dd></div>
            <div className="rounded-2xl border border-line bg-surface p-5"><dt className="font-semibold">What it needs on site</dt><dd className="mt-1 text-sm leading-7 text-ink-soft">{explained.kind.needs}</dd></div>
          </dl>
        </section>
        {ride.facts.length > 0 && (
          <section className="mt-7" aria-labelledby="ride-specifications-heading">
            <h2 id="ride-specifications-heading" className="text-2xl">Ride details</h2>
            <dl className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface" data-testid="ride-facts">
              {ride.facts.map((f) => (
                <div key={f.label} className="grid gap-1 px-5 py-4 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] sm:gap-4">
                  <dt className="text-muted">{f.label}</dt>
                  <dd className="font-medium text-ink sm:text-right">{f.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <p className="mt-4 text-xs text-muted">Specifications are sourced from published ride information. Verify rider requirements, dimensions, travel, availability and site needs directly with the operator.</p>
        <section className="mt-8" aria-labelledby="ride-planning-heading" data-testid="ride-planning">
          <p className="eyebrow">Plan your rental</p>
          <h2 id="ride-planning-heading" className="mt-2 text-2xl">Could {ride.title} work for your event?</h2>
          <div className="mt-4 space-y-4">
            {ridePlanning(ride).map((item) => (
              <div key={item.title} className="rounded-2xl border border-line bg-surface p-5">
                <h3 className="font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-7 text-ink-soft">{item.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
      <aside className="space-y-4 lg:pt-10">
        <div className="card p-5">
          <p className="eyebrow">Get in touch</p>
          <p className="mt-2 text-lg font-semibold">{ride.price ?? REQUEST_A_QUOTE}</p>
          {!ride.price && <p className="mt-1 text-xs text-muted">The operator prices your event once they know your date, location, hours and site.</p>}
          <Link href={paths.connectListing(ride.id)} className="btn-primary mt-4 w-full">Find operators for my event</Link>
          <p className="mt-2 text-xs text-muted" data-testid="free-line">Free. We ask about your event first, then give you their phone, email and website if you’re ready to rent.</p>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-6 text-ink-soft" data-testid="access-steps">
            <li>Tell us about your event, and see what a ride like this costs.</li>
            <li>If you&rsquo;re ready to rent, get the contact details of the operators near you with this kind of ride.</li>
            <li>Call them, ask about this ride and your date, and compare quotes. We take no commission.</li>
          </ol>
          <p className="mt-3 text-xs text-muted">Nothing here is a booking, and a listing doesn&rsquo;t mean the ride is free on your date.</p>
        </div>
        {otherOperators > 0 && typeLabel && (
          <div className="card p-5" data-testid="similar-operators">
            <p className="font-semibold">More than one option</p>
            <p className="mt-1 text-sm text-ink-soft">Similar {typeLabel.many} are listed by {otherOperators} other operator{otherOperators === 1 ? "" : "s"} serving this region, so you can compare if this one is booked or outside your budget.</p>
          </div>
        )}
        <div className="card p-5 text-sm">
          <p className="font-semibold">Before you call</p>
          <p className="mt-1 text-ink-soft">Have your date, site, attendance and power details ready. <Link href={paths.guide("how-to-rent-carnival-rides")} className="font-semibold text-accent-strong hover:underline">What to ask a carnival operator →</Link></p>
          <p className="mt-2 text-ink-soft">Not sure whether a company owns the ride it quotes? <Link href={paths.guide("ride-owner-vs-rental-broker")} className="font-semibold text-accent-strong hover:underline">Ride owner vs. rental broker →</Link></p>
        </div>
      </aside>
    </div>
      {similar.length > 0 && typeLabel && (
        <section className="mt-12" aria-labelledby="similar-heading">
          <h2 id="similar-heading" className="text-2xl">Similar {typeLabel.many} from other operators</h2>
          <p className="mt-1 text-sm text-muted">Nearest to this ride&rsquo;s home base first. Each card is a different operator&rsquo;s listing.</p>
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.slice(0, 4).map((r) => <li key={r.id}><RideResult card={toCard(r)} /></li>)}
          </ul>
        </section>
      )}
      {place && <LinkGrid title={`More rides from ${place.state}`} links={more.map((r) => ({ href: paths.rideListing(r.id), label: r.title }))} />}
      {place && <LinkGrid title="Find more near this ride" links={place.links} />}
    </div>
  );
}
