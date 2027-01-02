/**
 * What the home page shows (founder, 2027-01-01, "Redo the home page"): rides under the names people search for, not
 * the trade's classes, and a mix of nearby rides instead of one company's whole list. Counts are counted, never typed.
 */
import { milesBetween, type LatLng, type OperatorCard } from "./catalog/operator-search";
import { categoryInventoryCount, operatorKey, RIDE_TYPES, RIDES, toCard, type InventoryRide, type NearRide } from "./inventory";
import { rideTypeCopy } from "./inventory/ride-type-copy";
import { partyLabel, partyType } from "./party";
import { photoNamed, type LibraryPhoto } from "./photos";
import { paths } from "./seo/routes";

export interface NamedRide {
  label: string;
  href: string;
  /** How many the page behind the link lists. */
  count: number;
  photo: { src: string; alt: string };
}

const library = (name: string): LibraryPhoto => {
  const photo = photoNamed(name);
  if (!photo) throw new Error(`home page photo ${name} is not in the library`);
  return photo;
};
/** A listing's own photo where the library has no good one of that kind: the listing named, else the first of its type with a photo. */
function fromListing(rideType: string, id: string, label: string) {
  const ride = RIDES.find((r) => r.id === id && r.photo) ?? RIDES.find((r) => r.rideType === rideType && r.photo);
  return { src: ride?.photo ?? library("midway-2017711679").src, alt: `${label} listed by an independent carnival operator` };
}
const ofType = (rideType: string) => RIDES.filter((r) => r.rideType === rideType).length;
const ofClass = (rideClass: string) => RIDES.filter((r) => r.rideClass === rideClass).length;

const category = (id: string, label: string, photo: string): NamedRide => ({ label, href: paths.category(id), count: categoryInventoryCount(id), photo: library(photo) });
const party = (id: string, photo: string): NamedRide => ({ label: partyLabel(id), href: paths.rentalType(id), count: partyType(id)!.items, photo: library(photo) });
const type = (id: string, label: string, photo: { src: string; alt: string }): NamedRide => ({ label, href: paths.search({ rideType: id }), count: ofType(id), photo });

/** The first one is shown large. Ferris wheels lead: most of our Google searches are for them. */
export const NAMED_RIDES: NamedRide[] = [
  category("ferris-wheels", "Ferris wheels", "ferris-wheel-2015634076"),
  category("carousels", "Carousels", "carousel-2017711610"),
  category("kiddie-rides", "Kiddie rides", "kiddie-helicopters-wm-ff7f71480a"),
  category("swing-rides", "Swing rides", "swings-2013630667"),
  { label: "Roller coasters", href: paths.search({ rideClass: "coaster" }), count: ofClass("coaster"), photo: library("coaster-2017712043") },
  party("trackless-train", "trackless-train-wm-c5b84725b2"),
  type("bumper-cars", "Bumper cars", fromListing("bumper-cars", "6acf32d1-4bd9-4b6b-a78e-e2d16ed78481", "Bumper cars")),
  type("giant-slide", "Giant slides", fromListing("giant-slide", "6acf2abc-c3b9-42e7-a07c-1c89794a52a7", "Giant slide")),
  type("fun-house", "Fun houses", fromListing("fun-house", "6acf2e5a-bd3e-4397-865f-8d04cc8c4f53", "Fun house")),
  party("mechanical-bulls", "mechanical-bull-wm-20eb705edf"),
  type("spinning-teacups", "Spinning teacups", library("tea-cups-2017880871")),
  type("swinging-pirate-ship", "Pirate ships", library("pirate-ship-wm-22e4ab3ff1")),
  category("thrill-rides", "Thrill rides", "zipper-2013632992"),
];

