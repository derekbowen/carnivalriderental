/** The home page (founder, 2027-01-01, "Redo the home page"): what it offers is real, counted and mixed. */
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { NAMED_RIDES, nearbyMix, SEARCH_CHOICES } from "@/lib/home";
import { isRideClass } from "@/lib/catalog/operator-search";
import { operatorKey, RIDES, rideTypeFor } from "@/lib/inventory";
import { PARTY_TYPES, partyType } from "@/lib/party";
import { typePhoto } from "@/lib/party/photos";
import { paths } from "@/lib/seo/routes";

const LA = { lat: 34, lng: -118.2 };

describe("home page", () => {
  it("rides go by the names people use, Ferris wheels first, each with a photo of its own and a counted number", () => {
    expect(NAMED_RIDES[0]).toMatchObject({ label: "Ferris wheels", href: paths.category("ferris-wheels") });
    expect(NAMED_RIDES.map((r) => r.label).join()).not.toMatch(/spectacular|major|other attraction/i);
    for (const r of NAMED_RIDES) {
      expect(r.count, r.label).toBeGreaterThan(10);
      expect(fs.existsSync(`public${r.photo.src}`), r.label).toBe(true);
    }
    expect(new Set(NAMED_RIDES.map((r) => r.photo.src)).size).toBe(NAMED_RIDES.length);
    expect(NAMED_RIDES.find((r) => r.label === "Giant slides")!.count).toBe(RIDES.filter((r) => r.rideType === "giant-slide").length);
  });

  it("every choice in the search box is one the search page knows, and none is there twice", () => {
    const values = SEARCH_CHOICES.flatMap((g) => g.options.map((o) => o.value));
    expect(new Set(values).size).toBe(values.length);
    for (const v of values) expect(!!rideTypeFor(v) || isRideClass(v) || !!partyType(v), v).toBe(true);
  });

  it("rides near you: different companies and different kinds, nearest first, with a photo", () => {
    const cards = nearbyMix(LA, 8);
    expect(cards).toHaveLength(8);
    expect(new Set(cards.map((c) => operatorKey(c.id))).size).toBe(8);
    const ride = (id: string) => RIDES.find((r) => r.id === id)!;
    expect(new Set(cards.map((c) => ride(c.id).rideType ?? c.title)).size).toBe(8);
    expect(cards.every((c) => c.photo)).toBe(true);
    expect(cards.map((c) => c.miles!)).toEqual(cards.map((c) => c.miles!).sort((a, b) => a - b));
    // Nothing that tells which company it is.
    for (const c of cards) expect(JSON.stringify(c)).not.toContain(operatorKey(c.id));
  });

  it("one company never fills the row while others are a day's drive away (Council Bluffs showed eight rides from one, 226 miles off)", () => {
    for (const at of [{ lat: 41.26, lng: -95.86 }, { lat: 40.76, lng: -111.89 }, { lat: 47.6, lng: -122.33 }, { lat: 46.88, lng: -96.79 }]) {
      const keys = nearbyMix(at, 8).map((c) => operatorKey(c.id));
      expect(keys).toHaveLength(8);
      for (const k of keys) expect(keys.filter((x) => x === k).length, JSON.stringify(at)).toBeLessThanOrEqual(2);
    }
  });

  it("where one company is the only one around, its rides fill the row instead of rides an ocean away", () => {
    const cards = nearbyMix({ lat: 21.3, lng: -157.8 }, 8);
    expect(cards).toHaveLength(8);
    expect(cards.every((c) => c.homeState === "HI")).toBe(true);
  });

  it("the six party kinds on the home page each show their own kind of thing", () => {
    const photos = PARTY_TYPES.slice(0, 6).map((t) => typePhoto(t.id));
    expect(photos.map((p) => p.match)).not.toContain("scene");
    expect(new Set(photos.map((p) => p.src)).size).toBe(6);
  });
});
