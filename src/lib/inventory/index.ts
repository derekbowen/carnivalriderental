/**
 * Inventory-backed pSEO data layer: the public ride snapshot (rides.json, from
 * `npm run inventory:export`) and US cities (cities.json, from `npm run geo:cities`).
 *
 * Every page is built from real operator rides near a real place: counts, distances and ride types
 * are computed, never written. Operator identity is not in the snapshot at all.
 */
import { milesBetween, type OperatorCard } from "../catalog/operator-search";
import { publicIndexingEnabled } from "../config";
import type { GateResult } from "../seo/publication";
import { canonicalUrl, paths } from "../seo/routes";
import { stateBySlug, US_STATES } from "../taxonomy";
import rideTypesFile from "../taxonomy/ride-types.json";
import contract from "../../../contract/operator-listing-contract.json";
import citiesFile from "../geo/cities.json";
import eligibleFile from "./index-eligible.json";
import { approvedForIndexing, nearCopiesHeldBack, OPEN_INDEXING, thinPagesHeldBack } from "./pilot";
import operatorsFile from "./operators.json";
import ridesFile from "./rides.json";
import testToLiveFile from "./test-to-live.json";

export interface InventoryRide {
  id: string;
  title: string;
  /** Optional until the refreshed live inventory snapshot is exported. */
  description?: string | null;
  rideClass: string | null;
  rideType: string | null;
  rateKey: string;
  homeState: string | null;
  serviceStates: string[];
  lat: number;
  lng: number;
  photo: string | null;
  thumb: string | null;
  facts: { label: string; value: string }[];
  claimed: boolean;
}
export interface City {
  state: string;
  name: string;
  slug: string;
  lat: number;
  lng: number;
  pop: number;
}
export interface RideType {
  id: string;
  name: string;
  searchPhrases: string[];
  /** Category hub this type belongs to (contract manifest category id), when it has one. */
  categoryId?: string;
}

export const RIDES = (ridesFile as { rides: InventoryRide[] }).rides;

/**
 * Listing ids from the Test marketplace (the catalog before the 2026-10-14 Live cutover) → the same
 * listing recreated in Live. Public ids only, no identity. Old /s/{id} links and ?listing= parameters
 * resolve through this map; ids that aren't in it are simply unknown (never redirected elsewhere).
 */
const TEST_TO_LIVE = (testToLiveFile as { map: Record<string, string> }).map;
export function liveListingIdFor(id: string): string | null {
  return TEST_TO_LIVE[id] ?? null;
}
export const INVENTORY_GENERATED_AT = (ridesFile as { generatedAt: string }).generatedAt;
export const CITIES = (citiesFile as { cities: City[] }).cities;
export const RIDE_TYPES: RideType[] = (rideTypesFile as { rideTypes: RideType[] }).rideTypes;
const CLASS_LABEL = new Map(contract.rideClass.options.map((o) => [o.option, o.label]));
export const CLASS_LABELS: ReadonlyMap<string, string> = CLASS_LABEL;

/**
 * Template settings. A page family becomes indexable only when its copy is founder-approved,
 * public indexing is switched on for the environment, AND the page has enough real supply.
 */
/**
 * Anonymous operator keys (scripts/inventory-operators.ts): opaque per-owner hashes used only to
 * count distinct operators ("listed by 4 operators"). Never an identity.
 */
const OPERATOR_KEY: Record<string, string> = (operatorsFile as { byListing: Record<string, string> }).byListing;
export const operatorKey = (listingId: string): string => OPERATOR_KEY[listingId] ?? `listing:${listingId}`;
/** The listing's operator key, or null for a listing outside the snapshot (operator matching). */
export const operatorKeyFor = (listingId: string): string | null => OPERATOR_KEY[listingId] ?? null;
/** Distinct operators behind a set of rides. */
export function operatorCount(rides: { id: string }[]): number {
  return new Set(rides.map((r) => operatorKey(r.id))).size;
}
/** Rides from operators other than the one that owns `ride`, same ride type, nearest first. */
export function similarRides(ride: InventoryRide, radius: number = PSEO_INVENTORY.radiusMiles): NearRide[] {
  if (!ride.rideType) return [];
  const own = operatorKey(ride.id);
  return ridesNear(ride.lat, ride.lng, radius).filter((r) => r.rideType === ride.rideType && r.id !== ride.id && operatorKey(r.id) !== own);
}

