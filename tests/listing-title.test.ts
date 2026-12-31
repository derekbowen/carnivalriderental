import { describe, expect, it } from "vitest";
import { RIDES } from "@/lib/inventory";
import { stateByCode } from "@/lib/taxonomy";
import { rideListingTitle } from "@/lib/inventory/listings";

describe("ride page titles", () => {
  it("name the ride, say it is a rental and tell states apart", () => {
    expect(rideListingTitle("Zipper", "Ohio")).toBe("Zipper Carnival Ride Rental in Ohio");
    expect(rideListingTitle("Kiddie Car Ride", "Ohio")).toBe("Kiddie Car Ride Rental in Ohio");
    expect(rideListingTitle("Zipper", null)).toBe("Zipper Carnival Ride Rental");
  });

  it("fit search results for nearly every listing, with far fewer repeats than the ride name alone", () => {
    const titles = RIDES.map((r) => rideListingTitle(r.title, stateByCode(r.homeState!)?.name ?? null));
    expect(titles.filter((t) => t.length > 60).length / titles.length).toBeLessThan(0.01);
    expect(new Set(titles).size).toBeGreaterThan(new Set(RIDES.map((r) => r.title)).size * 1.5);
  });
});
