/** Ads people place with us (founder, 2026-12-31): free, checked by a person first, and the seller's contact stays private. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SaleAdPage, SaleHome } from "@/components/sale/SalePages";
import type { AccessDb } from "@/lib/access/db";
import { adKey, decide, expireAds, mayDecide, ownAd, publicAd, readAd, UP_DAYS, whoIs } from "@/lib/sale/own";
import { cleanJpeg } from "@/lib/sale/photos";
import { listingById, listingPath, openListings } from "@/lib/sale/store";
import { paths } from "@/lib/seo/routes";

const SITE = "https://carnivalriderental.us";
const GOOD = {
  title: "1998 CHANCE ZIPPER ON TRAILER", section: "carnival-rides", condition: "used", price: "$185,000", video: "https://www.youtube.com/watch?v=abc123", city: "Ocala", state: "FL",
  details: "Runs every week. Last inspected in June.\nCall me at 352-555-0142 or sam@seller.example or https://seller.example/zipper", name: "Sam Seller", phone: "352 555 0142", email: "Sam@Fastmail.com", organization: "Seller Shows", rights: "yes",
};
const PRIVATE = /Sam Seller|555-?0142|fastmail|seller\.example|Seller Shows/i;

const seg = (marker: number, body: number[]) => [0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 255, ...body];
const text = (s: string) => [...Buffer.from(s, "latin1")];
/** A JPEG as a phone writes it: with a note saying where it was taken. */
const jpeg = () => new Uint8Array([0xff, 0xd8, ...seg(0xe0, text("JFIF\0")), ...seg(0xe1, text("Exif\0\0GPS 29.18N 82.14W")), ...seg(0xfe, text("shot on Sam's phone")), ...seg(0xdb, Array(65).fill(1)), ...seg(0xda, [1, 2, 3]), ...Array(200).fill(7), 0xff, 0xd9]);

let db: AccessDb;
const post = async (route: "ads" | "ads/decide" | "inquiry", fields: Record<string, string>, photos: Uint8Array[] = []) => {
  const { POST } = route === "ads" ? await import("@/app/api/sale/ads/route") : route === "inquiry" ? await import("@/app/api/sale/inquiry/route") : await import("@/app/api/sale/ads/decide/route");
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  for (const p of photos) form.append("photos", new File([p as BlobPart], "photo.jpg", { type: "image/jpeg" }));
  return POST(new Request(`${SITE}/api/sale/${route}`, { method: "POST", headers: { origin: SITE, accept: "application/json" }, body: form }));
};
const latest = async () => (await ownAd(db, String((await db.query(`SELECT id FROM sale_own_ads ORDER BY created_at DESC, id LIMIT 1`))[0].id)))!;
const photo = async (id: string, n: number, key?: string) => (await import("@/app/ad-photos/[id]/[n]/route")).GET(new Request(`${SITE}/ad-photos/${id}/${n}${key ? `?key=${key}` : ""}`), { params: Promise.resolve({ id, n: String(n) }) });

beforeEach(async () => {
  for (const [k, v] of Object.entries({ APP_ENV: "development", DATABASE_PATH: ":memory:", ACCESS_DATABASE_URL: "", ACCESS_RATE_LIMIT: "off", EMAILIT_API_KEY: "", RESEND_API_KEY: "", ACCESS_SESSION_SECRET: "a-test-secret-long-enough" })) vi.stubEnv(k, v);
  db = await (await import("@/lib/access/db")).accessDb();
  await db.query(`DELETE FROM sale_own_ads`);
  await db.query(`DELETE FROM sale_listings`);
});

