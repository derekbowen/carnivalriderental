/** The ride emails for the "wants to rent" list: our own pages and published prices only, a way out and a mailing address in each. */
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { ADDRESS_TAG, RIDE_EMAILS, rideEmailMjml } from "@/lib/email/ride-emails";
import library from "@/lib/photos/library.json";
import { COST_RANGES, costText } from "@/lib/pricing/published-prices";

describe("the ride emails", () => {
  it("the saved files are the ones this code writes: run `npm run emails:rides`", () => {
    for (const e of RIDE_EMAILS) expect(fs.readFileSync(`emails/rides-${e.id}.mjml`, "utf8"), e.id).toBe(rideEmailMjml(e));
  });

  it("every one can be stopped, carries our mailing address, and links only to our own pages", () => {
    for (const e of RIDE_EMAILS) {
      const mjml = rideEmailMjml(e);
      expect(mjml).toContain('href="{{unsubscribe_url}}"');
      expect(mjml).toContain(ADDRESS_TAG);
      for (const [, href] of mjml.matchAll(/href="([^"]+)"/g)) expect(href, e.id).toMatch(/^(https:\/\/carnivalriderental\.us\/|\{\{unsubscribe_url\}\}$)/);
      expect(mjml).not.toMatch(/guarantee|available on your date|best price|\bwe own\b|verified|insured/i);
    }
  });

  it("prices are the published ranges and nothing else", () => {
    const known = new Set(COST_RANGES.flatMap((r) => costText(r).match(/\$[\d,]+/g)!));
    for (const e of RIDE_EMAILS) for (const usd of rideEmailMjml(e).match(/\$[\d,]+/g) ?? []) expect(known.has(usd), `${e.id} ${usd}`).toBe(true);
  });

  it("photos are free to use without a credit line, and there as a file every mail program can show", () => {
    const free = new Set(Object.values(library).flat().filter((p) => ["Public domain", "CC0", "No known restrictions"].includes(p.license)).map((p) => p.src));
    for (const e of RIDE_EMAILS) for (const r of e.rides) {
      expect(free.has(`/photos/${r.photo}.webp`), r.photo).toBe(true);
      expect(fs.statSync(`public/email/${r.photo}.jpg`).size, r.photo).toBeLessThan(200_000);
    }
  });
});