/** Ride types that belong to a category hub, taxonomy order. */
export const rideTypesInCategory = (categoryId: string): RideType[] => RIDE_TYPES.filter((t) => t.categoryId === categoryId);

export interface TypeStats {
  type: RideType;
  /** Listings of this type in the snapshot. */
  count: number;
  /** Distinct operators behind them. */
  operators: number;
  /** A representative operator photo, when any listing of the type has one. */
  photo: string | null;
}
const typeStatsCache = new Map<string, TypeStats>();
/** Inventory counts for one ride type (whole snapshot, no location). */
export function typeStats(t: RideType): TypeStats {
  const hit = typeStatsCache.get(t.id);
  if (hit) return hit;
  const rides = RIDES.filter((r) => r.rideType === t.id);
  const out = { type: t, count: rides.length, operators: operatorCount(rides), photo: rides.find((r) => r.photo)?.photo ?? null };
  typeStatsCache.set(t.id, out);
  return out;
}

/** Type stats for the rides an area can draw on: based in the state or listing it as a service state. */
export function typeStatsForState(stateCode: string): TypeStats[] {
  const code = stateCode.toLowerCase();
  const rides = RIDES.filter((r) => r.rideType && (r.homeState?.toLowerCase() === code || r.serviceStates.some((s) => s.toLowerCase() === code)));
  const byType = new Map<string, InventoryRide[]>();
  for (const r of rides) byType.set(r.rideType!, [...(byType.get(r.rideType!) ?? []), r]);
  return RIDE_TYPES.filter((t) => byType.has(t.id))
    .map((t) => ({ type: t, count: byType.get(t.id)!.length, operators: operatorCount(byType.get(t.id)!), photo: byType.get(t.id)!.find((r) => r.photo)?.photo ?? null }))
    .sort((a, b) => b.count - a.count || a.type.id.localeCompare(b.type.id));
}

const stateCountCache = new Map<string, number>();
/** Inventory rides based in or serving a state: the supply a state page shows (memoised; the snapshot is fixed per build). */
export function stateInventoryCount(stateCode: string): number {
  let n = stateCountCache.get(stateCode);
  if (n === undefined) stateCountCache.set(stateCode, (n = typeStatsForState(stateCode).reduce((sum, t) => sum + t.count, 0)));
  return n;
}

/**
 * Inventory rides for a category hub (no location): the category's ride types, photographed
 * listings first, at most one per operator so several companies are represented. Deterministic.
 */
export function ridesForCategory(categoryId: string, limit = 12): InventoryRide[] {
  const types = new Set(rideTypesInCategory(categoryId).map((t) => t.id));
  const pool = RIDES.filter((r) => r.rideType && types.has(r.rideType)).sort((a, b) => Number(!!b.photo) - Number(!!a.photo) || a.id.localeCompare(b.id));
  const seen = new Set<string>();
  const out: InventoryRide[] = [];
  for (const r of pool) {
    const op = operatorKey(r.id);
    if (seen.has(op)) continue;
    seen.add(op);
    out.push(r);
    if (out.length >= limit) break;
  }
  return out;
}

export const SNAPSHOT_PAGE_SIZE = 24;
/** Ride search by canonical ride type, nearest to a point first, from the inventory snapshot (rides.json). */
export function snapshotSearch(q: { origin: { lat: number; lng: number }; rideType: string; page?: number }): { cards: OperatorCard[]; totalItems: number; totalPages: number; page: number } {
  const all = RIDES.filter((r) => r.rideType === q.rideType)
    .map((r) => ({ ...r, miles: Math.round(milesBetween(q.origin, r)) }))
    .sort((a, b) => a.miles - b.miles || a.id.localeCompare(b.id));
  const totalPages = Math.max(1, Math.ceil(all.length / SNAPSHOT_PAGE_SIZE));
  const page = Math.min(Math.max(1, q.page ?? 1), totalPages);
  return { cards: all.slice((page - 1) * SNAPSHOT_PAGE_SIZE, page * SNAPSHOT_PAGE_SIZE).map(toCard), totalItems: all.length, totalPages, page };
}

export const PSEO_INVENTORY = {
  /** Operators within this many straight-line miles count as "near". */
  radiusMiles: 200,
  cityMinRides: 10,
  rideCityMinRides: 5,
  /** Founder approval of the city and ride+city templates. Until true, nothing here is indexable. */
  copyApproved: false,
} as const;

