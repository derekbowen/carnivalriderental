import { siteUrl } from "../config";

/**
 * THE canonical URL structure. Every page family builds its path here and nowhere
 * else, so canonicals, internal links and sitemap entries cannot drift apart.
 *
 * Local pages hang directly off the domain (no /locations or /p prefix):
 *   /{state}                                state hub (cities, occasions, live supply)
 *   /{state}/{city}                         city service page
 *   /{state}/{city}/{ride}                  ride + city page
 *   /{state}/{occasion}                     occasion + state ("bar mitzvahs in Texas")
 * National hubs keep a short prefix (a bare /{slug} is reserved for states):
 *   /rides, /rides/{ride}                   ride rental offerings
 *   /categories/{category}                  ride category
 *   /events, /events/{occasion}             occasion index (noindex) + occasion hub
 *   /operators                              operator program (early access)
 *   /directory, /directory/{state}          site directory (every location, ride type, listing)
 *   /connect, /connect/{eventRequest}       the free search for operator contacts (noindex, no-store)
 *   /pass/{pass}                            a customer's access pass (private, no-store, noindex)
 *   /fairs, /fairs/{state}, /fairs/{state}/{fair}   fairs and carnivals across the country, with dates
 *   /jobs, /jobs/{state}, /jobs/{state}/{title}-{job}   carnival jobs: official job orders and ads placed with us
 *   /industry, /industry/{list}             industry directory: parks, ride insurance, ride makers, game suppliers
 *   /industry/amusement-parks/{state}       parks in a state
 *   /industry/insurance-companies/{company} an insurer's own page
 *   /industry/insurance-for/{what}          who insures bounce houses, carnival rides, food stands ...
 *   /industry/ride-insurance/{state}        who insures rides and inflatables in a state (/insurance/ca leads here)
 *   /rentals, /rentals/{type}               party rentals: every kind, one kind (src/lib/party)
 *   /rentals/{type}/{state}                 that kind from operators based in a state
 *   /rentals/{type}/{item}                  one item (addresses fixed by the founder's sheet)
 *   /guides/{guide}                        buyer education (how to rent carnival rides)
 *   /rides-for-sale, /{section}, /{section}/{title}-{ad}   the for-sale side: ads on other websites, a page each
 *   /terms, /privacy, /accessibility, /access-policy, /how-we-collect-data, /contact
 *
 * City slugs and occasion ids share the /{state}/… namespace; checkSlugNamespaces()
 * fails the build on a collision. Old /locations, /rides/{ride}/{state}/{city} and
 * /events/{occasion}/{state} URLs redirect permanently (next.config.ts).
 *
 * Rules: lowercase, hyphenated slugs, no trailing slash, no query strings in
 * canonicals (filtered /rides?category=… views canonicalise to /rides).
 */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function seg(s: string): string {
  if (!SLUG.test(s)) throw new Error(`Invalid slug for canonical route: "${s}"`);
  return s;
}

