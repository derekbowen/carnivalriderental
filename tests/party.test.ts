import fs from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { contactsOf, fixtureSource, type OperatorSource } from "@/lib/access/contacts";
import { fallbackSpecs, nearestMiles } from "@/lib/access/fallback";
import { geocode, matchOperators, memoryContactCache } from "@/lib/access/matching";
import { resolveCriteria } from "@/lib/access/pricing";
import { whatToSettle } from "@/lib/access/qualify";
import { isRentalType, matchRadius, PARTY_TYPES, partyNear, partyType, statesOf, typesInCategory } from "@/lib/party";
import { PARTY_CATEGORIES } from "@/lib/party/categories";
import { PARTY_NAMES, partyArt } from "@/lib/party/names";
import { packItems, readRows, type SheetRow } from "@/lib/party/pack";
import OPERATORS from "@/lib/party/operators.json";
import { PARTY_FLOORS, partyRoutes } from "@/lib/party/routes";
import { allItemIds, itemOperator, partyItem, stateCards, storeReady, typeCards } from "@/lib/party/store";
import { costFor, NO_PRICES } from "@/lib/pricing/published-prices";
import { categoryPageById } from "@/lib/content/category-pages";
import { paths } from "@/lib/seo/routes";
import { sitemapRoutes } from "@/lib/seo/sitemap-routes";
import { US_STATES } from "@/lib/taxonomy";

/** Party rentals from the founder's sheet (docs/PARTY_RENTALS.md). Made-up rows only: the sheet itself is private. */
const PRIVATE: SheetRow = {
  company_id: "C-77", company_name: "Zanzibar Bouncers LLC", location_name: "Zanzibar Main Yard", city: "Plano", zip_code: "75023",
  business_address: "9912 Secret Lane", service_area: "Dallas metro", latitude: "33.0198", longitude: "-96.6989", business_phone: "972-555-0188",
  company_website: "https://zanzibar-bouncers.example", original_product_name: "Zanzibar's Own Castle", original_product_url: "https://zanzibar-bouncers.example/castle",
  source_url: "https://zanzibar-bouncers.example/all", source_domain: "zanzibar-bouncers.example", primary_image_url: "https://cdn.example/castle.jpg",
  rental_price_usd: "18765", pricing_unit: "per blue moon", product_id: "P-4471", notes: "owner is grumpy",
};
const row = (over: SheetRow = {}): SheetRow => ({
  ...PRIVATE, page_url: "/rentals/bounce-houses/red-castle-texas", product_name: "Red Castle", state: "TX", directory_description: "A red castle to jump in.",
  party_rental_use_cases: "birthdays", seo_title: "Red Castle Rental in Texas", meta_description: "Rent a red castle.", h1_heading: "Red Castle rental in Texas",
  dimensions: "13 ft x 13 ft", power_requirements: null, ...over,
});

afterEach(() => vi.unstubAllEnvs());

describe("the sheet's private columns", () => {
  it("never reach what is stored, whatever they hold", () => {
    const stored = JSON.stringify(packItems(readRows([row(), row({ page_url: "/rentals/bounce-houses/blue-castle-texas", product_name: "Blue Castle" })], () => "0123456789ab")));
    for (const [column, value] of Object.entries(PRIVATE)) expect(stored, column).not.toContain(value!);
    expect(stored).toContain("Red Castle");
  });
  it("a fact the operator doesn't give is left out, not filled in", () => {
    const [item] = readRows([row()], () => "0123456789ab");
    expect(item.facts).toEqual([["Size", "13 ft x 13 ft"]]);
  });
  it("a row without an address, a state or a text stops the build", () => {
    for (const over of [{ page_url: "https://x.example/a" }, { state: "" }, { directory_description: null }] as SheetRow[]) expect(() => readRows([row(over)], () => "k")).toThrow("unusable row");
    expect(() => readRows([row(), row()], () => "k")).toThrow("share a page address");
  });
  it("the committed files hold wording, counts and opaque keys: no phone, email or website", () => {
    for (const f of ["src/lib/party/types.json", "src/lib/party/operators.json"]) {
      const text = fs.readFileSync(f, "utf8");
      expect(text, f).not.toMatch(/\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}|@[a-z]|https?:|www\.|\.com\b/i);
    }
    for (const o of OPERATORS) {
      expect(Object.keys(o).sort()).toEqual(["key", "lat", "lng", "state", "types"]);
      expect(o.key).toMatch(/^[0-9a-f]{12}$/);
      // About ten kilometres: a town, not a yard.
      if (o.lat !== null && o.lng !== null) for (const n of [o.lat, o.lng]) expect(Math.abs(n * 10 - Math.round(n * 10))).toBeLessThan(1e-6);
    }
    expect(fs.readFileSync(".gitignore", "utf8")).toContain("imports/party-rentals/");
  });
});