const citiesByKey = new Map(CITIES.map((c) => [`${c.state}/${c.slug}`, c]));
const rideTypeById = new Map(RIDE_TYPES.map((r) => [r.id, r]));

export function cityBySlugs(stateSlug: string, citySlug: string): (City & { stateName: string; stateAbbr: string; stateSlug: string }) | null {
  const st = stateBySlug(stateSlug);
  const c = st ? citiesByKey.get(`${st.code}/${citySlug}`) : undefined;
  return st && c ? { ...c, stateName: st.name, stateAbbr: st.abbr, stateSlug: st.slug } : null;
}
export const rideTypeFor = (id: string) => rideTypeById.get(id) ?? null;

export interface NearRide extends InventoryRide {
  miles: number;
}

// Distances are asked for millions of times when a page works out its links, and a Cloudflare Worker starts
// from nothing often, with 128 MB in all (docs/CLOUDFLARE.md). So: points as unit vectors, where a
// multiplication rules out nearly everything, the exact distance only for what is left, and nothing cached
// (cached copies of nearby rides had grown past 50 MB after a few hundred pages).
type Vec = readonly [number, number, number];
const RAD = Math.PI / 180;
const vec = (p: { lat: number; lng: number }): Vec => [Math.cos(p.lat * RAD) * Math.cos(p.lng * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lng * RAD), Math.sin(p.lat * RAD)];
/** Larger = nearer. */
const closeness = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Anything within `miles` is at least this close. The spare mile leaves the edge to the exact distance. */
const minCloseness = (miles: number) => (miles + 1 >= 12000 ? -2 : Math.cos((miles + 1) / 3958.8));

interface Placed {
  ride: InventoryRide;
  at: Vec;
  /** Place in id order: the tie-break between rides at the same distance. */
  rank: number;
}
const placed: Placed[] = [...RIDES].sort((a, b) => a.id.localeCompare(b.id)).map((ride, rank) => ({ ride, at: vec(ride), rank }));
const placedByType = new Map<string, Placed[]>();
for (const p of placed) if (p.ride.rideType) placedByType.set(p.ride.rideType, [...(placedByType.get(p.ride.rideType) ?? []), p]);

/** All rides within the radius of a point, nearest first. */
export function ridesNear(lat: number, lng: number, radius: number = PSEO_INVENTORY.radiusMiles): NearRide[] {
  const from = vec({ lat, lng });
  const min = minCloseness(radius);
  const near: { p: Placed; miles: number }[] = [];
  for (const p of placed) {
    if (!(closeness(from, p.at) >= min)) continue;
    const miles = Math.round(milesBetween({ lat, lng }, p.ride));
    if (miles <= radius) near.push({ p, miles });
  }
  return near.sort((a, b) => a.miles - b.miles || a.p.rank - b.p.rank).map(({ p, miles }) => ({ ...p.ride, miles }));
}
/** How many rides (of one type, when given) are within the page radius of a point, without building the list. */
export function countNear(at: { lat: number; lng: number }, rideType?: string): number {
  const from = vec(at);
  const min = minCloseness(PSEO_INVENTORY.radiusMiles);
  let n = 0;
  for (const p of rideType ? placedByType.get(rideType) ?? [] : placed) if (closeness(from, p.at) >= min && Math.round(milesBetween(at, p.ride)) <= PSEO_INVENTORY.radiusMiles) n++;
  return n;
}

export function toCard(r: NearRide | InventoryRide): OperatorCard {
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? null,
    rideClass: r.rideClass,
    rideClassLabel: r.rideClass ? CLASS_LABEL.get(r.rideClass) ?? null : null,
    homeState: r.homeState?.toUpperCase() ?? null,
    photo: r.photo ? { src: r.photo, alt: r.title } : null,
    miles: "miles" in r ? r.miles : null,
    // The snapshot holds no operator-approved prices yet, so every card reads "Priced by the operator".
    price: null,
    claimed: r.claimed,
  };
}

export interface CityStats {
  total: number;
  nearestMiles: number | null;
  byType: { type: RideType; count: number; nearestMiles: number }[];
  byClass: { id: string; label: string; count: number }[];
  operatorStates: string[];
  /** Distinct operators behind `total` (anonymous keys). */
  operators: number;
}

