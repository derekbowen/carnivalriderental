/**
 * Party rentals: bounce houses, water slides, games, tents and everything else on the rental side that isn't a
 * carnival ride (founder's handoff of 2026-12-31, docs/PARTY_RENTALS.md). This file is the committed part: the kinds,
 * how many items each state has, and which opaque operator key lists which kinds. The items themselves are read from
 * storage (store.ts). Server only; the browser gets names.ts and nothing else.
 */
import { milesBetween } from "../catalog/operator-search";
import { MATCH_RADIUS_MILES, PARTY_RADIUS_MILES } from "../access/config";
import { rideTypeFor, type NearRide } from "../inventory";
import { US_STATES, type Faq } from "../taxonomy";
import { STATE_CENTERS } from "../taxonomy/state-centers";
import { PARTY_NAMES } from "./names";
import OPERATORS from "./operators.json";
import TYPES from "./types.json";

export interface PartyType {
  id: string;
  /** Category hub (/categories/{category}). */
  category: string;
  /** Page wording from the sheet's Type pages tab; null for the few single-item kinds without a page there. */
  title: string | null;
  description: string | null;
  h1: string | null;
  intro: string | null;
  faqs: Faq[];
  operators: number;
  items: number;
  /** State code → items from operators based there. */
  states: Record<string, number>;
  /** The same for items with fewer than two facts: listed, but their pages stay out of search engines. */
  short: Record<string, number>;
}
interface PartyOperator {
  key: string;
  state: string;
  /** Null when the company names its state and nothing closer. */
  lat: number | null;
  lng: number | null;
  types: Record<string, number>;
}

/** Most items first. */
export const PARTY_TYPES = TYPES as unknown as PartyType[];
const BY_ID = new Map(PARTY_TYPES.map((t) => [t.id, t]));
const PARTY_OPERATORS = OPERATORS as unknown as PartyOperator[];
const KEYS = new Set(PARTY_OPERATORS.map((o) => o.key));

export const partyType = (id: string | null | undefined): PartyType | undefined => (id ? BY_ID.get(id) : undefined);
export const partyLabel = (id: string): string => PARTY_NAMES[id]?.label ?? id;
export const isPartyOperator = (key: string): boolean => KEYS.has(key);
/** Something the search can look for: a carnival ride type or a kind of party rental. */
export const isRentalType = (id: string | null | undefined): boolean => !!id && (!!rideTypeFor(id) || BY_ID.has(id));

/**
 * How far to look. Bounce houses and the like are delivered by van and rarely go as far as a carnival ride; anything
 * that is also a carnival ride keeps the ride distance.
 */
export const matchRadius = (rideType: string | null | undefined): number => (rideType && !rideTypeFor(rideType) && BY_ID.has(rideType) ? PARTY_RADIUS_MILES : MATCH_RADIUS_MILES);

/** Items with facts of their own, in one state or everywhere: what a page needs to be worth a search engine's time. */
export const withFacts = (t: PartyType, state?: string): number =>
  state ? (t.states[state] ?? 0) - (t.short[state] ?? 0) : t.items - Object.values(t.short).reduce((a, b) => a + b, 0);
/** States that have this kind, most items first. */
export const statesOf = (t: PartyType): { code: string; slug: string; name: string; items: number }[] =>
  US_STATES.flatMap((s) => (t.states[s.code] ? [{ code: s.code, slug: s.slug, name: s.name, items: t.states[s.code] }] : [])).sort((a, b) => b.items - a.items || a.name.localeCompare(b.name));
/** Kinds listed by operators based in a state, most items first. */
export const typesInState = (state: string): { type: PartyType; items: number }[] =>
  PARTY_TYPES.flatMap((type) => (type.states[state] ? [{ type, items: type.states[state] }] : [])).sort((a, b) => b.items - a.items || a.type.id.localeCompare(b.type.id));
export const typesInCategory = (category: string): PartyType[] => PARTY_TYPES.filter((t) => t.category === category);

export interface NearParty extends NearRide {
  operatorKey: string;
  /** False when we only know the operator's state: `miles` is then to the middle of the state, for sorting only. */
  placed: boolean;
}

/**
 * Operators that list one kind near a point, in the shape matching works with (access/matching.ts): one entry per
 * operator, standing for all of its items of that kind.
 */
export function partyNear(at: { lat: number; lng: number; state: string }, type: string, radius: number): NearParty[] {
  const state = at.state.toLowerCase();
  return PARTY_OPERATORS.flatMap((o): NearParty[] => {
    const count = o.types[type];
    const centre = STATE_CENTERS[o.state] ?? STATE_CENTERS[o.state.toUpperCase()];
    const spot = o.lat !== null && o.lng !== null ? { lat: o.lat, lng: o.lng } : centre ? { lat: centre[0], lng: centre[1] } : null;
    if (!count || !spot) return [];
    const placed = o.lat !== null;
    const miles = Math.round(milesBetween(at, spot));
    if (placed ? miles > radius : o.state !== state) return [];
    const name = PARTY_NAMES[type];
    const slug = US_STATES.find((s) => s.code === o.state)?.slug ?? "";
    return [{ id: `${type}/${slug}`, title: `${count.toLocaleString("en-US")} ${count === 1 ? name.one : name.many}`, rideType: type, rideClass: null, rateKey: "", homeState: o.state, serviceStates: [], ...spot, photo: null, thumb: null, facts: [], claimed: false, miles, operatorKey: o.key, placed }];
  }).sort((a, b) => a.miles - b.miles);
}
