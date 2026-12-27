import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ipLocation, milesBetween, parseNear, PER_PAGE, rideFacts } from "@/lib/catalog/operator-search";
import { operatorKeyFor, RIDES } from "@/lib/inventory";
import { rideClassShowcase, rideDetail, searchRides } from "@/lib/inventory/listings";
import { paths } from "@/lib/seo/routes";

const austin = { lat: 30.27, lng: -97.74 };

describe("ride search (committed snapshot, no live catalog)", () => {
  it("lists rides nearest first, a page at a time, without repeats", () => {
    const one = searchRides({ origin: austin });
    const two = searchRides({ origin: austin, page: 2 });
    expect(one.cards).toHaveLength(PER_PAGE);
    expect(one.totalItems).toBeGreaterThan(4000);
    expect(one.totalPages).toBe(Math.ceil(one.totalItems / PER_PAGE));
    const miles = [...one.cards, ...two.cards].map((c) => c.miles!);
    expect(miles).toEqual([...miles].sort((a, b) => a - b));
    expect(new Set([...one.cards, ...two.cards].map((c) => c.id)).size).toBe(PER_PAGE * 2);
  });

  it("filters by ride class, and out-of-range pages stay in range", () => {
    const family = searchRides({ origin: austin, rideClass: "family", page: 9999 });
    expect(family.page).toBe(family.totalPages);
    expect(family.cards.length).toBeGreaterThan(0);
    expect(family.cards.every((c) => c.rideClass === "family")).toBe(true);
    expect(searchRides({ origin: austin, rideClass: "nope", page: -3 }).page).toBe(1);
  });

  it("cards and details show no price and no operator identity", () => {
    const id = RIDES.find((r) => r.photo)!.id;
    const d = rideDetail(id)!;
    expect(d.price).toBeNull();
    expect(d.photos).toHaveLength(1);
    const key = operatorKeyFor(id)!;
    expect(key).toMatch(/^[0-9a-f]{12}$/);
    expect(JSON.stringify([d, searchRides({ origin: austin })])).not.toContain(key);
    for (const k of ["operator", "operatorId", "operatorKey", "companyName", "author", "lat", "lng"]) expect(Object.keys(d)).not.toContain(k);
    expect(rideDetail("00000000-0000-0000-0000-000000000000")).toBeNull();
  });

  it("the homepage showcase counts real rides with a real photo each", () => {
    const show = rideClassShowcase();
    expect(show.length).toBeGreaterThan(2);
    for (const c of show) {
      expect(c.count).toBe(RIDES.filter((r) => r.rideClass === c.id).length);
      expect(fs.existsSync(path.join("public", c.photo!.src))).toBe(true);
    }
  });

  it("detail facts: approved public fields only", () => {
    const f = rideFacts({ manufacturer: "Chance", minRiderHeightIn: 42, footprintLengthFt: 50, footprintWidthFt: 40, serviceStates: ["tx", "ok"], companyName: "Alamo", description: "x" });
    expect(f.map((x) => x.label)).toEqual(["Manufacturer", "Minimum rider height", "Space needed (operator's figure)", "States served"]);
    expect(JSON.stringify(f)).not.toMatch(/Alamo/);
  });
});

describe("visitor location", () => {
  it("parses ?near and rejects junk", () => {
    expect(parseNear("30.27,-97.74")).toEqual({ lat: 30.27, lng: -97.74 });
    expect(parseNear("91,0")).toBeNull();
    expect(parseNear("x")).toBeNull();
  });

  it("uses Vercel IP headers for US visitors only", () => {
    const h = (m: Record<string, string>) => ({ get: (k: string) => m[k] ?? null });
    expect(ipLocation(h({ "x-vercel-ip-country": "US", "x-vercel-ip-latitude": "41.5", "x-vercel-ip-longitude": "-81.7", "x-vercel-ip-city": "Cleveland", "x-vercel-ip-country-region": "OH" }))).toMatchObject({ label: "Cleveland, OH" });
    expect(ipLocation(h({ "x-vercel-ip-country": "CA", "x-vercel-ip-latitude": "43.6", "x-vercel-ip-longitude": "-79.4" }))).toBeNull();
  });

  it("distance is sane", () => {
    expect(Math.round(milesBetween({ lat: 40.71, lng: -74.0 }, { lat: 34.05, lng: -118.24 }))).toBeGreaterThan(2400);
  });
});

describe("routes", () => {
  it("builds search and request-ride URLs", () => {
    expect(paths.search()).toBe("/s");
    expect(paths.search({ rideClass: "family", page: 2 })).toBe("/s?class=family&page=2");
    expect(paths.connectListing("6ac255a8-e335-44cc-93e0-5e60a95b017c")).toBe("/connect?listing=6ac255a8-e335-44cc-93e0-5e60a95b017c");
    expect(paths.rideListing("6ac255a8-e335-44cc-93e0-5e60a95b017c")).toBe("/s/6ac255a8-e335-44cc-93e0-5e60a95b017c");
    expect(() => paths.connectListing("../x")).toThrow();
  });
});