export function cityStats(c: City): CityStats {
  const near = ridesNear(c.lat, c.lng);
  const types = new Map<string, { count: number; nearestMiles: number }>();
  const classes = new Map<string, number>();
  for (const r of near) {
    if (r.rideType) {
      const t = types.get(r.rideType);
      types.set(r.rideType, t ? { count: t.count + 1, nearestMiles: t.nearestMiles } : { count: 1, nearestMiles: r.miles });
    }
    if (r.rideClass) classes.set(r.rideClass, (classes.get(r.rideClass) ?? 0) + 1);
  }
  return {
    total: near.length,
    nearestMiles: near[0]?.miles ?? null,
    byType: [...types].map(([id, v]) => ({ type: rideTypeById.get(id)!, ...v })).filter((x) => x.type).sort((a, b) => b.count - a.count),
    byClass: [...classes].map(([id, count]) => ({ id, label: CLASS_LABEL.get(id) ?? id, count })).sort((a, b) => b.count - a.count),
    operatorStates: [...new Set(near.map((r) => r.homeState?.toUpperCase()).filter((s): s is string => !!s))].sort(),
    operators: operatorCount(near),
  };
}

/** Other cities, nearest first, for internal links. */
export function nearbyCities(c: City, n = 12): (City & { miles: number; stateSlug: string })[] {
  return CITIES.filter((x) => !(x.state === c.state && x.slug === c.slug))
    .map((x) => ({ ...x, miles: Math.round(milesBetween(c, x)), stateSlug: US_STATES.find((s) => s.code === x.state)!.slug }))
    .sort((a, b) => a.miles - b.miles)
    .slice(0, n);
}

// ------------------------------------------------------------------------------ link graph
// Internal links between pSEO pages are made SYMMETRIC: if page A links to nearby page B, B links
// back to A. Each page links to its k nearest peers, plus every peer that lists it among theirs.

const cityKey = (c: City) => `${c.state}/${c.slug}`;
const withSlug = (c: City) => ({ ...c, stateSlug: US_STATES.find((s) => s.code === c.state)!.slug });
const NEAR_K = 12;

function symmetricNeighbours(nodes: City[], k: number): Map<string, City[]> {
  const at = nodes.map(vec);
  const nearest = nodes.map((_, i) => {
    // The k closest so far, best first (an insertion, not a sort of every city for every city).
    const best: { j: number; c: number }[] = [];
    for (let j = 0; j < nodes.length; j++) {
      if (j === i) continue;
      const c = closeness(at[i], at[j]);
      if (best.length === k && c <= best[k - 1].c) continue;
      let pos = best.length;
      while (pos > 0 && best[pos - 1].c < c) pos--;
      best.splice(pos, 0, { j, c });
      if (best.length > k) best.pop();
    }
    return best.map((b) => b.j);
  });
  const linked = nearest.map((list) => new Set(list));
  nearest.forEach((list, i) => list.forEach((j) => linked[j].add(i)));
  const out = new Map<string, City[]>();
  linked.forEach((set, i) => out.set(cityKey(nodes[i]), [...set].sort((a, b) => closeness(at[i], at[b]) - closeness(at[i], at[a])).map((j) => nodes[j])));
  return out;
}

/** A page search engines may have, as against a near copy, which stays up for visitors only (pilot.ts). */
export const isKeptPage = (path: string): boolean => !nearCopiesHeldBack() || !duplicateGateReason(path);

/**
 * Pages we keep link only to pages we keep: a link to a near copy tells a search engine to spend its visit
 * on a page it may not list. Near copies link to their nearest cities of any kind; people reach them from the
 * state's and the city's own page.
 */
function graphFor(nodes: () => City[], path: (c: City) => string): { kept: Map<string, City[]>; all: () => Map<string, City[]> } {
  let all: Map<string, City[]> | null = null;
  return { kept: symmetricNeighbours(nodes().filter((c) => isKeptPage(path(c))), NEAR_K), all: () => (all ??= symmetricNeighbours(nodes(), NEAR_K)) };
}
type Graph = ReturnType<typeof graphFor>;
const linkedIn = (g: Graph, c: City) => (g.kept.get(cityKey(c)) ?? g.all().get(cityKey(c)) ?? []).map(withSlug);

