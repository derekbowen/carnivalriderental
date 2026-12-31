/**
 * Space and height figures by ride type, computed from the ride listings (rides.json). They feed the two
 * data guides, the category hubs and the ride + city pages, so every page states the same numbers and none
 * is typed by hand. Totals only: nothing here points at a listing or an operator.
 *
 * A ride type is shown only with enough listings behind it, from more than a few operators, so one
 * company's sheet never stands in for a whole type. "Middle" is the median listing: half are smaller, half
 * larger. We leave out the lowest and highest height figures, where the odd ones in operators' lists sit.
 */
import { operatorCount, RIDES, type InventoryRide } from "./index";
import { rideTypeCopy } from "./ride-type-copy";

const MIN = { space: { listings: 5, operators: 4 }, height: { listings: 10, operators: 8 }, rideHeight: { listings: 5, operators: 4 } } as const;

const fact = (r: InventoryRide, label: string) => r.facts.find((f) => f.label === label)?.value ?? "";
const at = <T>(sorted: T[], share: number): T => sorted[Math.floor((sorted.length - 1) * share)];

export interface Footprint { long: number; short: number }
export interface SpaceFigure { rideType: string; label: string; listings: number; middle: Footprint; low: Footprint; high: Footprint; largest: Footprint; rideHeight: number | null }
export interface HeightFigure { rideType: string; label: string; listings: number; middle: number; low: number; high: number }

export const footprintText = (f: Footprint) => `${f.long} × ${f.short} ft`;
const area = (f: Footprint) => f.long * f.short;

function footprintOf(r: InventoryRide): Footprint | null {
  const m = /^([\d.]+) ft × ([\d.]+) ft$/.exec(fact(r, "Space needed (operator's figure)"));
  if (!m) return null;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return { long: Math.max(a, b), short: Math.min(a, b) };
}
const inches = (r: InventoryRide) => Number(/^([\d.]+) in$/.exec(fact(r, "Minimum rider height"))?.[1] ?? 0) || null;
const feetTall = (r: InventoryRide) => Number(/^([\d.]+) ft$/.exec(fact(r, "Ride height (operator's figure)"))?.[1] ?? 0) || null;

function withFigure<T>(rides: InventoryRide[], read: (r: InventoryRide) => T | null, min: { listings: number; operators: number }, order: (a: T, b: T) => number): T[] | null {
  const rows = rides.flatMap((r) => { const v = read(r); return v === null ? [] : [{ r, v }]; });
  if (rows.length < min.listings || operatorCount(rows.map((x) => x.r)) < min.operators) return null;
  return rows.map((x) => x.v).sort(order);
}

interface Figures { space: SpaceFigure[]; height: HeightFigure[]; spaceListings: number; heightListings: number; allSpace: { low: number; high: number } }

function compute(): Figures {
  const byType = new Map<string, InventoryRide[]>();
  for (const r of RIDES) if (r.rideType) byType.set(r.rideType, [...(byType.get(r.rideType) ?? []), r]);
  const space: SpaceFigure[] = [];
  const height: HeightFigure[] = [];
  for (const [rideType, rides] of byType) {
    const label = rideTypeCopy(rideType, rideType).label;
    const s = withFigure(rides, footprintOf, MIN.space, (a, b) => area(a) - area(b));
    const tall = withFigure(rides, feetTall, MIN.rideHeight, (a, b) => a - b);
    if (s) space.push({ rideType, label, listings: s.length, middle: at(s, 0.5), low: at(s, 0.25), high: at(s, 0.75), largest: s[s.length - 1], rideHeight: tall ? at(tall, 0.5) : null });
    const h = withFigure(rides, inches, MIN.height, (a, b) => a - b);
    if (h) height.push({ rideType, label, listings: h.length, middle: at(h, 0.5), low: at(h, 0.25), high: at(h, 0.75) });
  }
  const every = RIDES.flatMap((r) => { const f = footprintOf(r); return f ? [area(f)] : []; }).sort((a, b) => a - b);
  const byLabel = (a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label);
  return {
    space: space.sort(byLabel),
    height: height.sort(byLabel),
    spaceListings: every.length,
    heightListings: RIDES.filter((r) => inches(r) !== null).length,
    allSpace: { low: at(every, 0.25), high: at(every, 0.75) },
  };
}

let figures: Figures | null = null;
/** Computed once: a small table, unlike ride copies, so it is safe to keep. */
export const rideFigures = (): Figures => (figures ??= compute());

export const spaceFigure = (rideType: string) => rideFigures().space.find((x) => x.rideType === rideType) ?? null;
export const heightFigure = (rideType: string) => rideFigures().height.find((x) => x.rideType === rideType) ?? null;

/** "36 to 42 inches", or "42 inches" when the middle half of listings agree. */
export const heightRange = (h: HeightFigure) => (h.low === h.high ? `${h.low} inches` : `${h.low} to ${h.high} inches`);

/** One question and answer on space and rider height for a ride type, or null when we have too few figures. */
export function figuresFaq(rideType: string): { q: string; a: string } | null {
  const s = spaceFigure(rideType);
  const h = heightFigure(rideType);
  if (!s) return null;
  const { one, many } = rideTypeCopy(rideType, rideType);
  const a = /^[aeiou]/i.test(one) ? "an" : "a";
  return {
    q: `How much space does ${a} ${one} need?`,
    a: `The middle figure is about ${footprintText(s.middle)}, from ${s.listings} listings nationwide that state one; the largest asks for ${footprintText(s.largest)}.${h ? ` Operators usually set a minimum rider height of ${heightRange(h)} for ${many}.` : ""} Every unit differs, so ask each operator what theirs needs, including clearance.`,
  };
}
