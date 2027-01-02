/**
 * What the ads we list say about each other: the going rate for a kind of thing and a badge or two per ad (founder,
 * 2026-12-31: "current value", "there's more out there", "not the best deal"). Every badge rests on a count or a date
 * from the ads on this site and says so next to it. Asking prices only: nobody publishes what these sold for, and we
 * never call an ad a bargain, a fair price or worth the money.
 */
import { dollars, kindOf, maybePlaceholder } from "./store";
import type { SaleListing } from "./types";

/** Fewer other prices than this say nothing about the going rate. */
const ENOUGH = 5;
const DAY = 86400e3;

interface KindMarket {
  ads: number;
  /** Real asking prices, low to high. */
  prices: number[];
}
const markets = new WeakMap<SaleListing[], Map<string, KindMarket>>();
/** Worked out once per list of ads, so a page with hundreds of cards stays quick. */
function market(ads: SaleListing[]): Map<string, KindMarket> {
  let m = markets.get(ads);
  if (m) return m;
  m = new Map();
  for (const a of ads) {
    const { kind, sure } = kindOf(a);
    if (!sure) continue;
    const k = m.get(kind.id) ?? { ads: 0, prices: [] };
    k.ads++;
    if (a.priceCents !== null && !maybePlaceholder(a.priceCents)) k.prices.push(a.priceCents);
    m.set(kind.id, k);
  }
  for (const k of m.values()) k.prices.sort((a, b) => a - b);
  markets.set(ads, m);
  return m;
}
const at = (sorted: number[], share: number) => {
  const i = (sorted.length - 1) * share, lo = Math.floor(i);
  return sorted[lo] + (sorted[Math.min(lo + 1, sorted.length - 1)] - sorted[lo]) * (i - lo);
};
/** $18,250 → $18,000: a range read from a few ads is not exact to the dollar. */
const rounded = (cents: number) => {
  const step = cents >= 10_000_000 ? 500_000 : cents >= 1_000_000 ? 100_000 : cents >= 100_000 ? 10_000 : 1000;
  return Math.round(cents / step) * step;
};

const half = (prices: number[]) => ({ lowCents: rounded(at(prices, 0.25)), highCents: rounded(at(prices, 0.75)), middleCents: rounded(at(prices, 0.5)) });

export interface GoingRate {
  /** "carousels" */
  of: string;
  /** How many other asking prices it comes from. */
  prices: number;
  /** The middle half of them. */
  lowCents: number;
  highCents: number;
  middleCents: number;
  cheapestCents: number;
  dearestCents: number;
  /** Others that ask less and more than this ad; null without a real price of its own. */
  below: number | null;
  above: number | null;
}

export function goingRate(l: SaleListing, ads: SaleListing[]): GoingRate | null {
  const { kind, sure } = kindOf(l);
  const all = sure ? market(ads).get(kind.id)?.prices : undefined;
  if (!all) return null;
  const own = l.priceCents !== null && !maybePlaceholder(l.priceCents) ? l.priceCents : null;
  const mine = own !== null && !l.endedAt ? all.indexOf(own) : -1;
  const others = mine >= 0 ? [...all.slice(0, mine), ...all.slice(mine + 1)] : all;
  if (others.length < ENOUGH) return null;
  return {
    of: kind.many, prices: others.length, ...half(others),
    cheapestCents: others[0], dearestCents: others[others.length - 1],
    below: own === null ? null : others.filter((p) => p < own).length, above: own === null ? null : others.filter((p) => p > own).length,
  };
}

export interface Badge {
  id: "worth-a-call" | "middle" | "not-best" | "just-listed" | "been-a-while" | "more-out-there" | "only-one";
  label: string;
  /** The count or date behind it, in words. */
  why: string;
  tone: "good" | "plain" | "careful";
}

