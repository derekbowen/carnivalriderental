/** What a kind of ride rents for, and how many are listed (founder, 2027-01-02). */
import { describe, expect, it } from "vitest";
import { RIDES } from "@/lib/inventory";
import { rentGuide } from "@/lib/inventory/rent-guide";
import { costFor, costText } from "@/lib/pricing/published-prices";

const of = (rideType: string | null, rideClass: string | null) => { const g = rentGuide({ rideType, rideClass }); return g && `${g.many}: ${costText(g.cost)}`; };

describe("the rent guide", () => {
  it("gives the founder's range for the kind", () => {
    expect(of("ferris-wheel", "major")).toBe("Ferris wheels: $10,000 to $30,000");
    expect(of("zipper-style-ride", "major")).toBe("Zipper-style rides: $8,500 and up");
    expect(of(null, "kiddie")).toBe("kiddie rides: $1,100 to $6,000");
    expect(of("bumper-cars", "major")).toBe("bumper car rides: $2,500 to $7,000");
  });
  it("the children's version of a big ride goes for what kiddie rides go for", () => {
    expect(costFor("scrambler", "kiddie").id).toBe("kiddie");
    expect(costFor("scrambler", "major").id).toBe("big");
    expect(costFor("trackless-train", "kiddie").id).toBe("train");
  });
  it("says nothing when we can't tell the kind", () => {
    expect(rentGuide({ rideType: null, rideClass: "other" })).toBeNull();
    expect(rentGuide({ rideType: null, rideClass: null })).toBeNull();
  });
  it("counts listings and the companies behind them, so nearly every ride has one", () => {
    const g = rentGuide({ rideType: "ferris-wheel", rideClass: "major" })!;
    expect(g.listed).toBeGreaterThan(100);
    expect(g.companies).toBeLessThanOrEqual(g.listed);
    expect(RIDES.filter((r) => rentGuide(r)).length / RIDES.length).toBeGreaterThan(0.9);
  });
});
