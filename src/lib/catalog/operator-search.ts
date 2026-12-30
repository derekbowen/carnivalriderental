import contract from "../../../contract/operator-listing-contract.json";

/**
 * Shared shapes and helpers for operator ride listings: the public card, ride classes, public facts,
 * distance and the visitor's approximate location. Pure, no network: the rides themselves come from the
 * committed inventory snapshot (src/lib/inventory, listings.ts).
 */
export const OPERATOR_LISTING_TYPE = contract.listingType.id;
export const PER_PAGE = 24;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const RIDE_CLASSES: { id: string; label: string }[] = contract.rideClass.options.map((o) => ({ id: o.option, label: o.label }));
const CLASS_LABEL = new Map(RIDE_CLASSES.map((c) => [c.id, c.label]));
export const isRideClass = (v: string | undefined): v is string => !!v && CLASS_LABEL.has(v);
export const isListingId = (v: string | undefined): v is string => !!v && UUID.test(v);

export interface LatLng {
  lat: number;
  lng: number;
}

export interface OperatorCard {
  id: string;
  title: string;
  /** Reviewed public ride prose only; never the original unreviewed operator description. */
  description: string | null;
  rideClass: string | null;
  rideClassLabel: string | null;
  /**
   * Operator's home state (uppercase), never the city or company: founder decision 2026-10-05 —
   * customers must not be able to look the operator up and bypass the marketplace.
   */
  homeState: string | null;
  photo: { src: string; alt: string } | null;
  /** Straight-line miles from the search origin to the operator's (rounded) base. */
  miles: number | null;
  /** Approved operator rate for this listing and unit (src/lib/pricing/public-price.ts), else null → "Request a quote". */
  price: string | null;
  /** Listing author's account has been claimed by the verified operator (listing metadata.claimStatus). */
  claimed: boolean;
}

export interface SearchResult {
  cards: OperatorCard[];
  totalItems: number;
  totalPages: number;
  page: number;
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export function milesBetween(a: LatLng, b: LatLng): number {
  const R = 3958.8;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Public API listing → card. Returns null (never rendered) for anything that isn't a live operator listing. */
const STATE_NAMES_UPPER = (codes: unknown) => (Array.isArray(codes) ? codes.filter((c) => typeof c === "string").map((c: string) => c.toUpperCase()) : []);

/** Approved public facts of a listing, in display order. Exported for tests. */
export function rideFacts(pd: Record<string, unknown>): { label: string; value: string }[] {
  const f: { label: string; value: string }[] = [];
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);
  if (str(pd.manufacturer)) f.push({ label: "Manufacturer", value: str(pd.manufacturer)! });
  if (str(pd.rideModel)) f.push({ label: "Model", value: str(pd.rideModel)! });
  if (num(pd.minRiderHeightIn)) f.push({ label: "Minimum rider height", value: `${num(pd.minRiderHeightIn)} in` });
  const L = num(pd.footprintLengthFt), W = num(pd.footprintWidthFt), H = num(pd.rideHeightFt);
  if (L && W) f.push({ label: "Space needed (operator's figure)", value: `${L} ft × ${W} ft` });
  if (H) f.push({ label: "Ride height (operator's figure)", value: `${H} ft` });
  if (str(pd.riderRules)) f.push({ label: "Rider rules", value: str(pd.riderRules)! });
  const served = STATE_NAMES_UPPER(pd.serviceStates);
  if (served.length) f.push({ label: "States served", value: served.length >= 50 ? "All states" : served.join(", ") });
  return f;
}

// ------------------------------------------------------------------------------- visitor location

/** Geographic centre of the contiguous US: the fallback when nothing better is known. */
export const US_CENTER: LatLng & { label: string } = { lat: 39.83, lng: -98.58, label: "the United States" };

/** `?near=lat,lng` from the browser's "use my location" button. */
export function parseNear(v: string | undefined): LatLng | null {
  const m = v?.match(/^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

/** The visitor's approximate place (US only). Cloudflare's location, which OpenNext passes on under these header names. */
export function ipLocation(h: { get(name: string): string | null }): (LatLng & { label: string }) | null {
  if (h.get("x-vercel-ip-country") !== "US") return null;
  const lat = Number(h.get("x-vercel-ip-latitude"));
  const lng = Number(h.get("x-vercel-ip-longitude"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return null;
  const city = decodeURIComponent(h.get("x-vercel-ip-city") ?? "").trim();
  const region = (h.get("x-vercel-ip-country-region") ?? "").trim();
  return { lat, lng, label: city ? `${city}${region ? `, ${region}` : ""}` : "your area" };
}