let cityGraph: Graph | null = null;
/** Nearby city pages to link from a city page: its nearest 12 plus every city that links to it. */
export function linkedNearbyCities(c: City): (City & { stateSlug: string })[] {
  cityGraph ??= graphFor(() => CITIES, inventoryCityPath);
  return linkedIn(cityGraph, c);
}

const rideGraphs = new Map<string, Graph>();
/** Other cities with a page for the same ride type, linked symmetrically (nearest 12 + reverse). */
export function linkedRideCities(c: City, rideType: string): (City & { stateSlug: string })[] {
  let g = rideGraphs.get(rideType);
  if (!g) {
    g = graphFor(() => rideCities(rideType), (x) => inventoryRideCityPath(x, rideType));
    rideGraphs.set(rideType, g);
  }
  return linkedIn(g, c);
}
const rideCityCache = new Map<string, City[]>();
/** Every city with enough rides of one type near it for a page of its own. */
function rideCities(rideType: string): City[] {
  const hit = rideCityCache.get(rideType);
  if (hit) return hit;
  const out = CITIES.filter((x) => countNear(x, rideType) >= PSEO_INVENTORY.rideCityMinRides);
  rideCityCache.set(rideType, out);
  return out;
}
/** The ride type + city pages we keep that show this ride (its home is within their radius), nearest first. */
export function rideCitiesShowing(r: { lat: number; lng: number; rideType: string | null }, n = 5): (City & { stateSlug: string })[] {
  if (!r.rideType) return [];
  return rideCities(r.rideType)
    .filter((c) => isKeptPage(inventoryRideCityPath(c, r.rideType!)))
    .map((c) => ({ c, miles: milesBetween(c, r) }))
    .filter((x) => x.miles <= PSEO_INVENTORY.radiusMiles)
    .sort((a, b) => a.miles - b.miles)
    .slice(0, n)
    .map((x) => withSlug(x.c));
}

let stateRings: Map<string, InventoryRide[]> | null = null;
/**
 * The next rides in the home state's list, going round at the end. Every ride is therefore linked from as many
 * other ride pages as it links to, and none hangs on the state directory alone. Like rides stand together.
 */
export function moreInState(ride: InventoryRide, n = 8): InventoryRide[] {
  if (!stateRings) {
    stateRings = new Map();
    for (const r of RIDES) if (r.homeState) stateRings.set(r.homeState, [...(stateRings.get(r.homeState) ?? []), r]);
    const order = (r: InventoryRide) => `${r.rideClass ?? "~"}|${r.rideType ?? "~"}|${r.title}|${r.id}`;
    for (const list of stateRings.values()) list.sort((a, b) => order(a).localeCompare(order(b)));
  }
  const ring = (ride.homeState && stateRings.get(ride.homeState)) || [];
  const at = ring.findIndex((r) => r.id === ride.id);
  return at < 0 ? [] : Array.from({ length: Math.min(n, ring.length - 1) }, (_, i) => ring[(at + 1 + i) % ring.length]);
}

/** The category page a ride belongs to: by its type, else by its class. Null when no category page fits. */
const CLASS_CATEGORY: Record<string, string> = { kiddie: "kiddie-rides", major: "thrill-rides", family: "family-rides" };
export const rideCategoryId = (r: { rideType: string | null; rideClass?: string | null }): string | null =>
  (r.rideType && rideTypeById.get(r.rideType)?.categoryId) || (r.rideClass && CLASS_CATEGORY[r.rideClass]) || null;

/**
 * Where a ride listing sits in the page hierarchy, for its breadcrumbs and back links: the nearest
 * city in the operator's home state whose page for the ride's type is one we keep and shows the ride, else the
 * nearest city page we keep, else any with supply.
 */
export function rideHome(r: { lat: number; lng: number; homeState: string | null; rideType: string | null }) {
  const st = r.homeState ? US_STATES.find((s) => s.code === r.homeState!.toLowerCase()) : undefined;
  if (!st) return null;
  const inState = CITIES.filter((c) => c.state === st.code && countNear(c) >= PSEO_INVENTORY.cityMinRides)
    .map((c) => ({ c, d: milesBetween(c, r) }))
    .sort((a, b) => a.d - b.d);
  const kept = inState.filter((x) => isKeptPage(inventoryCityPath(x.c)));
  const ridePath = (c: City) => (r.rideType && isKeptPage(inventoryRideCityPath(c, r.rideType)) && countNear(c, r.rideType) >= PSEO_INVENTORY.rideCityMinRides ? inventoryRideCityPath(c, r.rideType) : null);
  const pick = kept.find((x) => x.d <= PSEO_INVENTORY.radiusMiles && ridePath(x.c)) ?? kept[0] ?? inState[0];
  if (!pick) return { state: st, city: null, rideCityPath: null };
  return { state: st, city: withSlug(pick.c), rideCityPath: ridePath(pick.c) };
}

