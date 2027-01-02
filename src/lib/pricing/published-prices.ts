/**
 * What rides cost, for the qualifying questions on the search form (founder decision 2026-12-31: tell people what a
 * ride costs before they get a phone number), the home page, the cost guide and the ride emails.
 *
 * Two sources, both here: GUIDE_PRICES, the founder's own figures for what these rides really go for, and, for the
 * kinds the founder gave none for, the prices US rental companies published on their own websites, seen on
 * PRICES_CHECKED. Because of the first, public copy says "plan on": a guide, never "published prices" and never a
 * quote. None of it is ever shown as the price of a listing (public-price.ts): operators quote per event.
 */
import { PARTY_NAMES } from "../party/names";

export const PRICES_CHECKED = "2026-12-31";

export type CostGroupId = "train" | "kiddie" | "attraction" | "family" | "carousel" | "ferris-wheel" | "big";

export interface PublishedPrice {
  group: CostGroupId;
  ride: string;
  usd: number;
  /** What the price covers, as published. */
  unit: "4 hours" | "day";
  /** Where the company works. */
  place: string;
  url: string;
}

const CEA = "https://www.capitaleventsaustin.com/carnival-ride-rental-cost-austin/";
const p = (group: CostGroupId, ride: string, usd: number, unit: PublishedPrice["unit"], place: string, url: string): PublishedPrice => ({ group, ride, usd, unit, place, url });

export const PUBLISHED_PRICES: PublishedPrice[] = [
  p("train", "Trackless train", 749, "4 hours", "Houston, TX", "https://texasjumpnsplash.com/rides-and-games/texas-trackless-train-incl-staff"),
  p("train", "Trackless train", 850, "4 hours", "Charlotte, NC", "https://jumpstartpartync.com/all-categories/trackless-train/trackless-train"),
  p("train", "Trackless train", 900, "4 hours", "Chattanooga, TN", "https://sirbounce-a-lot.com/items/trackless_train_(gas_powered)"),
  p("train", "Trackless train", 1000, "4 hours", "North Carolina", "https://bigbouncenc.com/items/trackless_train"),
  p("train", "Trackless train", 1045, "4 hours", "Lawrenceville, GA", "https://actionpackedparties.com/rentals/br-carnival-rides/trackless-train"),
  p("train", "Trackless train", 1049, "4 hours", "Arizona", "https://azinflatableevents.com/inventory/mechanical-carnival-rides/trackless-train"),
  p("train", "Trackless train", 1195, "4 hours", "Brunswick, GA", "https://bounceitoutparty.com/brunswick-ga/rentals/carnival-rides/premium-trackless-train-with-staff"),
  p("train", "Trackless train", 1495, "day", "Austin, TX", CEA),
  p("train", "Trackless train", 1597, "4 hours", "Cincinnati, OH", "https://party-go-round.com/items/trackless_train_w-_conductor"),
  p("train", "Trackless train", 2250, "4 hours", "Pittsburgh, PA", "https://allaboutfunonline.com/inventory-party-rentals/extreme-attractions-interactive-rental/trackless-train-rental"),
  p("kiddie", "Kiddie Ferris wheel on a trailer", 1100, "4 hours", "Catlett, VA", "https://shadyoaksamusements.com/rentals/mechanical-rides/ferris-wheel"),
  p("kiddie", "Mini carousel", 1200, "4 hours", "Houston, TX", "https://eventsbyaba.com/rentals/carnival-rides/vintage-carousel-carnival-ride-rental"),
  p("kiddie", "Kiddie swing", 1295, "4 hours", "New York and New Jersey", "https://aardvarkamusements.com/products/rides"),
  p("kiddie", "Kiddie scrambler", 2779, "4 hours", "Arizona", "https://azbouncepro.com/inventory-3/carnival-rides/kiddie-scrambler-ride"),
  p("attraction", "Mechanical bull", 850, "4 hours", "Utah", "https://binghampartyrentals.com/items/mechanical_bull_ride"),
  p("attraction", "Mechanical bull", 1095, "day", "Austin, TX", CEA),
  p("attraction", "Climbing wall", 1295, "day", "Austin, TX", CEA),
  p("attraction", "Mechanical bull", 1387, "4 hours", "Northern Virginia", "https://jumparoundva.com/inventory/event-attractions/mechanical-bull"),
  p("attraction", "Mechanical bull", 1495, "4 hours", "Chicago, IL", "https://castlepartyrental.com/extreme-attractions"),
  p("attraction", "Bungee trampoline", 1795, "day", "Austin, TX", CEA),
  p("family", "Bumper cars", 1995, "4 hours", "New York and New Jersey", "https://aardvarkamusements.com/products/rides"),
  p("family", "Bumper cars", 2495, "day", "Austin, TX", CEA),
  p("family", "Swinging pirate ship", 2500, "4 hours", "Ankeny, IA", "https://jppartyrentals.com/rentals/rides/pirates-revenge"),
  p("family", "Swing ride", 2895, "day", "Austin, TX", CEA),
  p("family", "Spinning tubs", 2995, "day", "Austin, TX", CEA),
  p("family", "Twister ride", 2995, "4 hours", "New York and New Jersey", "https://aardvarkamusements.com/products/rides"),
  p("family", "Swinging pirate ship", 3795, "day", "Austin, TX", CEA),
  p("family", "Large swing ride", 3895, "day", "Austin, TX", CEA),
  p("carousel", "Full-size carousel", 6800, "day", "Austin, TX", CEA),
  p("carousel", "Full-size carousel", 6900, "4 hours", "Virginia", "https://jumparoundva.com/inventory/mechanical-carnival-ride-rentals/grand-carousel-rental"),
  p("ferris-wheel", "Ferris wheel", 7495, "day", "Southern California", "https://jollyjumps.net/items/ferris_wheel_-_42_ft"),
  p("ferris-wheel", "Ferris wheel", 11500, "day", "Austin, TX", CEA),
  p("ferris-wheel", "Giant Ferris wheel", 19995, "day", "Miami, FL", "https://theeventdepot.com/rentals/mechanical-rides/giant-ferris-wheel"),
  p("big", "Scrambler", 8500, "day", "Miami, FL", "https://theeventdepot.com/rentals/mechanical-rides/scrambler"),
  p("big", "Round Up", 8500, "day", "Miami, FL", "https://theeventdepot.com/rentals/mechanical-rides/round-up"),
];

