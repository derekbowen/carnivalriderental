import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { ledger, ON_CLOUDFLARE } from "./ledger";

/** Made-up ads for the for-sale side, in the shape the daily scan saves (src/lib/sale/store.ts). */
const ad = (n: number, section: string, title: string, usd: number, ended = false) => ({ id: `u990000${n}`, url: `https://ads.example/item/990000${n}`, title, section, usd, ended });
export const SALE_ADS = [
  ad(1, "carnival-rides", "1998 Eli Bridge 16 Ferris Wheel", 185000),
  ad(2, "carnival-rides", "Majestic Scooter Bumper Cars", 95000),
  ad(3, "food-stands", "Funnel Cake Concession Trailer", 24000),
  ad(4, "kiddie-rides", "Kiddie Airplane Ride", 12000, true),
  ad(5, "carnival-rides", "Century Ferris Wheel on Trailer", 210000),
  ad(6, "carnival-rides", "Used Ferris Wheel 12 Tub", 98000),
  ad(7, "kiddie-rides", "Allan Herschell Merry Go Round", 45000),
  // Six priced wheels in all: enough others for a going rate (market.ts).
  ad(8, "carnival-rides", "Ferris Wheel 20 Seat", 150000),
  ad(9, "carnival-rides", "Ferris Wheel for Parts", 60000),
  ad(0, "carnival-rides", "Park Model Ferris Wheel", 320000),
] as const;

/** Before any page is opened: the for-sale pages are cached, so an ad added later wouldn't show for ten minutes. */
export async function seedSaleAds() {
  if (!ON_CLOUDFLARE) {
    const db = new DatabaseSync("data/e2e.sqlite");
    db.exec("PRAGMA busy_timeout = 5000");
    db.exec(fs.readFileSync("src/lib/access/schema.sql", "utf8"));
    db.close();
  }
  const seen = new Date().toISOString();
  for (const a of SALE_ADS)
    await ledger(
      `INSERT INTO sale_listings (id, source, source_ref, url, title, section, price_cents, posted_on, first_seen_at, last_seen_at, ended_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${a.ended ? "?" : "NULL"}) ON CONFLICT (id) DO NOTHING`,
      [a.id, "usedrides", a.id.slice(1), a.url, a.title, a.section, String(a.usd * 100), "2026-12-20", seen, seen, ...(a.ended ? [seen] : [])],
    );
}