const gate = (reasons: string[]): GateResult => ({ indexable: reasons.length === 0, reasons });

const stateSlugOf = (c: City) => US_STATES.find((s) => s.code === c.state)!.slug;
export const inventoryCityPath = (c: City) => `/${stateSlugOf(c)}/${c.slug}`;
export const inventoryRideCityPath = (c: City, rideType: string) => `/${stateSlugOf(c)}/${c.slug}/${rideType}`;

/**
 * Near-duplicate gate (founder decision 2026-10-05, option 1). Adjacent cities share most listings,
 * so only one page per near-duplicate group (its head) may be indexed; the rest stay live for
 * visitors but noindex. The list comes from `npm run pseo:duplicates` and is tied to the snapshot it
 * was computed from: if the snapshot changes and the list isn't regenerated, nothing is indexable.
 */
const ELIGIBLE = eligibleFile as { inventoryGeneratedAt: string; paths: string[] };
const eligiblePaths = new Set(ELIGIBLE.paths);
export function duplicateGateReason(path: string): string | null {
  if (ELIGIBLE.inventoryGeneratedAt !== INVENTORY_GENERATED_AT) return "near-duplicate map is stale (run npm run pseo:duplicates)";
  return eligiblePaths.has(path) ? null : "near-duplicate of a city page we keep";
}

/**
 * Indexable only when ALL hold: public indexing on for the environment; the page is approved for
 * indexing (open indexing, or the template copy approved, or the exact path in an approved wave:
 * pilot.ts); while thin pages are held back (pilot.ts), the page meets its supply threshold; and, while near copies are
 * held back, no page we keep shows nearly the same rides. A ride + city page under its threshold does not exist at all (404).
 */
export function inventoryCityGate(c: City): GateResult {
  const reasons: string[] = [];
  if (!publicIndexingEnabled()) reasons.push("public indexing disabled in this environment");
  if (!PSEO_INVENTORY.copyApproved && !approvedForIndexing(inventoryCityPath(c))) reasons.push("city template copy not founder-approved");
  const total = countNear(c);
  if (total < PSEO_INVENTORY.cityMinRides) {
    if (thinPagesHeldBack()) reasons.push(`only ${total} rides within ${PSEO_INVENTORY.radiusMiles} mi`);
  } else if (nearCopiesHeldBack()) {
    const dup = duplicateGateReason(inventoryCityPath(c));
    if (dup) reasons.push(dup);
  }
  return gate(reasons);
}

export function inventoryRideCityGate(c: City, rideType: string): GateResult {
  const reasons: string[] = [];
  if (!publicIndexingEnabled()) reasons.push("public indexing disabled in this environment");
  if (!PSEO_INVENTORY.copyApproved && !approvedForIndexing(inventoryRideCityPath(c, rideType))) reasons.push("ride + city template copy not founder-approved");
  const n = countNear(c, rideType);
  if (n < PSEO_INVENTORY.rideCityMinRides) reasons.push(`only ${n} matching rides within ${PSEO_INVENTORY.radiusMiles} mi`);
  else if (nearCopiesHeldBack()) {
    const dup = duplicateGateReason(inventoryRideCityPath(c, rideType));
    if (dup) reasons.push(dup);
  }
  return gate(reasons);
}

/**
 * Core national hubs of the indexing cohort (homepage, /rides). Both are built from the inventory
 * snapshot. Indexable only when indexing is on for the environment, the exact path is in the
 * approved cohort (pilot.ts corePaths), and a real inventory stands behind it (at least the city
 * threshold of rides). Never demo fixtures: those are gone from public pages and off in production.
 */