/**
 * Founder, 2027-01-02: "raise the prices on what those rides cost. Thresholds can go up to like 30,000. You're not going
 * to get anything for $7,000. Like I would say 10 to 30,000. Carousels right, mid-size right. You need to raise the bottom
 * price, and $6 or $7,000 to the top. [Kiddie] rides need to go up to like $5,000 or $6,000 with a minimum. Yeah, $1,100
 * [...] That's good. Full size of thrill rides starting at $8,500."
 * The mid-size bottom has no figure there: $2,500, where most of the published ones start.
 */
const GUIDE_PRICES: Partial<Record<CostGroupId, { lowUsd: number; highUsd: number | null }>> = {
  kiddie: { lowUsd: 1100, highUsd: 6000 },
  family: { lowUsd: 2500, highUsd: 7000 },
  "ferris-wheel": { lowUsd: 10000, highUsd: 30000 },
  big: { lowUsd: 8500, highUsd: null },
};

export interface CostRange {
  id: CostGroupId | "any";
  /** "a trackless train", for sentences. */
  noun: string;
  label: string;
  lowUsd: number;
  /** Null: no upper end given. */
  highUsd: number | null;
  /** False: no figure for this kind (NO_PRICES). */
  known: boolean;
}

const NAMES: Record<CostGroupId, { noun: string; label: string }> = {
  train: { noun: "a trackless train", label: "Trackless trains" },
  attraction: { noun: "a mechanical bull or climbing wall", label: "Mechanical bulls and climbing walls" },
  kiddie: { noun: "a kiddie ride", label: "Kiddie rides" },
  family: { noun: "a mid-size family ride", label: "Mid-size family rides" },
  carousel: { noun: "a full-size carousel", label: "Full-size carousels" },
  "ferris-wheel": { noun: "a Ferris wheel", label: "Ferris wheels" },
  big: { noun: "a full-size thrill ride", label: "Full-size thrill rides" },
};

const down = (n: number) => Math.floor(n / 50) * 50;
const up = (n: number) => Math.ceil(n / 50) * 50;

