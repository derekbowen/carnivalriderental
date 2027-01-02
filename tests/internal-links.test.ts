import { describe, expect, it, vi } from "vitest";
import { categoryPageById } from "@/lib/content/category-pages";
import { CITIES, cityBySlugs, countNear, inventoryRoutes, isKeptPage, linkedNearbyCities, linkedRideCities, moreInState, PSEO_INVENTORY, rideCitiesShowing, RIDES, rideHome, ridesNear } from "@/lib/inventory";
import { partyCategory } from "@/lib/party/categories";
import { rideHub } from "@/lib/seo/ride-hub";
import { directoryForState, directoryStates } from "@/lib/seo/directory";
import { stateBySlug, US_STATES } from "@/lib/taxonomy";

const key = (c: { state: string; slug: string }) => `${c.state}/${c.slug}`;

const cityPath = (c: { stateSlug: string; slug: string }) => `/${c.stateSlug}/${c.slug}`;
const slugged = (c: (typeof CITIES)[number]) => cityBySlugs(US_STATES.find((s) => s.code === c.state)!.slug, c.slug)!;

describe("internal links are bidirectional", () => {
  const kept = CITIES.map(slugged).filter((c) => isKeptPage(cityPath(c)));
  it("nearby-city links between the pages we keep: every city listed links back", () => {
    expect(kept.length).toBeGreaterThan(300);
    for (const c of kept) {
      const near = linkedNearbyCities(c);
      expect(near.length, key(c)).toBeGreaterThanOrEqual(12);
      for (const n of near) {
        expect(isKeptPage(cityPath(n)), `${key(c)} → ${key(n)} is a near copy`).toBe(true);
        expect(linkedNearbyCities(n).map(key), `${key(n)} → ${key(c)}`).toContain(key(c));
      }
    }
  });
  it("same-ride nearby links: every page listed links back, and only to pages that exist and are kept", () => {
    for (const t of ["ferris-wheel", "carousel", "kiddie-train"]) {
      const pages = CITIES.map(slugged).filter((c) => countNear(c, t) >= PSEO_INVENTORY.rideCityMinRides);
      const keptRide = pages.filter((c) => isKeptPage(`${cityPath(c)}/${t}`));
      expect(keptRide.length).toBeGreaterThan(5);
      for (const c of keptRide) {
        for (const n of linkedRideCities(c, t)) {
          expect(countNear(n, t)).toBeGreaterThanOrEqual(PSEO_INVENTORY.rideCityMinRides);
          expect(isKeptPage(`${cityPath(n)}/${t}`)).toBe(true);
          expect(linkedRideCities(n, t).map(key)).toContain(key(c));
        }
      }
    }
  }, 30_000);
  it("while near copies are held back, kept pages link only to kept pages and a near copy still shows its visitors other cities", async () => {
    vi.resetModules();
    (await import("@/lib/inventory/pilot")).TRIM_NEAR_COPIES.enabled = true;
    const inv = await import("@/lib/inventory");
    const pages = CITIES.map(slugged).filter((c) => countNear(c) >= PSEO_INVENTORY.cityMinRides);
    const copy = pages.find((c) => !inv.isKeptPage(cityPath(c)))!;
    expect(inv.linkedNearbyCities(copy).length).toBeGreaterThanOrEqual(12);
    for (const c of pages.filter((x) => inv.isKeptPage(cityPath(x)))) for (const n of inv.linkedNearbyCities(c)) expect(inv.isKeptPage(cityPath(n)), `${key(c)} → ${key(n)}`).toBe(true);
    vi.resetModules();
  });
  it("lists stay small (at most 40)", () => {
    expect(Math.max(...CITIES.map((c) => linkedNearbyCities(c).length))).toBeLessThanOrEqual(40);
  });
});