const month = (ymd: string) => new Date(`${ymd.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

/** At most three, the most telling first. None for an ad that has ended. */
export function badges(l: SaleListing, ads: SaleListing[], now = Date.now()): Badge[] {
  if (l.endedAt) return [];
  const { kind, sure } = kindOf(l);
  const out: Badge[] = [];
  const rate = goingRate(l, ads);
  if (rate && rate.below !== null && rate.above !== null) {
    const n = rate.prices;
    if (rate.above >= n * 0.75) out.push({ id: "worth-a-call", label: "Worth a call", tone: "good", why: rate.below === 0 ? `None of the ${n} other ${rate.of} with a price asks less. Ask why.` : `${rate.above} of the ${n} other ${rate.of} with a price ask more. Find out why this one doesn’t.` });
    else if (rate.below >= n * 0.75) out.push({ id: "not-best", label: "Not the best deal", tone: "careful", why: `${rate.below} of the ${n} other ${rate.of} with a price ask less. It may be newer, bigger or come with more, so make the seller tell you.` });
    else out.push({ id: "middle", label: "Middle of the pack", tone: "plain", why: `${rate.below} of the ${n} other ${rate.of} with a price ask less and ${rate.above} ask more.` });
  }
  const age = l.postedOn ? (now - Date.parse(`${l.postedOn}T12:00:00Z`)) / DAY : null;
  if (age !== null && age <= 14) out.push({ id: "just-listed", label: "Just listed", tone: "good", why: "Advertised in the last two weeks. Be the first to call." });
  else if (age !== null && age >= 365) out.push({ id: "been-a-while", label: "Been here a while", tone: "careful", why: `Advertised since ${month(l.postedOn!)}. Ask if it’s still for sale, and don’t be shy with your offer.` });
  if (sure) {
    const others = (market(ads).get(kind.id)?.ads ?? 1) - 1;
    if (others >= 8) out.push({ id: "more-out-there", label: "There’s more out there", tone: "plain", why: `We list ${others} other ${kind.many}. Call a few before you fall for one.` });
    else if (others === 0) out.push({ id: "only-one", label: "Only one we’ve found", tone: "plain", why: `No other ${kind.many} on any website we check today.` });
  }
  return out.slice(0, 3);
}

/** How many other ads we list for the same kind of thing; null when we can't tell what it is. */
export function othersLike(l: SaleListing, ads: SaleListing[]): number | null {
  const { kind, sure } = kindOf(l);
  return sure ? (market(ads).get(kind.id)?.ads ?? 0) - (l.endedAt ? 0 : 1) : null;
}

export interface KindRate { id: string; name: string; section: string; ads: number; prices: number; lowCents: number; highCents: number; middleCents: number }
/** The going rate of every kind of thing in a list of ads that has enough prices, most ads first. `section`: where most of its ads are. */
export function ratesByKind(some: SaleListing[], ads: SaleListing[]): KindRate[] {
  const here = new Map<string, { name: string; n: number; sections: Map<string, number> }>();
  for (const l of some) {
    const { kind, sure } = kindOf(l);
    if (!sure) continue;
    const k = here.get(kind.id) ?? { name: kind.many, n: 0, sections: new Map<string, number>() };
    k.n++;
    k.sections.set(l.section, (k.sections.get(l.section) ?? 0) + 1);
    here.set(kind.id, k);
  }
  return [...here].sort((a, b) => b[1].n - a[1].n).flatMap(([id, { name, sections }]) => {
    const m = market(ads).get(id)!;
    if (m.prices.length <= ENOUGH) return [];
    return [{ id, name, section: [...sections].sort((a, b) => b[1] - a[1])[0][0], ads: m.ads, prices: m.prices.length, ...half(m.prices) }];
  });
}
/** The same over a whole section, whatever is in it. */
export function sectionRate(mine: SaleListing[]): { lowCents: number; highCents: number; middleCents: number } | null {
  const prices = mine.filter((l) => l.priceCents !== null && !maybePlaceholder(l.priceCents)).map((l) => l.priceCents!).sort((a, b) => a - b);
  return prices.length > ENOUGH ? half(prices) : null;
}

export const rateText = (r: Pick<GoingRate, "lowCents" | "highCents">) => (r.lowCents === r.highCents ? dollars(r.lowCents) : `${dollars(r.lowCents)} to ${dollars(r.highCents)}`);
