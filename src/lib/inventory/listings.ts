/**
 * Ride search and ride detail from the committed inventory snapshot (rides.json). It replaced the live
 * Sharetribe queries on 2026-12-26 (founder decision: the site runs without Sharetribe). Public facts
 * only; no operator identity or contact is in the snapshot.
 */
import { isRideClass, milesBetween, PER_PAGE, RIDE_CLASSES, type LatLng, type OperatorCard, type SearchResult } from "../catalog/operator-search";
import { RIDES, toCard } from "./index";

/** Rides nearest first from a point, optionally of one ride class. */
export function searchRides(q: { origin: LatLng; page?: number; rideClass?: string }): SearchResult {
  const all = RIDES.filter((r) => (isRideClass(q.rideClass) ? r.rideClass === q.rideClass : r.rideClass !== null))
    .map((r) => ({ ...r, miles: Math.round(milesBetween(q.origin, r)) }))
    .sort((a, b) => a.miles - b.miles || a.id.localeCompare(b.id));
  const totalPages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const page = Math.min(Math.max(1, Math.floor(q.page ?? 1)), totalPages);
  return { cards: all.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(toCard), totalItems: all.length, totalPages, page };
}

export interface RideDetail extends OperatorCard {
  photos: { src: string; alt: string }[];
  /** Approved public facts only; no operator identity or contact. */
  facts: { label: string; value: string }[];
}

/** One ride for its own page, the request form and the chat, or null for an unknown id. */
export function rideDetail(id: string): RideDetail | null {
  const r = RIDES.find((x) => x.id === id);
  return r ? { ...toCard(r), photos: r.photo ? [{ src: r.photo, alt: `${r.title} — photo 1` }] : [], facts: r.facts } : null;
}

/**
 * Browser and search title of a ride page: "Zipper Carnival Ride Rental in Ohio". Many operators list the
 * same ride, so the state tells the pages apart; the words "carnival ride" are left out when the ride's own
 * name says "ride" or when they would push the title past what search results show.
 */
export function rideListingTitle(title: string, stateName: string | null): string {
  const where = stateName ? ` in ${stateName}` : "";
  const full = `${title} Carnival Ride Rental${where}`;
  return /\brides?\b/i.test(title) || full.length > 60 ? `${title} Rental${where}` : full;
}

export interface ClassShowcase {
  id: string;
  label: string;
  count: number;
  photo: { src: string; alt: string } | null;
}

/** Ride counts and one real photo per ride class (homepage "Browse by ride type"); empty classes are left out. */
export function rideClassShowcase(): ClassShowcase[] {
  return RIDE_CLASSES.flatMap((c) => {
    const rides = RIDES.filter((r) => r.rideClass === c.id);
    const pick = rides.find((r) => r.photo);
    return rides.length ? [{ id: c.id, label: c.label, count: rides.length, photo: pick ? { src: pick.photo!, alt: pick.title } : null }] : [];
  });
}
