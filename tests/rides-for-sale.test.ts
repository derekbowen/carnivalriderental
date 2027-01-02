/** Rides for sale (founder decision 2026-12-31): its own section, a page per ad, a daily scan that never empties it. */
import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { memoryAccessDb, type AccessDb } from "@/lib/access/db";
import { SaleAdPage, SaleHome, SaleSectionPage, adMeta } from "@/components/sale/SalePages";
import { saleGate } from "@/lib/sale/gate";
import { TRIM_THIN_PAGES } from "@/lib/inventory/pilot";
import { saleRoutes } from "@/lib/sale/routes";
import { scanSource, scanState } from "@/lib/sale/scan";
import { SALE_SECTIONS, sectionById } from "@/lib/sale/sections";
import { listingById, listingPath, openListings } from "@/lib/sale/store";
import { cleanTitle, titleSlug } from "@/lib/sale/titles";
import { goingRate } from "@/lib/sale/market";
import { priceCents } from "@/lib/sale/read";
import { parseList, usedRides } from "@/lib/sale/usedrides";
import { paths } from "@/lib/seo/routes";

/** One ad as UsedRides' list page writes it, with things we must not take: a photo, views, the login note. */
const ad = (n: number, title: string, price: string, date = "12/24/2026") => `<div class="row ride-ticket">
  <a href="/rides/${n}"><img src="https://s3.amazonaws.com/usedrides-media/${n}.jpg" /></a>
  <h3><br> <a href="/rides/${n}">\n ${title}\n</a> </h3>
  <h4 class="header">Ad No.</h4> ${n} <h4 class="header">Ad Placed</h4>\n ${date}\n <h4 class="header">Views</h4> 676
  <h4 class="header">Price</h4> <h3 class="price">${price}</h3> Please <a href="/users/sign_in">Log in</a> to view contact details.</div>`;
const RIDES = [ad(101, "Eli Bridge Ferris Wheel", "$85,000"), ad(102, "ALLAN HERSCHELL CAROUSEL &amp; TRAILER", "$1,000"), ad(103, "Chance Carousel", "$150,000"), ad(104, "San Antonio Carousel", "$65,000"), ad(105, "Kiddie carousel", "Call For Price"), ad(106, "Small carousel", "$22,500")];
const page = (ads: string[], next = false) => `<html><body>${ads.join("\n")}${next ? '<a rel="next" href="/rides?page=2">Next</a>' : ""}</body></html>`;
const site = (rides: string[], status = 200) => {
  const seen: string[] = [];
  const f = (async (url: string | URL | Request) => {
    seen.push(String(url));
    if (status !== 200) return new Response("no", { status });
    const q = new URL(String(url)).searchParams;
    return new Response(q.get("type") === "Ride" ? (q.get("page") === "1" ? page(rides.slice(0, 3), true) : page(rides.slice(3))) : q.get("type") === "Game" ? page([ad(200, "Wanted: water race", "$1"), ad(201, "Water gun game trailer", "$12,000")]) : page([]));
  }) as typeof fetch;
  return { f, seen };
};
const send = vi.fn(async () => ({ sent: true, deliveredTo: "test" }));
const day = (n: number) => new Date(Date.UTC(2027, 0, n, 9));
let db: AccessDb;
const scan = (rides: string[], n: number, status = 200) => scanSource(db, usedRides, { fetch: site(rides, status).f, now: day(n), pauseMs: 0, send: send as never });

