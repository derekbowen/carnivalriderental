import type { InventoryRide } from "../inventory";
import { EQUIPMENT_KINDS, SECTION_KINDS } from "./equipment";
import { CLASS_KINDS, RIDE_KINDS } from "./rides";
import type { Kind } from "./types";

export type { Kind } from "./types";

const clean = (title: string) => title.toLowerCase().replace(/[\u2019\u2018´`]/g, "'").replace(/[^a-z0-9/#'.&-]+/g, " ").trim();
const byType = new Map(RIDE_KINDS.flatMap((k) => (k.types ?? []).map((t) => [t, k] as const)));

const PARTY = new Set(["inflatable", "dunk-tank", "foam-pit", "laser-maze", "photo-booth", "mini-golf", "axe-throwing"]);

/** The explanation for a rental ride: its reviewed ride type first, then its name, then its class. Never empty. */
export function explainRide(ride: Pick<InventoryRide, "title" | "rideType" | "rideClass">): { kind: Kind; sure: boolean } {
  const typed = ride.rideType ? byType.get(ride.rideType) : undefined;
  if (typed) return { kind: typed, sure: true };
  const t = clean(ride.title);
  const named = RIDE_KINDS.find((k) => k.match?.test(t));
  if (named) return { kind: named, sure: true };
  if (ride.rideClass === "funhouse") return { kind: RIDE_KINDS.find((k) => k.id === "fun-house")!, sure: true };
  if (ride.rideClass === "coaster") return { kind: RIDE_KINDS.find((k) => k.id === "coaster")!, sure: true };
  // A few operators list party equipment beside their rides.
  const party = EQUIPMENT_KINDS.find((k) => PARTY.has(k.id) && k.match?.test(t));
  if (party) return { kind: party, sure: true };
  return { kind: CLASS_KINDS[(ride.rideClass ?? "other") as keyof typeof CLASS_KINDS] ?? CLASS_KINDS.other, sure: false };
}

/** Sale sections whose ads are rides; in these the ride names are tried before the equipment names. */
const RIDE_SECTIONS: Record<string, keyof typeof CLASS_KINDS> = { "carnival-rides": "family", "kiddie-rides": "kiddie", "thrill-rides": "spectacular" };
const ANY_RIDE: Kind = { ...CLASS_KINDS.other, id: "ride", name: "Carnival ride", many: "carnival rides", what: "A carnival ride. The ad's title is all the seller has put in public, and shows often paint their own name on the front, so ask which maker and model it is.", who: "It depends on the ride. Ask about ages and the height rule.", needs: "Usually a level spot, truck access and a generator. Ask about size, power and crew." };

/** The explanation for something advertised for sale, by its title and the section it was advertised in. */
export function explainSaleItem(title: string, section: string): { kind: Kind; sure: boolean } {
  const t = clean(title);
  const rideAd = section in RIDE_SECTIONS;
  const parts = EQUIPMENT_KINDS.find((k) => k.id === "ride-parts")!;
  // "Hampton cars and parts", "Set up motor for a Chance carousel": the thing on sale is the part.
  if (/carousel horse/.test(t) || (rideAd && /gear ?box|replacement|hydraulics|drive ?train|topper|mat only|\bparts\b|\bmanuals?\b/.test(t))) return { kind: parts, sure: true };
  const strong = EQUIPMENT_KINDS.filter((k) => k.section === "generators" || k.id === "ticket-box" || k.id === "photo-booth");
  const lists = rideAd
    ? [strong, RIDE_KINDS, EQUIPMENT_KINDS]
    : section === "other-equipment" ? [EQUIPMENT_KINDS.filter((k) => k.id !== "trailer" && k.id !== "lighting"), RIDE_KINDS, EQUIPMENT_KINDS]
    : [EQUIPMENT_KINDS.filter((k) => k.section === section), EQUIPMENT_KINDS, RIDE_KINDS];
  for (const list of lists) {
    const k = list.find((x) => x.match?.test(t));
    if (k) return { kind: k, sure: true };
  }
  if (rideAd) return { kind: section === "carnival-rides" ? ANY_RIDE : CLASS_KINDS[RIDE_SECTIONS[section]], sure: false };
  return { kind: SECTION_KINDS[section] ?? SECTION_KINDS["other-equipment"], sure: false };
}

export const allKinds = (): Kind[] => [...RIDE_KINDS, ...EQUIPMENT_KINDS, ...Object.values(CLASS_KINDS), ...Object.values(SECTION_KINDS), ANY_RIDE];