describe("the item store", () => {
  it("gives a page the item without the operator key", async () => {
    vi.stubEnv("APP_ENV", "development");
    const item = await partyItem("bounce-houses/sample-castle-bouncer-texas");
    expect(item?.name).toBe("Sample Castle Bouncer");
    expect(item).not.toHaveProperty("op");
    expect(JSON.stringify([item, await typeCards("bounce-houses"), await stateCards("bounce-houses", "tx")])).not.toMatch(/"[0-9a-f]{12}"/);
    expect((await itemOperator("bounce-houses/sample-castle-bouncer-texas"))?.key).toMatch(/^[0-9a-f]{12}$/);
    expect(await partyItem("bounce-houses/no-such-thing")).toBeNull();
    expect(await partyItem("../secret")).toBeNull();
  });
  it("on the live site a missing store is an error, not a page that says the item is gone", async () => {
    vi.stubEnv("APP_ENV", "production");
    expect(storeReady()).toBe(false);
    await expect(partyItem("bounce-houses/sample-castle-bouncer-texas")).rejects.toThrow("PARTY_ITEMS");
  });
  it("every item is linked from another one, and no item address is a state's", async () => {
    vi.stubEnv("APP_ENV", "development");
    const ids = await allItemIds();
    const linked = new Set((await Promise.all(ids.map((id) => partyItem(id)))).flatMap((i) => i!.similar.map((s) => s.id)));
    for (const id of ids) if (!id.startsWith("dunk-tanks/")) expect(linked, id).toContain(id);
    const states = new Set(US_STATES.map((s) => s.slug));
    for (const id of ids) expect(states).not.toContain(id.split("/")[1]);
  });
});

describe("kinds and pages", () => {
  it("every kind has a name, a category with a page, and states that add up", () => {
    for (const t of PARTY_TYPES) {
      expect(PARTY_NAMES[t.id], t.id).toBeTruthy();
      expect(PARTY_CATEGORIES.some((c) => c.id === t.category) || !!categoryPageById(t.category), `${t.id}: ${t.category}`).toBe(true);
      expect(statesOf(t).reduce((n, s) => n + s.items, 0), t.id).toBe(t.items);
      const art = partyArt(t.id);
      if (art) expect(fs.existsSync(`public${art}`), art).toBe(true);
    }
    for (const c of PARTY_CATEGORIES) {
      expect(typesInCategory(c.id).length, c.id).toBeGreaterThan(0);
      expect(categoryPageById(c.id), c.id).toBeFalsy();
    }
  });
  it("thin pages stay out of search engines, the rest are in the sitemap", () => {
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("PUBLIC_INDEXING", "true");
    const routes = partyRoutes();
    expect(new Set(routes.map((r) => r.path)).size).toBe(routes.length);
    const listed = new Set(sitemapRoutes({ records: [], rejected: [], fetchedAt: "", source: "live-catalog" }).filter((r) => r.gate.indexable).map((r) => r.path));
    for (const t of PARTY_TYPES) {
      expect(listed.has(paths.rentalType(t.id)), t.id).toBe(t.items >= PARTY_FLOORS.type);
      for (const s of statesOf(t)) expect(listed.has(paths.rental(`${t.id}/${s.slug}`)), `${t.id} ${s.slug}`).toBe(s.items >= PARTY_FLOORS.typeState);
    }
    expect(listed.has("/rentals")).toBe(true);
  });
  it("addresses are built from two plain words", () => {
    expect(paths.rental("bounce-houses/texas")).toBe("/rentals/bounce-houses/texas");
    expect(() => paths.rental("bounce-houses/texas/x")).toThrow();
    expect(() => paths.rental("bounce-houses")).toThrow();
  });
  it("a page made on the first visit is kept: both rental pages say how long", () => {
    for (const p of ["src/app/rentals/[type]/page.tsx", "src/app/rentals/[type]/[slug]/page.tsx"]) expect(fs.readFileSync(p, "utf8")).toMatch(/export const revalidate = \d{5,};[\s\S]*export function generateStaticParams/);
  });
});