export function coreHubGate(path: string): GateResult {
  const reasons: string[] = [];
  if (!publicIndexingEnabled()) reasons.push("public indexing disabled in this environment");
  if (!approvedForIndexing(path)) reasons.push("not in the approved indexing cohort");
  if (RIDES.length < PSEO_INVENTORY.cityMinRides) reasons.push(`only ${RIDES.length} rides in the inventory snapshot`);
  return gate(reasons);
}
export const coreRoutes = (): { path: string; family: string; gate: GateResult }[] => ["/", "/rides"].map((path) => ({ path, family: "core", gate: coreHubGate(path) }));

const categoryCountCache = new Map<string, number>();
/** Inventory rides in a category (the supply a category hub shows; memoised, the snapshot is fixed per build). */
export function categoryInventoryCount(categoryId: string): number {
  let n = categoryCountCache.get(categoryId);
  if (n === undefined) {
    const types = new Set(rideTypesInCategory(categoryId).map((t) => t.id));
    categoryCountCache.set(categoryId, (n = RIDES.filter((r) => r.rideType && types.has(r.rideType)).length));
  }
  return n;
}

/** Site directory pages (/directory, /directory/{state}): same environment and approval gates. */
export function directoryGate(): GateResult {
  const reasons: string[] = [];
  if (!publicIndexingEnabled()) reasons.push("public indexing disabled in this environment");
  if (!PSEO_INVENTORY.copyApproved && !OPEN_INDEXING.enabled) reasons.push("directory not founder-approved");
  return gate(reasons);
}
export function directoryRoutes(): { path: string; family: string; gate: GateResult }[] {
  const g = directoryGate();
  return [{ path: "/directory", family: "directory", gate: g }, ...US_STATES.map((s) => ({ path: `/directory/${s.slug}`, family: "directory", gate: g }))];
}

/**
 * Ride listing pages (/s/{id}): one page per listing, with its own photo, facts and description.
 * Same environment and approval gates as the other families; a listing that left the catalog 404s.
 */
export function rideListingGate(id: string): GateResult {
  const reasons: string[] = [];
  if (!publicIndexingEnabled()) reasons.push("public indexing disabled in this environment");
  if (!approvedForIndexing(paths.rideListing(id))) reasons.push("ride listing pages not approved for indexing");
  return gate(reasons);
}
/** Every listing in the inventory snapshot, with its gate. For the sitemap. */
export const listingRoutes = (): { path: string; family: string; gate: GateResult }[] =>
  RIDES.map((r) => ({ path: paths.rideListing(r.id), family: "listing", gate: rideListingGate(r.id) }));

/** Every inventory page (while thin pages are held back, every one with supply), with its gate. For the sitemap and docs. */
export function inventoryRoutes(): { path: string; family: string; gate: GateResult }[] {
  const out: { path: string; family: string; gate: GateResult }[] = [];
  for (const c of CITIES) {
    const st = US_STATES.find((s) => s.code === c.state)!;
    const near = ridesNear(c.lat, c.lng);
    if (near.length === 0 && thinPagesHeldBack()) continue;
    out.push({ path: `/${st.slug}/${c.slug}`, family: "city", gate: inventoryCityGate(c) });
    const counts = new Map<string, number>();
    for (const r of near) if (r.rideType) counts.set(r.rideType, (counts.get(r.rideType) ?? 0) + 1);
    for (const [t, n] of counts) if (n >= PSEO_INVENTORY.rideCityMinRides) out.push({ path: `/${st.slug}/${c.slug}/${t}`, family: "ride-city", gate: inventoryRideCityGate(c, t) });
  }
  return out;
}

/**
 * Page metadata for inventory pages. Pages that fail only the environment/approval gates keep a
 * self-canonical (they are the canonical URL, just not open to indexing yet); pages without enough
 * supply get noindex and NO canonical, so a thin combination never presents itself as canonical.
 */
export function inventoryMetadata(opts: { path: string; title: string; description: string; gate: GateResult }) {
  const thin = opts.gate.reasons.some((r) => r.startsWith("only "));
  return {
    // The brand suffix only when the whole title still fits the ~60 characters search results show.
    title: `${opts.title} | Carnival Ride Rental`.length <= 60 ? `${opts.title} | Carnival Ride Rental` : opts.title,
    description: opts.description,
    ...(thin ? {} : { alternates: { canonical: canonicalUrl(opts.path) } }),
    robots: opts.gate.indexable ? { index: true, follow: true } : { index: false, follow: !thin },
  };
}
