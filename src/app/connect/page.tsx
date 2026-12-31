import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ConnectForm } from "@/components/access/ConnectForm";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { requirementNoun } from "@/lib/access/fallback";
import { CATEGORY_CONTEXT } from "@/lib/access/pricing";
import { accessAvailability } from "@/lib/access/runtime";
import { visitorPlace } from "@/lib/access/visitor-place";
import { BRAND } from "@/lib/config";
import { liveListingIdFor, RIDES, rideTypeFor } from "@/lib/inventory";
import { isRentalType, partyType } from "@/lib/party";
import { partyItem } from "@/lib/party/store";
import { rideTypeCopy } from "@/lib/inventory/ride-type-copy";
import { categoryPageById } from "@/lib/content/category-pages";
import { paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";
import { occasionById, stateByCode, stateBySlug } from "@/lib/taxonomy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Find carnival ride operators near your event | ${BRAND.name}`,
  robots: { index: false, follow: false },
};

type SP = Partial<Record<"listing" | "type" | "class" | "state" | "city" | "occasion" | "category" | "item" | "error" | "field", string>>;
/** The query as single strings: a repeated parameter arrives as an array. */
const single = (q: Record<string, string | string[] | undefined>): SP => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * The free search: the event, what a ride costs, and who is asking (QualifyForm). People who are ready get the contact
 * details of every matching operator (api/access/start); what everyone asks for here is what the directory collects.
 */
