/** The for-sale ads in the ledger database. Server only. */
import crypto from "node:crypto";
import { nowIso, type AccessDb, type Row, type Sql } from "../access/db";
import { explainSaleItem, type Kind } from "../explain";
import { paths } from "../seo/routes";
import { sectionById } from "./sections";
import { titleSlug } from "./titles";
import type { SaleListing } from "./types";

const toListing = (r: Row): SaleListing => ({
  id: String(r.id), source: String(r.source), url: String(r.url), title: String(r.title), section: String(r.section),
  priceCents: r.price_cents === null || r.price_cents === undefined ? null : Number(r.price_cents),
  postedOn: r.posted_on ? String(r.posted_on) : null,
  firstSeenAt: String(r.first_seen_at), lastSeenAt: String(r.last_seen_at), endedAt: r.ended_at ? String(r.ended_at) : null,
});

/**
 * Every ad that is still up, newest first. Dealers' ads carry no date: one that turned up after we started reading that
 * website is as new as the day we found it, the rest of its first list comes last.
 */
export async function openListings(db: Sql): Promise<SaleListing[]> {
  const ads = (await db.query(`SELECT * FROM sale_listings WHERE ended_at IS NULL`)).map(toListing).filter((l) => sectionById(l.section));
  const began = new Map<string, string>();
  for (const l of ads) if (!began.has(l.source) || l.firstSeenAt < began.get(l.source)!) began.set(l.source, l.firstSeenAt);
  // Ads placed with us: where they are, and a photo for the card.
  if (began.has("own")) {
    const own = new Map((await db.query(`SELECT id, city, state, photos FROM sale_own_ads WHERE status = 'up'`)).map((r) => [String(r.id), r]));
    for (const l of ads) {
      const o = own.get(l.id);
      if (o) Object.assign(l, { place: `${String(o.city)}, ${String(o.state)}`, photos: Number(o.photos) || 0 });
    }
  }
  const since = (l: SaleListing) => l.postedOn ?? (l.firstSeenAt > began.get(l.source)! ? l.firstSeenAt.slice(0, 10) : "");
  return ads.map((l) => [since(l), l] as const).sort(([a, x], [b, y]) => (a === b ? (x.id < y.id ? 1 : -1) : a < b ? 1 : -1)).map(([, l]) => l);
}
export const listingById = async (db: Sql, id: string): Promise<SaleListing | null> => {
  const r = (await db.query(`SELECT * FROM sale_listings WHERE id = ?`, [id]))[0];
  return r ? toListing(r) : null;
};
export const listingPath = (l: Pick<SaleListing, "id" | "section" | "title">) => paths.saleAd(l.section, titleSlug(l.title), l.id);
/** Titles repeat from page to page, so a running copy of the site works each one out once. Small: a key and a reference. */
const kinds = new Map<string, { kind: Kind; sure: boolean }>();
/** What the thing is (lib/explain). */
export function kindOf(l: Pick<SaleListing, "title" | "section">): { kind: Kind; sure: boolean } {
  const key = `${l.section}|${l.title}`;
  let k = kinds.get(key);
  if (!k) {
    if (kinds.size > 5000) kinds.clear();
    kinds.set(key, (k = explainSaleItem(l.title, l.section)));
  }
  return k;
}

/** Prices sellers type when the ad form insists on one. Shown as the ad has them, never compared. */
const PLACEHOLDERS = new Set([100000, 100100, 123400, 123500, 111100, 999900]);
export const maybePlaceholder = (cents: number | null) => cents !== null && PLACEHOLDERS.has(cents);
export const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString("en-US")}`;
export const priceText = (l: Pick<SaleListing, "priceCents">) => (l.priceCents === null || maybePlaceholder(l.priceCents) ? "Ask the seller" : dollars(l.priceCents));

/** The same kind first, then the same section, newest first. */
export function similarAds(l: SaleListing, open: SaleListing[], n = 6): SaleListing[] {
  const id = kindOf(l).kind.id;
  const others = open.filter((o) => o.id !== l.id);
  const same = others.filter((o) => kindOf(o).kind.id === id);
  return [...same, ...others.filter((o) => o.section === l.section && !same.includes(o))].slice(0, n);
}

/** Adds new ads, refreshes the ones we have and brings back any that had ended. */
export async function saveListings(db: AccessDb, rows: (Omit<SaleListing, "firstSeenAt" | "lastSeenAt" | "endedAt"> & { ref: string })[], seenAt: string): Promise<number> {
  const known = new Set((await db.query(`SELECT id FROM sale_listings`)).map((r) => String(r.id)));
  for (let i = 0; i < rows.length; i += 50) {
    const chunk = rows.slice(i, i + 50);
    await db.query(
      `INSERT INTO sale_listings (id, source, source_ref, url, title, section, price_cents, posted_on, first_seen_at, last_seen_at) VALUES ${chunk.map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").join(", ")}
       ON CONFLICT (id) DO UPDATE SET url = excluded.url, title = excluded.title, section = excluded.section, price_cents = excluded.price_cents, posted_on = excluded.posted_on, last_seen_at = excluded.last_seen_at, ended_at = NULL`,
      chunk.flatMap((l) => [l.id, l.source, l.ref, l.url, l.title, l.section, l.priceCents, l.postedOn, seenAt, seenAt]),
    );
  }
  return rows.filter((l) => !known.has(l.id)).length;
}
export const endUnseen = async (db: Sql, source: string, before: string, at: string): Promise<number> => (await db.query(`UPDATE sale_listings SET ended_at = ? WHERE source = ? AND ended_at IS NULL AND last_seen_at < ? RETURNING id`, [at, source, before])).length;

export const recordClick = (db: Sql, listingId: string, state: string | null) => db.query(`INSERT INTO sale_clicks (id, listing_id, state, created_at) VALUES (?, ?, ?, ?)`, [crypto.randomUUID(), listingId, state, nowIso()]);
