/**
 * What a kind of ride rents for and how many are listed, for the top of ride, category and ride + city pages (founder,
 * 2027-01-02: "a little part on the listing [...] or like the category, how many's out there, what they're going for").
 * The price is the guide for the kind (published-prices.ts), never the price of the listing it stands on, and it stays
 * out of structured data and meta descriptions.
 */
import { costFor, type CostRange } from "../pricing/published-prices";
import { operatorCount, RIDES, type InventoryRide } from "./index";
import { rideTypeCopy } from "./ride-type-copy";

export const GUIDE_NOTE = "A guide for this kind of ride, not a quote. Each operator prices your date, distance, hours and crew.";

export interface RentGuide { cost: CostRange; /** "Ferris wheels" */ many: string; listed: number; companies: number }
const cache = new Map<string, RentGuide | null>();

/** Null when nothing says what kind of ride it is, so there is no range worth giving. */
export function rentGuide(ride: Pick<InventoryRide, "rideType" | "rideClass">): RentGuide | null {
  const cost = costFor(ride.rideType, ride.rideClass);
  if (!cost.known || cost.id === "any") return null;
  const key = ride.rideType ? `${ride.rideType}:${cost.id}` : cost.id;
  if (!cache.has(key)) {
    const same = RIDES.filter((r) => (!ride.rideType || r.rideType === ride.rideType) && costFor(r.rideType, r.rideClass).id === cost.id);
    const name = cost.label.charAt(0).toLowerCase() + cost.label.slice(1);
    cache.set(key, { cost, many: ride.rideType ? rideTypeCopy(ride.rideType, ride.rideType).many : name, listed: same.length, companies: operatorCount(same) });
  }
  return cache.get(key)!;
}