beforeEach(() => {
  db = memoryAccessDb();
  send.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("reading an ad", () => {
  it("takes the number, title, date and price, nothing else", () => {
    const { ads, next } = parseList(page([ad(7, "Tilt &amp; Whirl", "$25,000")], true), "carnival-rides");
    expect(next).toBe(true);
    expect(ads).toEqual([{ ref: "7", url: "https://usedrides.com/rides/7", title: "Tilt & Whirl", section: "carnival-rides", priceCents: 2_500_000, postedOn: "2026-12-24" }]);
  });
  it("no price is no price: call, $1 and joke prices", () => {
    for (const p of ["Call For Price", "$1", "$99,999,999"]) expect(priceCents(p), p).toBeNull();
  });
  it("titles lose shouting, phone numbers and web addresses", () => {
    expect(cleanTitle("ALLAN HERSCHELL CAROUSEL")).toBe("Allan Herschell Carousel");
    for (const t of ["Carousel call 614-555-0142", "Carousel (614) 555 0142 now", "Carousel bob@example.com", "Carousel www.example.com"]) expect(cleanTitle(t) ?? "", t).not.toMatch(/555|@|example/);
    expect(titleSlug("Tilt & Whirl!")).toMatch(/^[a-z0-9-]+$/);
  });
});

describe("the daily scan", () => {
  it("reads every page of every type once a day and files each ad in one section", async () => {
    const s = site(RIDES);
    expect(await scanSource(db, usedRides, { fetch: s.f, now: day(1), pauseMs: 0, send: send as never })).toMatchObject({ ran: true, ads: 7, added: 7, ended: 0, error: null });
    expect(new Set(s.seen).size).toBe(s.seen.length);
    const ads = await openListings(db);
    expect(ads.map((l) => l.id).sort()).toEqual(["u101", "u102", "u103", "u104", "u105", "u106", "u201"]); // the wanted ad is not for sale
    expect(ads.every((l) => sectionById(l.section))).toBe(true);
    // Asked every ten minutes; it reads again only the next day.
    expect(await scanSource(db, usedRides, { fetch: s.f, now: new Date(day(1).getTime() + 3 * 3600e3), pauseMs: 0 })).toEqual({ ran: false });
    expect(await scan(RIDES, 2)).toMatchObject({ ran: true, added: 0 });
  });

  it("an ad that is gone ends and keeps its page; one that returns is up again", async () => {
    await scan(RIDES, 1);
    expect(await scan(RIDES.slice(1), 2)).toMatchObject({ ended: 1 });
    expect((await listingById(db, "u101"))!.endedAt).toBeTruthy();
    expect((await openListings(db)).some((l) => l.id === "u101")).toBe(false);
    await scan(RIDES, 3);
    expect((await listingById(db, "u101"))!.endedAt).toBeNull();
  });

  it("a refused or cut-short scan changes nothing, tells the team, and tries again an hour later", async () => {
    await scan(RIDES, 1);
    expect(await scan(RIDES, 2, 403)).toMatchObject({ ran: true, error: expect.stringContaining("HTTP 403") });
    expect((await openListings(db)).length).toBe(7);
    expect(send).toHaveBeenCalledTimes(1);
    expect((await scanState(db, usedRides))!.lastGoodAt).toBe(day(1).toISOString());
    expect(await scanSource(db, usedRides, { fetch: site(RIDES.slice(0, 1)).f, now: new Date(day(2).getTime() + 2 * 3600e3), pauseMs: 0, send: send as never })).toMatchObject({ error: expect.stringContaining("only 2 ads") });
    expect((await openListings(db)).length).toBe(7);
    expect(send).toHaveBeenCalledTimes(1); // told once, not at every try
  });

  it("a site that has never answered is asked once a day, and the team hears about it once", async () => {
    const at = (hours: number) => scanSource(db, usedRides, { fetch: site(RIDES, 403).f, now: new Date(day(1).getTime() + hours * 3600e3), pauseMs: 0, send: send as never });
    expect(await at(0)).toMatchObject({ ran: true, lastGoodAt: null });
    expect(await at(3)).toEqual({ ran: false });
    expect(await at(24)).toMatchObject({ ran: true });
    expect(send).toHaveBeenCalledTimes(1);
  });
});

describe("the pages", () => {
  const html = async (id: string) => {
    const ads = await openListings(db);
    return renderToStaticMarkup(SaleAdPage({ l: (await listingById(db, id))!, ads }));
  };
  it("every ad has its own page that explains it to someone outside the business", async () => {
    await scan(RIDES, 1);
    const ads = await openListings(db);
    expect(new Set(ads.map(listingPath)).size).toBe(ads.length);
    for (const l of ads) {
      const h = await html(l.id);
      for (const t of ["New to this?", "Who it", "What it needs", "Before you buy", "UsedRides.com"]) expect(h, `${l.title}: ${t}`).toContain(t);
      expect(h).toContain(paths.saleGo(l.id));
      // The seller's own page is reached through our counter, and nothing of theirs is copied.
      expect(h).not.toMatch(/usedrides\.com\/rides\/|amazonaws|676/);
      // Pictures are from the photo library, never the seller's, and the page says they aren't the item.
      expect([...h.matchAll(/<img[^>]* src="([^"]+)"/g)].every((m) => m[1].startsWith("/photos/"))).toBe(true);
      expect(h).toMatch(/not the one for sale\.|We have no photo of this kind/);
      expect(h).toContain("photo-credit");
      expect(h.replace(/<[^>]+>/g, " ").split(/\s+/).length, l.title).toBeGreaterThan(250);
    }
  });

  it("$1,000 on a carousel is shown as a placeholder and left out of the comparison", async () => {
    await scan(RIDES, 1);
    const ads = await openListings(db);
    const carousel = ads.find((l) => l.id === "u102")!;
    const h = await html("u102");
    expect(h).toContain("Ask the seller");
    expect(h).toContain("Sellers often type a number like that");
    expect(adMeta(carousel).title).not.toContain("$1,000");
    expect(goingRate(ads.find((l) => l.id === "u103")!, ads)).toBeNull(); // too few others with a real price
  });

  it("renting and buying are never mixed: no link from a sale page to a rental listing", async () => {
    await scan(RIDES, 1);
    const ads = await openListings(db);
    for (const h of [renderToStaticMarkup(SaleHome({ ads })), ...SALE_SECTIONS.map((section) => renderToStaticMarkup(SaleSectionPage({ section, ads }))), await html("u101")]) {
      const links = [...h.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]).filter((x) => x !== "/" && x !== paths.privacy() && !x.startsWith("#"));
      expect(links.filter((x) => !/^https:\/\/www\.(loc\.gov\/item|army\.mil\/article)\//.test(x) && !x.startsWith("/rides-for-sale") && !x.startsWith("/api/sale/"))).toEqual([]);
      expect(h).not.toMatch(/"@type":"(Product|Offer)"/);
      // A photo on a card is of another one like it, and is tagged so.
      expect(h.match(/<img [^>]*src="\/photos\/[^"]+" alt=""/g)?.length ?? 0).toBe(h.match(/data-testid="photo-tag"/g)?.length ?? 0);
    }
    // And no rental page reads the sale ads.
    const importers: string[] = [];
    for (const f of fs.readdirSync("src/app", { recursive: true }) as string[]) if (/\.tsx?$/.test(f) && /@\/(lib|components)\/sale\//.test(fs.readFileSync(path.join("src/app", f), "utf8"))) importers.push(f);
    expect(importers.filter((f) => !/^(rides-for-sale|api\/sale|ad-photos|internal|sitemap)/.test(f))).toEqual([]);
  });

  it("ended ads stay out of the sitemap and Google; empty sections do while thin pages are held back", async () => {
    await scan(RIDES, 1);
    await scan(RIDES.slice(1), 2);
    vi.stubEnv("PUBLIC_INDEXING", "true");
    vi.stubEnv("APP_ENV", "production");
    const open = (await saleRoutes(db)).filter((r) => r.gate.indexable).map((r) => r.path);
    expect(open).toContain(paths.sale());
    expect(open).toContain(paths.saleSection("carnival-rides"));
    expect(open).toContain(paths.saleSection("generators"));
    TRIM_THIN_PAGES.enabled = true;
    const held = (await saleRoutes(db)).filter((r) => !r.gate.indexable).map((r) => r.path);
    TRIM_THIN_PAGES.enabled = false;
    expect(held).toContain(paths.saleSection("generators"));
    expect(open.some((p) => p.endsWith("-u101"))).toBe(false);
    expect(open.some((p) => p.endsWith("-u103"))).toBe(true);
    expect(saleGate({ ended: true }).indexable).toBe(false);
    vi.stubEnv("PUBLIC_INDEXING", "false");
    expect((await saleRoutes(db)).some((r) => r.gate.indexable)).toBe(false);
    vi.unstubAllEnvs();
  });
});

describe("the buyers' form", () => {
  const SITE = "https://carnivalriderental.us";
  const good = { email: "Buyer@Fastmail.com", name: "Bo Buyer", phone: "614 555 0142", wants: "A used carousel", section: "carnival-rides", state: "OH", budget: "25000-100000", timing: "season", experience: "new", paying: "finance", sourcePath: "/rides-for-sale" };
  const post = async (fields: Record<string, string>) => {
    const { POST } = await import("@/app/api/sale/inquiry/route");
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) form.set(k, v);
    return POST(new Request(`${SITE}/api/sale/inquiry`, { method: "POST", headers: { origin: SITE, accept: "application/json" }, body: form }));
  };
  const saved = async () => (await (await import("@/lib/access/db")).accessDb()).query(`SELECT * FROM sale_inquiries ORDER BY created_at DESC`);
  beforeEach(() => {
    for (const [k, v] of Object.entries({ APP_ENV: "development", DATABASE_PATH: ":memory:", ACCESS_DATABASE_URL: "", ACCESS_RATE_LIMIT: "off", EMAILIT_API_KEY: "" })) vi.stubEnv(k, v);
  });
  it("saves who wants what", async () => {
    await post(good);
    expect((await saved())[0]).toMatchObject({ email: "buyer@fastmail.com", phone: "(614) 555-0142", wants: "A used carousel", section: "carnival-rides", state: "OH", budget: "25000-100000", paying: "finance" });
  });
  it("says which answer is wrong and saves nothing", async () => {
    const before = (await saved()).length;
    const r = await post({ ...good, phone: "555" });
    expect(r.status).toBe(422);
    expect(await r.text()).toContain("phone number");
    expect((await saved()).length).toBe(before);
  });
});