describe("the form", () => {
  it("tidies the title and price, and takes contact details out of the text", () => {
    expect(readAd(GOOD)).toMatchObject({ title: "1998 Chance Zipper on Trailer", priceCents: 18_500_000, email: "sam@fastmail.com", phone: "(352) 555-0142", state: "FL" });
    expect(readAd(GOOD).details).toBe("Runs every week. Last inspected in June.");
    expect(readAd(GOOD).details).not.toMatch(PRIVATE);
    expect(readAd({ ...GOOD, details: `${GOOD.details} 3525550142 (352) 555 0142` }).details).not.toMatch(/555/);
    expect(readAd({ ...GOOD, price: "" }).priceCents).toBeNull();
    expect(readAd({ ...GOOD, details: "Serial number 98765432, built 1998, runs well." }).details).toContain("98765432");
    expect(readAd({ ...GOOD, details: "Call before you come, it is on the road. Text me at 352 555 0142, thanks." }).details).toBe("Call before you come, it is on the road. thanks.");
  });
  it("says which answer is wrong", () => {
    for (const [field, value] of [["title", "a"], ["details", "Nice"], ["price", "make offer"], ["price", "1"], ["video", "https://evil.example/x"], ["video", "javascript:alert(1)"], ["state", "ZZ"], ["section", "jets"], ["condition", "odd"], ["rights", ""], ["email", "x"], ["phone", "555"], ["name", "1"], ["city", ""]])
      expect(() => readAd({ ...GOOD, [field]: value }), `${field}: ${value}`).toThrow(expect.objectContaining({ field }));
  });
  it("saves nothing it can't use, and tells the visitor why", async () => {
    const r = await post("ads", { ...GOOD, rights: "" });
    expect(r.status).toBe(422);
    expect(await r.text()).toContain("Tick the box");
    expect(await db.query(`SELECT id FROM sale_own_ads`)).toEqual([]);
  });
});

describe("photos", () => {
  it("lose the hidden notes a phone writes, the place above all", () => {
    const out = Buffer.from(cleanJpeg(jpeg())!).toString("latin1");
    expect(out).not.toMatch(/GPS|Exif|phone/);
    expect(out).toContain("JFIF");
    expect(out.length).toBeLessThan(jpeg().length);
  });
  it("must be photos", () => {
    expect(cleanJpeg(new Uint8Array(text(`<svg onload="x">${" ".repeat(300)}`)))).toBeNull();
    expect(cleanJpeg(new Uint8Array([0xff, 0xd8, ...Array(300).fill(0)]))).toBeNull();
    expect(cleanJpeg(jpeg().slice(0, 40))).toBeNull();
  });
});

describe("nobody sees an ad before the team puts it up", () => {
  it("waits, goes up with a page of its own, and comes down again", async () => {
    const sent = await post("ads", GOOD, [jpeg(), new Uint8Array(text("not a photo".repeat(40)))]);
    expect(await sent.json()).toEqual({ location: paths.saleAdSent() });
    const ad = await latest();
    expect(ad).toMatchObject({ status: "waiting", photos: 1 });
    expect(await openListings(db)).toEqual([]);
    expect(await publicAd(db, ad.id)).toBeNull();
    expect((await photo(ad.id, 1)).status).toBe(404);
    const team = await photo(ad.id, 1, adKey(ad.id, "team"));
    expect([team.status, team.headers.get("content-type"), team.headers.get("cache-control")]).toEqual([200, "image/jpeg", "private, no-store"]);

    // The seller's own link can't put it up; a wrong key does nothing at all.
    await post("ads/decide", { ad: ad.id, key: adKey(ad.id, "seller"), to: "up" });
    expect((await post("ads/decide", { ad: ad.id, key: "x".repeat(32), to: "up" })).status).toBe(404);
    expect((await latest()).status).toBe("waiting");

    await post("ads/decide", { ad: ad.id, key: adKey(ad.id, "team"), to: "up" });
    const [l] = await openListings(db);
    expect(l).toMatchObject({ id: ad.id, source: "own", title: "1998 Chance Zipper on Trailer", priceCents: 18_500_000, place: "Ocala, FL", photos: 1 });
    expect(l.url).toMatch(new RegExp(`${listingPath(l)}$`));
    expect((await photo(ad.id, 1)).headers.get("cache-control")).toContain("public");
    expect((await photo(ad.id, 2)).status).toBe(404);

    await post("ads/decide", { ad: ad.id, key: adKey(ad.id, "seller"), to: "down" });
    expect((await latest()).status).toBe("down");
    expect(await openListings(db)).toEqual([]);
    expect((await listingById(db, ad.id))!.endedAt).toBeTruthy();
    expect((await photo(ad.id, 1)).status).toBe(404);
  });
  it("only the team says yes or no", () => {
    expect([mayDecide("team", "waiting", "up"), mayDecide("team", "waiting", "declined"), mayDecide("team", "up", "down"), mayDecide("team", "down", "up"), mayDecide("seller", "waiting", "down"), mayDecide("seller", "up", "down")]).toEqual(Array(6).fill(true));
    expect([mayDecide("seller", "waiting", "up"), mayDecide("seller", "down", "up"), mayDecide("seller", "declined", "down"), mayDecide("team", "up", "up")]).toEqual(Array(4).fill(false));
  });
  it("a key opens one ad for one side", () => {
    expect(whoIs("c123456789", adKey("c123456789", "team"))).toBe("team");
    expect(whoIs("c123456789", adKey("c123456789", "seller"))).toBe("seller");
    expect(whoIs("c123456780", adKey("c123456789", "team"))).toBeNull();
    expect(whoIs("c123456789", "")).toBeNull();
  });
  it("comes down by itself after six months", async () => {
    await post("ads", GOOD);
    await decide(db, await latest(), "up");
    expect(await expireAds(db, new Date(Date.now() + (UP_DAYS - 2) * 864e5))).toBe(0);
    expect(await expireAds(db, new Date(Date.now() + (UP_DAYS + 2) * 864e5))).toBe(1);
    expect((await latest()).status).toBe("down");
  });
});