export default async function ConnectPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = single(await searchParams);
  // A pre-cutover (Test) listing id from an old link resolves to the same listing in Live (same ride, same tier).
  const listingId = sp.listing && /^[0-9a-f-]{36}$/.test(sp.listing) ? (RIDES.some((r) => r.id === sp.listing) ? sp.listing : liveListingIdFor(sp.listing) ?? sp.listing) : null;
  const listing = listingId ? RIDES.find((r) => r.id === listingId) ?? null : null;
  const category = sp.category ? CATEGORY_CONTEXT[sp.category] : undefined;
  const item = sp.item && partyType(sp.item.split("/")[0]) ? await partyItem(sp.item).catch(() => null) : null;
  const rideType = listing?.rideType ?? item?.type ?? (sp.type && isRentalType(sp.type) ? sp.type : category?.rideType ?? null);
  const rideClass = listing && !listing.rideType ? listing.rideClass : sp.class ?? category?.rideClass ?? null;
  const occasion = sp.occasion ? occasionById(sp.occasion) : undefined;
  const crumbs = [{ name: "Home", path: paths.home() }, { name: "Find ride operators", path: "/connect" }];
  const typeLabel = rideType ? rideTypeCopy(rideType, rideTypeFor(rideType)?.name ?? rideType).label : null;
  // Our own links carry slugs ("ohio", "columbus"); the form's error redirect carries what was typed ("OH", "St. Louis").
  const stateRow = sp.state ? stateBySlug(sp.state.toLowerCase()) ?? stateByCode(sp.state) : undefined;
  const fromStatePage = stateRow && sp.state === stateRow.slug ? stateRow.slug : null;
  const sourcePath = [listingId && paths.rideListing(listingId), item && paths.rental(item.id), sp.category && categoryPageById(sp.category) && paths.category(sp.category), sp.occasion && occasion && paths.occasion(occasion.id), fromStatePage && (sp.city && SLUG.test(sp.city) ? paths.city(fromStatePage, sp.city) : !sp.city && paths.state(fromStatePage))].find(Boolean) as string | undefined;
  // Where the event is: the page's own place first, else the visitor's approximate location.
  const pageState = stateRow?.abbr ?? null;
  const pageCity = sp.city ? (SLUG.test(sp.city) ? sp.city.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : sp.city.slice(0, 80)) : null;
  const here = pageCity ? { city: null, state: null } : visitorPlace(await headers());
  const prefillState = pageState ?? here.state;
  const prefillCity = pageCity ?? (!pageState || pageState === here.state ? here.city : null);
  const locationGuess = (!pageState && !!here.state) || (!pageCity && !!prefillCity);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: "/connect", name: "Find carnival ride operators", description: "Tell us about your event, see what a ride costs, and get the operators to call. Free.", type: "WebPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_360px]">
        <div>
          <p className="eyebrow">Free</p>
          <h1 className="mt-2 text-4xl">{`Find ${rideType ? requirementNoun(rideType, null) : "carnival ride"} operators near your event`}</h1>
          <p className="mt-3 max-w-2xl text-ink-soft">
            {rideType && !rideTypeFor(rideType) ? "Tell us about your event." : "Tell us about your event and see what a ride costs."} If you&rsquo;re ready to rent, you get the name, phone, email and website of the operators near you that list one.
          </p>
          {!accessAvailability().enabled ? (
            <div className="mt-8 card p-6" data-testid="access-unavailable">
              <h2 className="text-xl">The search is down for a moment</h2>
              <p className="mt-2 text-ink-soft">Browse the rides meanwhile, or email <a className="font-semibold underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a> with your ride, city and date and we&rsquo;ll look for you.</p>
              <Link href={paths.search()} className="btn-primary mt-4">Browse rides</Link>
            </div>
          ) : (
            <div className="mt-8">
              <ConnectForm rideLabel={listing?.title ?? item?.name ?? typeLabel} prefill={{ listingId: listing?.id ?? null, rideType, rideClass, state: prefillState, city: prefillCity, locationGuess, eventType: occasion ? occasionToEventType(occasion.id) : null, sourcePath }} today={new Date().toISOString().slice(0, 10)} error={sp.error ?? null} errorField={sp.field ?? null} />
            </div>
          )}
        </div>
        <aside className="space-y-4 text-sm">
          {item && (
            <div className="card p-5" data-testid="connect-context">
              <p className="text-xs font-semibold text-muted">You picked</p>
              <h2 className="text-lg">{item.name}</h2>
              <p className="text-ink-soft">Operator based in {stateByCode(item.state)?.name}</p>
              <p className="mt-2 text-xs text-muted">You get the company that lists it, if your event is within its reach, and others near your event.</p>
            </div>
          )}
          {listing && (
            <div className="card overflow-hidden" data-testid="connect-context">
              {listing.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={listing.photo} alt={listing.title} className="aspect-[4/3] w-full object-cover" />
              )}
              <div className="p-5">
                <p className="text-xs font-semibold text-muted">Starting from this ride</p>
                <h2 className="text-lg">{listing.title}</h2>
                {listing.homeState && <p className="text-ink-soft">Operator based in {listing.homeState.toUpperCase()}</p>}
                <p className="mt-2 text-xs text-muted">You get this ride&rsquo;s operator and others near your event with the same kind of ride.</p>
              </div>
            </div>
          )}
          <div className="card p-5" data-testid="connect-offer">
            <h2 className="text-lg">What you get when you&rsquo;re ready</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-ink-soft" data-testid="connect-terms">
              <li>Every matching operator we can reach: company name and the phone, email or website we have.</li>
              <li>It&rsquo;s free. You call them yourself, compare quotes and book with them. Nobody takes a cut.</li>
              <li>We don&rsquo;t know their calendars, so ask each one about your date.</li>
              <li>Nobody near you? We show similar rides, a wider area, or look by hand.</li>
            </ul>
            <p className="mt-3 text-xs text-muted">Before you call: <Link className="underline" href={paths.guide("how-to-rent-carnival-rides")}>what to ask a ride operator</Link> · <Link className="underline" href={paths.guide("ride-owner-vs-rental-broker")}>ride owner or broker?</Link></p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function occasionToEventType(id: string): string | null {
  if (/school|pta|field-day|end-of-school|after-prom|project-graduation|homecoming|summer-camp|youth|college/.test(id)) return "school-carnival";
  if (/church|vacation-bible|purim|eid|communion|confirmation/.test(id)) return "church-festival";
  if (/company|corporate|employee|office/.test(id)) return "company-event";
  if (/festival|fair|national-night|farmers|rodeo|fourth|memorial|labor|easter|halloween|neighborhood|block-part|hoa|apartment|shopping|sports-venue|military/.test(id)) return "city-festival";
  if (/birthday|graduation|reunion|retirement|backyard|bar-mitzvah|bat-mitzvah|quincean|sweet-16/.test(id)) return "private-party";
  if (/wedding|engagement|anniversary/.test(id)) return "wedding";
  if (/grand-opening|customer-appreciation|dealership|trade-show/.test(id)) return "grand-opening";
  return null;
}