describe("ride pages", () => {
  it("every ride is linked from at least 8 other ride pages of its state, or from all of them", () => {
    const inbound = new Map<string, number>();
    const inState = new Map<string, number>();
    for (const r of RIDES) inState.set(r.homeState!, (inState.get(r.homeState!) ?? 0) + 1);
    for (const r of RIDES) for (const x of moreInState(r)) {
      expect(x.homeState).toBe(r.homeState);
      expect(x.id).not.toBe(r.id);
      inbound.set(x.id, (inbound.get(x.id) ?? 0) + 1);
    }
    for (const r of RIDES) expect(inbound.get(r.id) ?? 0, r.id).toBe(Math.min(8, inState.get(r.homeState!)! - 1));
  });
  it("every ride links up to the page for its kind", () => {
    const hubs = new Set(RIDES.map((r) => rideHub(r).href));
    for (const id of ["ferris-wheels", "carousels", "swing-rides", "thrill-rides", "kiddie-rides", "family-rides"]) expect(hubs).toContain(`/categories/${id}`);
    for (const h of hubs) expect(h === "/rides" || !!(categoryPageById(h.split("/")[2]) ?? partyCategory(h.split("/")[2])), h).toBe(true);
    expect(rideHub({ rideType: "ferris-wheel" })).toEqual({ href: "/categories/ferris-wheels", label: "Ferris wheel rentals" });
    expect(rideHub({ rideType: null, rideClass: "other" }).href).toBe("/rides");
  });
  it("names only ride + city pages that show the ride and are kept", () => {
    for (const r of RIDES.filter((_, i) => i % 41 === 0)) {
      for (const c of rideCitiesShowing(r)) {
        expect(isKeptPage(`${cityPath(c)}/${r.rideType}`)).toBe(true);
        expect(ridesNear(c.lat, c.lng).some((x) => x.id === r.id), `${r.id} near ${key(c)}`).toBe(true);
      }
    }
  });
});

describe("site directory", () => {
  const existing = new Set(inventoryRoutes().map((r) => r.path));
  it("covers every state and every city, and links only real pages", () => {
    expect(directoryStates()).toHaveLength(51);
    expect(directoryStates().reduce((n, s) => n + directoryForState(s.state).cities.length, 0)).toBe(CITIES.length);
    for (const s of ["ohio", "california", "alaska"]) {
      const { cities } = directoryForState(stateBySlug(s)!);
      for (const c of cities) {
        expect(existing.has(c.href), c.href).toBe(true);
        for (const t of c.rideTypes) expect(existing.has(t.href), t.href).toBe(true);
      }
    }
  });
  it("lists every ride listing exactly once across all states", () => {
    const all = directoryStates().flatMap((s) => directoryForState(s.state).rides.map((r) => r.href));
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBe(RIDES.filter((r) => r.homeState).length);
  });
});

describe("listing placement (breadcrumbs and back links)", () => {
  it("places a ride in its home state, at a city page that exists", () => {
    const existing = new Set(inventoryRoutes().map((r) => r.path));
    for (const r of RIDES.filter((_, i) => i % 97 === 0)) {
      const h = rideHome(r);
      if (!h) continue;
      expect(h.state.code).toBe(r.homeState);
      if (h.city) expect(existing.has(`/${h.city.stateSlug}/${h.city.slug}`)).toBe(true);
      if (h.rideCityPath) {
        expect(existing.has(h.rideCityPath)).toBe(true);
        expect(isKeptPage(h.rideCityPath)).toBe(true);
        expect(h.rideCityPath).toBe(`${cityPath(h.city!)}/${r.rideType}`);
        expect(ridesNear(h.city!.lat, h.city!.lng).some((x) => x.id === r.id)).toBe(true);
      } else if (r.rideType) expect(rideCitiesShowing(r, 99).filter((c) => c.state === r.homeState && isKeptPage(cityPath(c)))).toEqual([]);
    }
    expect(cityBySlugs("ohio", "columbus")).not.toBeNull();
  });
});
