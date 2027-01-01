import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { CITIES, cityBySlugs, cityStats, inventoryCityGate, inventoryRideCityGate, PSEO_INVENTORY, RIDES, ridesNear, rideTypeFor, toCard } from "@/lib/inventory";
import { publicRideTextSafe } from "@/lib/catalog/ride-description";

describe("inventory snapshot", () => {
  it("holds no operator identity (only privacy-approved optional ride descriptions)", () => {
    const raw = fs.readFileSync("src/lib/inventory/rides.json", "utf8");
    const keys = new Set(RIDES.flatMap((r) => Object.keys(r)));
    for (const k of ["companyName", "companyId", "companyCity", "website", "email", "author"]) expect(keys.has(k)).toBe(false);
    for (const r of RIDES) if (r.description != null) expect(publicRideTextSafe(r.description)).toBe(true);
    expect(raw).not.toMatch(/https?:\/\/(?!sharetribe\.imgix\.net)/);
    expect(raw).not.toMatch(/@[\w-]+\.(com|net|org|us)/);
  });
  it("never shows a maximum height as the minimum", () => {
    for (const r of RIDES) {
      const fact = (label: string) => r.facts.find((f) => f.label === label)?.value ?? "";
      const min = fact("Minimum rider height").split(" ")[0];
      if (min) expect(fact("Rider rules"), r.title).not.toMatch(new RegExp(`^(Child must be at least 2 years old to ride )?${min}" max|^[^.;]*between \\d+ and ${min} inches tall`, "i"));
    }
  });

  it("cities are real Census places with coordinates", () => {
    expect(CITIES.length).toBeGreaterThan(1500);
    const austin = cityBySlugs("texas", "austin")!;
    expect(austin).toMatchObject({ name: "Austin", stateAbbr: "TX" });
    expect(Math.round(austin.lat)).toBe(30);
    expect(cityBySlugs("missouri", "kansas-city")?.name).toBe("Kansas City");
    expect(cityBySlugs("texas", "nowhere")).toBeNull();
  });
});

describe("pages are computed from real supply", () => {
  const c = cityBySlugs("ohio", "columbus")!;
  it("nearest first, within the radius", () => {
    const near = ridesNear(c.lat, c.lng);
    expect(near.length).toBeGreaterThan(0);
    expect(near.every((r, i) => r.miles <= PSEO_INVENTORY.radiusMiles && (i === 0 || r.miles >= near[i - 1].miles))).toBe(true);
    expect(cityStats(c).total).toBe(near.length);
  });
  it("cards carry no identity and never a $0 price", () => {
    const card = toCard(ridesNear(c.lat, c.lng)[0]);
    expect(Object.keys(card)).not.toContain("company");
    expect(card.price).toBeNull(); // snapshot holds no operator-approved rate
  });
  it("nothing is indexable with indexing off", () => {
    expect(inventoryCityGate(c).indexable).toBe(false);
    expect(inventoryCityGate(c).reasons.join(" ")).toMatch(/public indexing disabled/);
    expect(inventoryRideCityGate(c, "ferris-wheel").indexable).toBe(false);
    expect(rideTypeFor("ferris-wheel")?.name).toBe("Ferris wheel");
  });
});