export const paths = {
  home: () => "/",
  concierge: () => "/concierge",
  rides: () => "/rides",
  ride: (ride: string) => `/rides/${seg(ride)}`,
  rideCity: (ride: string, state: string, city: string) => `/${seg(state)}/${seg(city)}/${seg(ride)}`,
  /** Development previews of managed catalog records (always noindex). */
  previewRide: (ride: string) => `/preview/rides/${seg(ride)}`,
  previewRideCity: (ride: string, state: string, city: string) => `/preview/rides/${seg(ride)}/${seg(state)}/${seg(city)}`,
  category: (category: string) => `/categories/${seg(category)}`,
  state: (state: string) => `/${seg(state)}`,
  city: (state: string, city: string) => `/${seg(state)}/${seg(city)}`,
  operators: () => "/operators",
  about: () => "/about",
  /** Operator ride search, nearest first (noindex; query strings only for paging/filters). */
  search: (q: { rideClass?: string; rideType?: string; page?: number; near?: string; state?: string } = {}) => {
    const p = new URLSearchParams();
    if (q.rideType) p.set("type", seg(q.rideType));
    else if (q.rideClass) p.set("class", seg(q.rideClass));
    if (q.near) p.set("near", q.near);
    else if (q.state) p.set("state", seg(q.state));
    if (q.page && q.page > 1) p.set("page", String(q.page));
    const s = p.toString();
    return s ? `/s?${s}` : "/s";
  },
  /** Our own ride detail page for one operator listing (no operator identity shown). */
  rideListing: (listingId: string) => {
    if (!/^[0-9a-f-]{36}$/.test(listingId)) throw new Error(`Invalid listing id: "${listingId}"`);
    return `/s/${listingId}`;
  },
  /** The free search. Context from the originating page is carried as query params (never canonical). */
  connect: (ctx: { listing?: string; rideType?: string; rideClass?: string; state?: string; city?: string; occasion?: string; category?: string; item?: string } = {}) => {
    const q = new URLSearchParams();
    if (ctx.listing) {
      if (!/^[0-9a-f-]{36}$/.test(ctx.listing)) throw new Error(`Invalid listing id: "${ctx.listing}"`);
      q.set("listing", ctx.listing);
    }
    if (ctx.rideType) q.set("type", seg(ctx.rideType));
    if (ctx.rideClass) q.set("class", seg(ctx.rideClass));
    if (ctx.state) q.set("state", seg(ctx.state));
    if (ctx.city) q.set("city", seg(ctx.city));
    if (ctx.occasion) q.set("occasion", seg(ctx.occasion));
    if (ctx.category) q.set("category", seg(ctx.category));
    if (ctx.item) q.set("item", ctx.item.split("/").map(seg).join("/"));
    const s = q.toString();
    return s ? `/connect?${s}` : "/connect";
  },
  /** "Connect with operators" for one listing. */
  connectListing: (listingId: string) => paths.connect({ listing: listingId }),
  connectMatches: (eventRequestId: string) => `/connect/${seg(eventRequestId)}`,
  pass: (passId: string) => `/pass/${seg(passId)}`,
  passRecover: () => "/pass/recover",
  /** The industry directory: parks, insurers, ride makers, game suppliers (src/lib/industry). */
  industry: () => "/industry",
  industryList: (list: string) => `/industry/${seg(list)}`,
  industryParks: (state: string) => `/industry/amusement-parks/${seg(state)}`,
  industryInsurance: (state: string) => `/industry/ride-insurance/${seg(state)}`,
  insurer: (slug: string) => `/industry/insurance-companies/${seg(slug)}`,
  insuranceFor: (cover: string) => `/industry/insurance-for/${seg(cover)}`,
  /** Fairs and carnivals across the country (src/lib/fairs). */
  fairs: () => "/fairs",
  fairsIn: (state: string) => `/fairs/${seg(state)}`,
  fair: (state: string, slug: string) => `/fairs/${seg(state)}/${seg(slug)}`,
  /** Carnival jobs (src/lib/jobs). */
  jobs: () => "/jobs",
  jobsIn: (state: string) => `/jobs/${seg(state)}`,
  job: (state: string, slug: string, id: string) => `/jobs/${seg(state)}/${seg(`${slug}-${id}`)}`,
  postJob: () => "/jobs/post",
  jobPosted: () => "/jobs/posted",
  jobSent: () => "/jobs/sent",
  /** Opens one job ad for the team or the employer who placed it (lib/jobs/own.ts). Private. */
  jobManage: (id: string, key: string) => `/jobs/manage?job=${seg(id)}&key=${encodeURIComponent(key)}`,
  /** Rides for sale: a separate part of the site with its own sections (src/lib/sale). */
  sale: () => "/rides-for-sale",
  saleSection: (section: string) => `/rides-for-sale/${seg(section)}`,
  saleAd: (section: string, slug: string, id: string) => `/rides-for-sale/${seg(section)}/${seg(`${slug}-${id}`)}`,
  saleThanks: () => "/rides-for-sale/thanks",
  salePlaceAd: () => "/rides-for-sale/place-an-ad",
  saleFinancing: () => "/rides-for-sale/financing",
  saleHelp: () => "/rides-for-sale/help",
  saleAdSent: () => "/rides-for-sale/ad-sent",
  /** Opens one placed ad for the team or its seller; the key says which (lib/sale/own.ts). Private. */
  saleManage: (id: string, key: string) => `/rides-for-sale/manage?ad=${seg(id)}&key=${encodeURIComponent(key)}`,
  salePhoto: (id: string, n: number) => `/ad-photos/${seg(id)}/${n}`,
  /** Opens an ad on the website it is on, and counts the click. */
  saleGo: (id: string) => `/api/sale/go?ad=${seg(id)}`,
  /** Party rentals: "bounce-houses", or "bounce-houses/texas" and "bounce-houses/3d-unicorn-bouncer-alabama". */
  rentals: () => "/rentals",
  rentalType: (type: string) => `/rentals/${seg(type)}`,
  rental: (id: string) => {
    const [type, slug, ...rest] = id.split("/");
    if (rest.length) throw new Error(`Invalid rental id: "${id}"`);
    return `/rentals/${seg(type)}/${seg(slug ?? "")}`;
  },
  guide: (guide: string) => `/guides/${seg(guide)}`,
  terms: () => "/terms",
  privacy: () => "/privacy",
  accessibility: () => "/accessibility",
  accessPolicy: () => "/access-policy",
  /** Where the information comes from, and the law on public facts. */
  howWeCollect: () => "/how-we-collect-data",
  /** After the sign-up box; `kind` picks the next step shown. Never indexed. */
  signedUp: (kind: string) => `/signed-up?for=${kind}`,
  contact: () => "/contact",
  /** Who took the library photos; never indexed. */
  photoCredits: () => "/photo-credits",
  directory: () => "/directory",
  directoryState: (state: string) => `/directory/${seg(state)}`,
  occasions: () => "/events",
  occasion: (occasion: string) => `/events/${seg(occasion)}`,
  occasionState: (occasion: string, state: string) => `/${seg(state)}/${seg(occasion)}`,
  /** Legacy alias (2026-10-06): the request flow became the operator search; /request redirects to /connect. */
  request: (ride?: string, state?: string, city?: string, occasion?: string, category?: string) =>
    paths.connect({ rideType: ride && ride !== "ferris-wheel-rental" ? undefined : ride ? "ferris-wheel" : undefined, state, city, occasion, category }),
};

export function canonicalUrl(path: string): string {
  if (path.includes("?")) throw new Error("Canonical URLs must not contain query strings");
  if (path !== "/" && path.endsWith("/")) throw new Error("Canonical URLs must not end with a slash");
  return `${siteUrl()}${path === "/" ? "" : path}` || siteUrl();
}