describe("who to call for a party rental", () => {
  const source = fixtureSource();
  const placed = OPERATORS.find((o) => o.lat !== null && o.state === "tx" && "bounce-houses" in o.types)!;
  const at = { lat: placed.lat!, lng: placed.lng!, state: "TX" };
  const search = (over = {}, s: OperatorSource = source) => matchOperators({ ...at, rideType: "bounce-houses", ...over }, s, memoryContactCache());

  it("looks closer than for a carnival ride, and only for the kind that was asked", async () => {
    expect(matchRadius("bounce-houses")).toBe(50);
    expect(matchRadius("ferris-wheel")).toBe(200);
    expect(matchRadius(null)).toBe(200);
    const r = await search();
    expect(r.operators.map((o) => o.operatorId)).toContain(placed.key);
    for (const o of r.operators) {
      if (!o.stateOnly) expect(o.miles).toBeLessThanOrEqual(50);
      for (const l of o.listings) expect(l.rideType).toBe("bounce-houses");
    }
  });
  it("a search for a ride never brings up a bounce house company", async () => {
    const r = await matchOperators({ ...at, rideType: "ferris-wheel" }, source, memoryContactCache());
    for (const o of r.operators) expect(o.operatorId).not.toMatch(/^[0-9a-f]{12}$/);
    const any = await matchOperators({ ...at, rideType: null }, source, memoryContactCache());
    for (const o of any.operators) expect(o.operatorId).not.toMatch(/^[0-9a-f]{12}$/);
  });
  it("the company that lists the item comes first, also from further away, but not from across the country", async () => {
    vi.stubEnv("APP_ENV", "development");
    const id = "bounce-houses/sample-castle-bouncer-texas";
    const owner = (await itemOperator(id))!;
    const home = OPERATORS.find((o) => o.key === owner.key)!;
    // A hundred miles north of it.
    const near = await search({ lat: home.lat! + 1.45, lng: home.lng!, fromPath: paths.rental(id) });
    expect(near.operators[0]).toMatchObject({ operatorId: owner.key, asked: "Sample Castle Bouncer" });
    expect(near.operators[0].miles).toBeGreaterThan(50);
    expect((await search({ lat: home.lat! + 1.45, lng: home.lng! })).operators.map((o) => o.operatorId)).not.toContain(owner.key);
    const seattle = geocode("Seattle", "WA")!;
    expect((await search({ lat: seattle.lat, lng: seattle.lng, state: "WA", fromPath: paths.rental(id) })).operators.map((o) => o.operatorId)).not.toContain(owner.key);
  });
  it("a search still works when the item store is down", async () => {
    vi.stubEnv("APP_ENV", "production");
    const r = await search({ fromPath: paths.rental("bounce-houses/sample-castle-bouncer-texas") });
    expect(r.operators.length).toBeGreaterThan(0);
    expect(r.operators.some((o) => o.asked)).toBe(false);
  });
  it("a company we can only place in a state is offered in that state, without a distance", async () => {
    const vague = OPERATORS.find((o) => o.lat === null)!;
    const type = Object.keys(vague.types)[0];
    const middle = geocode("Nowhere Special", vague.state.toUpperCase())!;
    const here = partyNear({ lat: middle.lat, lng: middle.lng, state: vague.state }, type, 50).find((p) => p.operatorKey === vague.key);
    expect(here?.placed).toBe(false);
    expect(partyNear({ lat: middle.lat, lng: middle.lng, state: "ak" }, type, 5000).some((p) => p.operatorKey === vague.key)).toBe(false);
    expect(nearestMiles([{ miles: 12, stateOnly: true }])).toBeNull();
    expect(nearestMiles([{ miles: 12, stateOnly: true }, { miles: 40 }])).toBe(40);
  });
  it("a wider search is offered in smaller steps", () => {
    const radii = fallbackSpecs({ ...at, rideType: "bounce-houses", rideClass: null }).filter((s) => s.kind === "radius").map((s) => s.radiusMiles);
    expect(radii).toEqual([100, 200]);
  });
  it("test contacts exist for these companies", async () => {
    expect((await contactsOf(source, [placed.key])).get(placed.key)?.phone).toBeTruthy();
  });
});

describe("what it costs", () => {
  it("a kind nobody has checked says so instead of borrowing a carnival ride's price", () => {
    const cost = costFor("bounce-houses", null);
    expect(cost).toMatchObject({ companies: 0, noun: "a bounce house" });
    expect(NO_PRICES).not.toMatch(/\d/);
    expect(whatToSettle("no_budget", cost).text).toMatch(/^Decide what you can spend on a bounce house/);
  });
  it("kinds that are also in the checked list use it, and rides keep their own", () => {
    expect(costFor("mechanical-bulls", null).companies).toBeGreaterThan(0);
    expect(costFor("ferris-wheel", null).id).toBe("ferris-wheel");
    expect(resolveCriteria({ rideType: "bounce-houses", rideClass: null }).rideType).toBe("bounce-houses");
    expect(isRentalType("bounce-houses") && isRentalType("ferris-wheel")).toBe(true);
    expect(isRentalType("nonsense")).toBe(false);
    expect(partyType("nonsense")).toBeUndefined();
  });
});