const published = (id: CostGroupId) => {
  const usd = PUBLISHED_PRICES.filter((x) => x.group === id).map((x) => x.usd);
  return { lowUsd: down(Math.min(...usd)), highUsd: up(Math.max(...usd)) };
};

/** Cheapest group first. */
export const COST_RANGES: CostRange[] = (Object.keys(NAMES) as CostGroupId[])
  .map((id) => ({ id, ...NAMES[id], ...(GUIDE_PRICES[id] ?? published(id)), known: true }))
  .sort((a, b) => a.lowUsd - b.lowUsd);
export const ANY_RIDE_COST: CostRange = {
  id: "any", noun: "one carnival ride", label: "Any carnival ride", known: true,
  lowUsd: Math.min(...COST_RANGES.map((r) => r.lowUsd)), highUsd: Math.max(...COST_RANGES.map((r) => r.highUsd ?? 0)),
};

const TYPE_GROUP: Record<string, CostGroupId> = {
  "trackless-train": "train",
  "ferris-wheel": "ferris-wheel", "giant-ferris-wheel": "ferris-wheel",
  carousel: "carousel", "double-decker-carousel": "carousel",
  "wave-swinger": "big", "tower-swing-ride": "big", scrambler: "big", "tilt-ride": "big", "music-express": "big",
  "zipper-style-ride": "big", gravitron: "big", "drop-tower": "big", "pendulum-ride": "big", "ring-of-fire": "big",
  kamikaze: "big", orbiter: "big", "round-up": "big", inverter: "big", "freak-out": "big", "tornado-ride": "big", "sizzler-style-ride": "big",
};
/** Kinds in both lists: the carnival ride's own price group counts. */
const RIDES_WITH_PARTY_NAME = new Set(["bumper-cars", "giant-slide", "chair-swing-ride", "spinning-teacups", "swinging-pirate-ship"]);
const KIDDIE = /^(kiddie|mini|helicopter|pony)/;

/** Kinds of party rental that a price group above covers. */
const PARTY_GROUP: Record<string, CostGroupId> = { "mechanical-bulls": "attraction", "climbing-walls": "attraction", "bungee-and-spin": "attraction", "more-kiddie-rides": "kiddie" };
/** Said in place of a range for a kind nobody has checked prices for yet. */
export const NO_PRICES = "We haven’t checked prices for this yet. Every company sets its own, so ask each one what’s included.";

/** The range for this search. `known` false: we have none for this kind. Without a closer match, the range over every ride. */
export function costFor(rideType: string | null, rideClass: string | null): CostRange {
  const party = rideType && !TYPE_GROUP[rideType] && !RIDES_WITH_PARTY_NAME.has(rideType) ? PARTY_NAMES[rideType] : undefined;
  if (rideType && party) {
    const known = COST_RANGES.find((r) => r.id === PARTY_GROUP[rideType]);
    const article = /^[aeiou]/i.test(party.one) ? "an" : "a";
    return known ?? { id: "any", noun: `${article} ${party.one}`, label: party.label, lowUsd: 0, highUsd: 0, known: false };
  }
  // The children's version of a Scrambler or a paratrooper goes for what kiddie rides go for.
  const group: CostGroupId | null = rideType && rideClass === "kiddie" && rideType !== "trackless-train"
    ? "kiddie"
    : rideType
    ? (TYPE_GROUP[rideType] ?? (KIDDIE.test(rideType) ? "kiddie" : "family"))
    : rideClass === "kiddie" || rideClass === "family"
      ? rideClass
      : rideClass === "major" || rideClass === "spectacular" || rideClass === "coaster"
        ? "big"
        : null;
  return COST_RANGES.find((r) => r.id === group) ?? ANY_RIDE_COST;
}

export const usdText = (n: number): string => `$${n.toLocaleString("en-US")}`;
/** "$10,000 to $30,000", or "$8,500 and up" without an upper end. */
export const costText = (r: Pick<CostRange, "lowUsd" | "highUsd">): string => (r.highUsd === null ? `${usdText(r.lowUsd)} and up` : `${usdText(r.lowUsd)} to ${usdText(r.highUsd)}`);
/** The same for a board with little room: "from $8,500". */
export const costShort = (r: Pick<CostRange, "lowUsd" | "highUsd">): string => (r.highUsd === null ? `from ${usdText(r.lowUsd)}` : costText(r));
