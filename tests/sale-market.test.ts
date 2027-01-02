/** Going rates and badges: every one rests on ads we list, and says which. Photos: a real one of the same kind, never of the item itself. */
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { allKinds } from "@/lib/explain";
import { artFor, artOf } from "@/lib/sale/art";
import { badges, goingRate, othersLike, ratesByKind, sectionRate } from "@/lib/sale/market";
import type { SaleListing } from "@/lib/sale/types";

const NOW = Date.UTC(2027, 0, 10);
let n = 0;
const ad = (title: string, dollars: number | null, more: Partial<SaleListing> = {}): SaleListing => ({ id: `u${++n}`, source: "usedrides", url: "https://usedrides.com/rides/1", title, section: "carnival-rides", priceCents: dollars === null ? null : dollars * 100, postedOn: "2026-08-01", firstSeenAt: "2026-12-31T00:00:00Z", lastSeenAt: "2026-12-31T00:00:00Z", endedAt: null, ...more });
const ids = (l: SaleListing, ads: SaleListing[]) => badges(l, ads, NOW).map((b) => b.id);

describe("the going rate", () => {
  const ads = [20000, 30000, 40000, 50000, 60000, 70000].map((p) => ad("Chance carousel", p));
  it("is the middle half of the others' prices, and needs five of them", () => {
    expect(goingRate(ads[0], ads)).toMatchObject({ of: "carousels", prices: 5, lowCents: 4_000_000, middleCents: 5_000_000, highCents: 6_000_000, below: 0, above: 5 });
    expect(goingRate(ads[0], ads.slice(0, 5))).toBeNull();
    // An ad without a price still gets it, and so does one that has ended.
    const ask = ad("Carousel", null);
    expect(goingRate(ask, [...ads, ask])).toMatchObject({ prices: 6, below: null });
    expect(goingRate(ad("Carousel", 40000, { endedAt: "2027-01-01T00:00:00Z" }), ads)).toMatchObject({ prices: 6 });
  });
  it("leaves out placeholder prices and things we can't name", () => {
    const joke = ad("Carousel", 1234);
    expect(goingRate(joke, [...ads, joke])).toMatchObject({ prices: 6, below: null });
    expect(goingRate(ad("Moby Dick", 5000), ads)).toBeNull();
    expect(ratesByKind(ads, ads)).toEqual([expect.objectContaining({ id: "carousel", prices: 6 })]);
  });
  it("comes with how many others are out there, priced or not, and where most of them are", () => {
    const ask = ad("Carousel", null, { section: "kiddie-rides" }), all = [...ads, ask];
    expect(othersLike(ads[0], all)).toBe(6);
    expect(othersLike(ad("Carousel", 1, { endedAt: "2027-01-01T00:00:00Z" }), all)).toBe(7);
    expect(othersLike(ad("Moby Dick", 5000), all)).toBeNull();
    expect(ratesByKind([ask], all)).toEqual([expect.objectContaining({ ads: 7, prices: 6, section: "kiddie-rides" })]);
    expect(ratesByKind(all, all)[0].section).toBe("carnival-rides");
  });
  it("of a whole section needs enough prices too", () => {
    expect(sectionRate(ads)).toMatchObject({ lowCents: 3_300_000, highCents: 5_800_000 });
    expect(sectionRate(ads.slice(0, 5))).toBeNull();
  });
});

describe("badges", () => {
  const ads = [20000, 30000, 40000, 50000, 60000, 70000, 80000, 90000, 100000].map((p) => ad("Carousel", p));
  it("say cheap, middling or dear only against the others", () => {
    expect(ids(ads[0], ads)).toEqual(["worth-a-call", "more-out-there"]);
    expect(ids(ads[4], ads)).toEqual(["middle", "more-out-there"]);
    expect(ids(ads[8], ads)).toEqual(["not-best", "more-out-there"]);
    expect(badges(ads[8], ads, NOW)[0].why).toContain("8 of the 8 other carousels");
  });
  it("say new, old, common and rare", () => {
    const fresh = ad("Zipper", 5000, { postedOn: "2027-01-05" }), old = ad("Gravitron", null, { postedOn: "2024-03-02" });
    expect(ids(fresh, [...ads, fresh])).toEqual(["just-listed", "only-one"]);
    expect(ids(old, [...ads, old])).toEqual(["been-a-while", "only-one"]);
    expect(badges(old, [old], NOW)[0].why).toContain("March 2024");
  });
  it("say nothing about an ended ad, and never call one a bargain or a fair price", () => {
    expect(ids(ad("Carousel", 1000, { endedAt: "2027-01-01T00:00:00Z" }), ads)).toEqual([]);
    for (const l of ads) for (const b of badges(l, ads, NOW)) expect(`${b.label} ${b.why}`).not.toMatch(/bargain|fair price|great deal|overpriced|rip.?off|scam/i);
  });
});

describe("photos on ads", () => {
  it("every kind has one, and most have one of their own kind", () => {
    for (const k of allKinds()) expect(fs.existsSync(`public${artFor(k.id, k.name).src}`), k.id).toBe(true);
    const own = allKinds().filter((k) => artFor(k.id, k.name).match !== "midway").length;
    expect(own / allKinds().length).toBeGreaterThan(0.5);
  });
  it("an ad we can't name gets the midway, not a guess", () => {
    expect(artOf({ title: "Moby Dick", section: "carnival-rides" }).match).toBe("midway");
    expect(artOf({ title: "Concession sink", section: "food-stands" })).toMatchObject({ match: "midway", src: expect.stringContaining("/food-stand-") });
    // What the photo review of 2026-12-31 found: these showed another kind of ride under "same kind".
    const of = (title: string, section = "carnival-rides") => { const a = artOf({ title, section }); return `${a.match} ${a.src}`; };
    expect(of("Looping Star - Schwarzkopf")).toMatch(/^alike \/photos\/coaster-/);
    expect(of("Philadelphia Toboggan Coasters")).toMatch(/^same \/photos\/wooden-coaster-/);
    expect(of("Jet Star 2 - Schwarzkopf")).toMatch(/^same \/photos\/coaster-/);
    expect(of("Scrambler - Eli")).toMatch(/^same \/photos\/scrambler-/);
    expect(of("Power surge")).toMatch(/^same \/photos\/spin-out-/);
    expect(of("Adventureglass Pedal Boats")).toMatch(/^same \/photos\/swan-boats-/);
    for (const t of ["F34 Truss system", "Propane donut fryer", "Dole Whip F-34 Truss System"]) expect(of(t, "food-stands"), t).toMatch(/^midway/);
    expect(of("Granny Bugs", "kiddie-rides")).not.toContain("petting-zoo");
    const carousel = artOf({ title: "Chance carousel", section: "carnival-rides" });
    expect([carousel.match, carousel.src.startsWith("/photos/carousel-")]).toEqual(["same", true]);
  });
  it("an ad keeps its photo from day to day", () => {
    const l = { id: "u12", title: "Eli Bridge Ferris wheel", section: "carnival-rides" as const };
    expect(artOf(l)).toEqual(artOf({ ...l }));
  });
});
