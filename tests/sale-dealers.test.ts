/** The other websites the for-sale side reads: made-up pages in each one's shape. Only name, price, year and link come out. */
import { describe, expect, it } from "vitest";
import { cleanTitle } from "@/lib/sale/titles";
import { amusementRides, DEALERS, meijer, parseAmusementRides, parseDealerCards, parseIntermark, parseIrm, parseMeijer, parseRideExpo, parseRidesUsa, parseRideTrader, rides4u, wisdomRides } from "@/lib/sale/dealers";
import { numberFor } from "@/lib/sale/read";
import { SOURCES } from "@/lib/sale/scan";

const card = (n: number, title: string, rest = "") => `<div class="rs-item"><a href="/equipment/view/${n}"><img src="/img/${n}.jpg"></a><h2 class="t">${title}</h2><p># ${n} 1989 Tivoli</p>${rest}<a href="tel:6145550142">614 555 0142</a></div>`;

describe("each dealer's list", () => {
  it("Rides 4-U and Wisdom: number, year and price; sold ones only count towards the page", () => {
    const { ads, blocks } = parseDealerCards(card(11, "Orbiter", "<b>$45,000</b>") + card(12, "Tilt SOLD") + card(13, "Zipper (price cut)"), "https://rides4u.com", "carnival-rides");
    expect(blocks).toBe(3);
    expect(ads).toEqual([
      { ref: "11", url: "https://rides4u.com/equipment/view/11", title: "1989 Orbiter", section: "carnival-rides", priceCents: 4_500_000, postedOn: null },
      { ref: "13", url: "https://rides4u.com/equipment/view/13", title: "1989 Zipper", section: "carnival-rides", priceCents: null, postedOn: null },
    ]);
    expect(parseDealerCards(card(14, "Balloon Race"), "https://rides4u.com", "kiddie-rides", true).ads[0].title).toBe("Balloon Race (new)");
  });
  it("Rides USA: the section comes from its own class", () => {
    const row = (n: number, name: string, cls: string, status: string) => `<div class="ridelist-container"><a href="/equipment/view/${n}">x</a><div class="ridelist-name">${name}</div><div class="ridelist-class">${cls}</div><div class="ridelist-status">${status}</div></div>`;
    expect(parseRidesUsa(row(1, "Dizzy Dragon", "Kiddie Rides", "Call for price") + row(2, "Zipper", "Major Rides", "SOLD")).ads).toEqual([{ ref: "1", url: "https://ridesusa.com/equipment/view/1", title: "Dizzy Dragon", section: "kiddie-rides", priceCents: null, postedOn: null }]);
  });
  it("IRM: products, not manuals or services", () => {
    const li = (tags: string, slug: string, name: string) => `<li class="product ${tags}"><a href="https://irmrides.com/product/${slug}/"><h2 class="woocommerce-loop-product__title">${name}</h2></a></li>`;
    expect(parseIrm(li("post-9 product_cat-rides product_tag-kiddie", "teacups", "Teacups") + li("post-10 product_cat-rides", "manual", "Zipper Manual") + li("post-11 product_cat-rides outofstock", "gone", "Gone")).map((a) => [a.ref, a.title, a.section])).toEqual([["9", "Teacups", "kiddie-rides"]]);
  });
  it("Intermark: the stock code decides the section and is dropped", () => {
    expect(parseIntermark(`<a href="https://intermarkridegroup.com/mini-jet/">Mini Jet KD1234</a><a href="https://intermarkridegroup.com/about/">About us</a>`)).toEqual([{ ref: numberFor("mini-jet"), url: "https://intermarkridegroup.com/mini-jet/", title: "Mini Jet", section: "kiddie-rides", priceCents: null, postedOn: null }]);
  });
  it("Ride-Trader: year and dollars; sold ones left out", () => {
    const a = (n: number, status: string) => `<article class="rt-card post-${n} ride_type-thrill-rides" data-status="${status}"><h3 class="rt-card__title"> <a href="https://ride-trader.com/listings/booster-${n}/">Booster</a></h3><p class="rt-card__price">$120,000</p><dl><dt>Year</dt><dd>2004</dd></dl></article>`;
    expect(parseRideTrader(a(5, "available") + a(6, "sold")).map((x) => [x.ref, x.title, x.section, x.priceCents])).toEqual([["5", "2004 Booster", "thrill-rides", 12_000_000]]);
  });
  it("Ride Expo: the maker stays, the seller's name goes", () => {
    const json = { "@type": "ItemList", itemListElement: [["SBF Rides - Baby Swing", "a"], ["Bumper Cars - Someone S.L.", "b"], ["Wanted: slide", "c"]].map(([name, s]) => ({ name, url: `https://www.ride-expo.com/marketplace/${s}` })) };
    expect(parseRideExpo(`<script type="application/ld+json">${JSON.stringify(json)}</script><script type="application/ld+json">broken</script>`).map((a) => a.title)).toEqual(["SBF Rides - Baby Swing", "Bumper Cars"]);
  });
  it("Martin Meijer and Amusement-Rides.com", () => {
    expect(parseMeijer(`<a href="https://usedamusement-rides.com/ridesforsale/spin-tunnel/" title="Used ride for sale: Spin tunnel">`).map((a) => a.title)).toEqual(["Spin tunnel"]);
    expect(parseAmusementRides(`<a class="c" href="/product/Break-Dance"><h2>Break Dance</h2></a><a class="c" href="/product/x"><span>Sold</span><h2>Gone</h2></a>`).map((a) => [a.ref, a.title])).toEqual([[numberFor("Break-Dance"), "Break Dance"]]);
  });
});

describe("all sources together", () => {
  it("ad ids can't clash and fit the address", () => {
    expect(new Set(SOURCES.map((s) => s.prefix)).size).toBe(SOURCES.length);
    expect(new Set(SOURCES.map((s) => s.id)).size).toBe(SOURCES.length);
    for (const s of SOURCES) expect(s.prefix).toMatch(/^[a-z]$/);
    for (const t of ["a", "spin-tunnel", "x".repeat(200)]) expect(numberFor(t)).toMatch(/^\d{1,12}$/);
  });
  it("every page of a list is asked for once, and a long list goes to the next page", async () => {
    const seen: string[] = [];
    const ads = await rides4u.read(async (url) => {
      seen.push(url);
      return url.endsWith("/used/all/all/name/ASC/100/1") ? Array.from({ length: 100 }, (_, i) => card(1000 + i, `Slide ${i}`)).join("") : url.endsWith("/used/all/games/name/ASC/100/1") ? card(1000, "Slide 0") : "";
    });
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen).toContain("https://rides4u.com/equipment/used/all/all/name/ASC/100/2");
    expect(ads).toHaveLength(100);
    expect(ads.find((a) => a.ref === "1000")!.section).toBe("games"); // its first list
  });
  it("one failed page fails the whole read, so no half list ends ads", async () => {
    for (const s of DEALERS) await expect(s.read(async () => Promise.reject(new Error("HTTP 500"))), s.id).rejects.toThrow("HTTP 500");
    expect([wisdomRides, meijer, amusementRides].every((s) => DEALERS.includes(s))).toBe(true);
  });
  it("a title never carries a phone number or a web address", () => {
    for (const t of parseDealerCards(card(1, "Slide call 614-555-0142"), "https://rides4u.com", "carnival-rides").ads) expect(cleanTitle(t.title) ?? "").not.toMatch(/555/);
  });
});