describe("the page of an ad placed with us", () => {
  it("has the seller's words, place and photos, a form instead of a link away, and no contact", async () => {
    await post("ads", GOOD, [jpeg()]);
    await decide(db, await latest(), "up");
    const ads = await openListings(db);
    const own = await publicAd(db, ads[0].id);
    expect(Object.keys(own!).sort()).toEqual(["city", "condition", "details", "id", "photos", "state", "videoUrl"]);
    const html = renderToStaticMarkup(SaleAdPage({ l: ads[0], ads, own }));
    expect(html).toContain("Ocala, FL");
    expect(html).toContain("Runs every week.");
    expect(html).toContain(paths.salePhoto(ads[0].id, 1));
    expect(html).toContain("Ask the seller about this one");
    expect(html).not.toContain("/api/sale/go");
    for (const page of [html, renderToStaticMarkup(SaleHome({ ads }))]) expect(page).not.toMatch(PRIVATE);
  });
  it("sends a buyer's answers to the seller and the team, and never the seller's to the buyer", async () => {
    await post("ads", GOOD);
    await decide(db, await latest(), "up");
    const [l] = await openListings(db);
    for (const [k, v] of Object.entries({ EMAIL_PROVIDER: "emailit", EMAILIT_API_KEY: "test-key", EMAIL_MODE: "live" })) vi.stubEnv(k, v);
    const mails: { to: string; html: string }[] = [];
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      if (/\/emails$/.test(String(url))) { const b = JSON.parse(String(init!.body)); mails.push({ to: String(b.to), html: b.html }); }
      return new Response(JSON.stringify({ id: "x", data: [] }), { status: 200, headers: { "content-type": "application/json" } });
    });
    const r = await post("inquiry", { email: "bo@fastmail.net", name: "Bo Buyer", phone: "614 555 0177", wants: l.title, listing: l.id, section: l.section, state: "OH", budget: "100000-500000", timing: "now", experience: "own", paying: "cash", details: "See https://evil.example/pay" });
    const answer = await r.text();
    expect([r.status, answer]).toEqual([200, expect.not.stringMatching(PRIVATE)]);
    await vi.waitFor(() => expect(mails.length).toBeGreaterThanOrEqual(2));
    const toSeller = mails.find((m) => m.to.includes("sam@fastmail.com"))!;
    expect(toSeller.html).toContain("(614) 555-0177");
    expect(toSeller.html).not.toContain("evil.example");
    vi.unstubAllGlobals();
  });
});