/** The dropdown of the search box. Every value is one the search page understands (`?type=`). */
export const SEARCH_CHOICES: { group: string; options: { value: string; label: string }[] }[] = (() => {
  const popular = [
    ["ferris-wheel", "Ferris wheels"], ["carousel", "Carousels"], ["kiddie", "Kiddie rides"], ["coaster", "Roller coasters"], ["trackless-train", "Trackless trains"],
    ["bumper-cars", "Bumper cars"], ["giant-slide", "Giant slides"], ["funhouse", "Fun houses"], ["spinning-teacups", "Spinning teacups"],
  ].map(([value, label]) => ({ value, label }));
  const shown = new Set([...popular.map((o) => o.value), "fun-house"]);
  const many = (id: string, name: string) => { const m = rideTypeCopy(id, name).many; return m.charAt(0).toUpperCase() + m.slice(1); };
  return [
    { group: "Carnival rides", options: popular },
    { group: "More carnival rides, A to Z", options: RIDE_TYPES.filter((t) => !shown.has(t.id) && ofType(t.id) > 0).map((t) => ({ value: t.id, label: many(t.id, t.name) })).sort((a, b) => a.label.localeCompare(b.label)) },
    { group: "Party rentals", options: ["bounce-houses", "water-slides", "obstacle-courses", "midway-and-booth-games", "mechanical-bulls", "dunk-tanks", "tents-barriers-and-support", "furniture-and-lounge"].map((id) => ({ value: id, label: partyLabel(id) })) },
  ];
})();

const NEAR_MILES = 250;
/** Where fewer than four companies are near, a ride from a company a day's drive away beats a third from the same one. */
const DRIVE_MILES = 750;
/** Kinds people know by name go first when a company has several. */
const KNOWN = ["ferris-wheel", "giant-ferris-wheel", "carousel", "wave-swinger", "family-coaster", "bumper-cars", "giant-slide", "fun-house", "zipper-style-ride", "spinning-teacups", "swinging-pirate-ship", "kiddie-train", "scrambler", "trackless-train"];
const rank = (r: InventoryRide) => { const i = KNOWN.indexOf(r.rideType ?? ""); return i < 0 ? KNOWN.length : i; };
/** Big and small versions of a ride are one kind here: two Ferris wheels in a row of eight look like a mistake. */
const SAME: Record<string, string> = { "giant-ferris-wheel": "ferris-wheel", "mini-ferris-wheel": "ferris-wheel", "double-decker-carousel": "carousel", "kiddie-carousel": "carousel", "chair-swing-ride": "wave-swinger", "kiddie-swing-ride": "wave-swinger", "kiddie-coaster": "family-coaster" };
const kindOf = (r: InventoryRide) => (r.rideType ? SAME[r.rideType] ?? r.rideType : r.title.toLowerCase());

/**
 * Rides near a point, mixed: one from each of the nearest companies first, then a second from each, every card another
 * kind of ride. Too few companies nearby: look a day's drive further before one company fills the row. Where nobody
 * else is within that (Hawaii), the near company fills it after all.
 */
export function nearbyMix(origin: LatLng, n: number): OperatorCard[] {
  const all: NearRide[] = RIDES.filter((r) => r.photo && r.rideClass !== null)
    .map((r) => ({ ...r, miles: Math.round(milesBetween(origin, r)) }))
    .sort((a, b) => a.miles - b.miles || a.id.localeCompare(b.id));
  const byOperator = new Map<string, NearRide[]>();
  for (const r of all) byOperator.set(operatorKey(r.id), [...(byOperator.get(operatorKey(r.id)) ?? []), r]);
  for (const rides of byOperator.values()) rides.sort((a, b) => rank(a) - rank(b) || a.miles - b.miles || a.id.localeCompare(b.id));
  const picked: NearRide[] = [];
  const kinds = new Set<string>();
  const cards = new Map<string, number>();
  const round = (radius: number, perCompany = Infinity) => {
    let added = 0;
    for (const [company, rides] of byOperator) {
      if (picked.length >= n) break;
      if ((cards.get(company) ?? 0) >= perCompany) continue;
      const r = rides.find((x) => x.miles <= radius && !kinds.has(kindOf(x)));
      if (!r) continue;
      picked.push(r);
      kinds.add(kindOf(r));
      cards.set(company, (cards.get(company) ?? 0) + 1);
      added++;
    }
    return added;
  };
  for (const [radius, perCompany] of [[NEAR_MILES, 1], [NEAR_MILES, 2], [DRIVE_MILES, 1], [DRIVE_MILES, 2]]) round(radius, perCompany);
  while (picked.length < n && round(NEAR_MILES));
  while (picked.length < n && round(Infinity));
  return picked.sort((a, b) => a.miles - b.miles || a.id.localeCompare(b.id)).map(toCard);
}
