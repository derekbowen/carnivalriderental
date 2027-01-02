/**
 * Global footer links, computed once from real pages. Every link is a page that exists and has
 * supply; city links are near-duplicate group heads only (src/lib/inventory/index-eligible.json),
 * so the twelve cities are spread over the country. A link says what its page is about, in the words
 * people search for, once: no lists of keywords.
 */
import { CATEGORY_PAGES } from "../content/category-pages";
import { fairsIn, fairStates } from "../fairs";
import { LISTS } from "../industry";
import { milesBetween } from "../catalog/operator-search";
import { CITIES, PSEO_INVENTORY, RIDES } from "../inventory";
import eligible from "../inventory/index-eligible.json";
import { PARTY_TYPES, partyLabel } from "../party";
import { occasionById, US_STATES } from "../taxonomy";
import { paths } from "./routes";

export interface FooterLink { href: string; label: string }

const eligibleCities = new Set((eligible as { paths: string[] }).paths.filter((p) => p.split("/").length === 3));
const stateOf = (code: string) => US_STATES.find((s) => s.code === code)!;

/** The most populous cities whose page is the head of its near-duplicate group. */
export const FOOTER_CITIES: FooterLink[] = CITIES.filter((c) => eligibleCities.has(`/${stateOf(c.state).slug}/${c.slug}`))
  .sort((a, b) => b.pop - a.pop)
  .slice(0, 12)
  .map((c) => ({ href: paths.city(stateOf(c.state).slug, c.slug), label: `${c.name}, ${stateOf(c.state).abbr}` }));

export const FOOTER_RIDE_TYPES: FooterLink[] = [
  ...CATEGORY_PAGES.map((c) => ({ href: paths.category(c.id), label: `${c.name.replace(/s$/, "")} rentals` })),
  ...["trackless-train", "mechanical-bulls"].map((id) => ({ href: paths.rentalType(id), label: `${partyLabel(id).replace(/s$/, "")} rentals` })),
  { href: paths.rides(), label: "All ride types" },
];

export const FOOTER_PARTY: FooterLink[] = [
  ...["bounce-houses", "water-slides", "obstacle-courses", "midway-and-booth-games", "dunk-tanks", "tents-barriers-and-support", "food-carts-and-machines", "photo-booths-and-photo-experiences"].map((id) => ({ href: paths.rentalType(id), label: partyLabel(id) })),
  { href: paths.rentals(), label: "All party rentals" },
];
/** How much there is to look through today, counted. */
export const FOOTER_COUNTS = { rides: RIDES.length, party: PARTY_TYPES.reduce((n, t) => n + t.items, 0) };

export const FOOTER_GUIDES: FooterLink[] = [
  { href: paths.guide("how-to-rent-carnival-rides"), label: "How to rent carnival rides" },
  { href: paths.guide("ferris-wheel-rental-cost"), label: "Ferris wheel rental cost" },
  { href: paths.guide("ferris-wheel-wedding-rental"), label: "Ferris wheel for a wedding" },
  { href: paths.guide("carnival-ride-space-requirements"), label: "Ride space requirements" },
  { href: paths.guide("carnival-ride-height-requirements"), label: "Ride height requirements" },
  { href: paths.guide("ride-owner-vs-rental-broker"), label: "Ride owner vs. rental broker" },
];

/** The industry directory, by what each list is. */
const INDUSTRY_LABELS: Record<string, string> = { "ride-insurance": "Ride and inflatable insurance", "ride-manufacturers": "Ride manufacturers", "game-suppliers": "Carnival game suppliers" };
export const FOOTER_INDUSTRY: FooterLink[] = [
  { href: paths.industryList("amusement-parks"), label: "Amusement parks by state" },
  ...LISTS.map((l) => ({ href: paths.industryList(l.id), label: INDUSTRY_LABELS[l.id] ?? l.label })),
  { href: paths.industry(), label: "Industry directory" },
];

/** The job board. */
export const FOOTER_JOBS: FooterLink[] = [{ href: paths.jobs(), label: "Carnival jobs" }, { href: paths.postJob(), label: "Post a job, free" }];

/** Fairs: the states with the most of them. */
export const FOOTER_FAIRS: FooterLink[] = [
  ...fairStates().sort((a, b) => fairsIn(b.code).length - fairsIn(a.code).length).slice(0, 4).map((s) => ({ href: paths.fairsIn(s.slug), label: `Fairs in ${s.name}` })),
  { href: paths.fairs(), label: "Fairs in every state" },
];

const EVENT_IDS = ["school-carnivals", "company-picnics", "church-festivals", "community-festivals", "birthday-parties", "graduation-parties", "fall-festivals", "fourth-of-july-celebrations"];
export const FOOTER_EVENTS: FooterLink[] = [
  ...EVENT_IDS.map((id) => occasionById(id)).filter((o): o is NonNullable<typeof o> => !!o).map((o) => ({ href: paths.occasion(o.id), label: o.plural.charAt(0).toUpperCase() + o.plural.slice(1) })),
  { href: paths.occasions(), label: "All events" },
];

/** States with at least one city that has rides nearby. */
const hasSupply = (c: { lat: number; lng: number }) => RIDES.some((r) => milesBetween(c, r) <= PSEO_INVENTORY.radiusMiles);
export const FOOTER_STATES: FooterLink[] = US_STATES.filter((s) => CITIES.some((c) => c.state === s.code && hasSupply(c)))
  .map((s) => ({ href: paths.state(s.slug), label: s.name }));
