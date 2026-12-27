import fs from "node:fs";
import { appEnv } from "../config";
import { normalizeAll, type CatalogRecord, type SharetribeListing } from "./normalize";

/**
 * The legacy managed catalog (our own priced offerings). Retired: it has no live source since the site
 * stopped using Sharetribe (founder decision 2026-12-26), so production always gets an empty catalog and
 * pages show the operator inventory (src/lib/inventory). Tests can still feed it through a harness file.
 */
export interface CatalogSnapshot {
  records: CatalogRecord[];
  rejected: { listingId: string; reasons: string[] }[];
  fetchedAt: string;
  /** "test-harness-file" is used ONLY by automated tests outside production and is labelled on every page. */
  source: "live-catalog" | "test-harness-file" | "none" | "error";
  error?: string;
}

export async function getCatalog(): Promise<CatalogSnapshot> {
  const harness = process.env.CATALOG_SOURCE_FILE;
  if (harness && appEnv() !== "production") {
    // Test harness: listings in the import contract's shape, re-read on every call (no cache).
    try {
      const listings = (JSON.parse(fs.readFileSync(harness, "utf8")) as { data: SharetribeListing[] }).data;
      return { ...normalizeAll(listings), fetchedAt: new Date().toISOString(), source: "test-harness-file" };
    } catch (e) {
      // A missing or unreadable harness file is "no catalog", never a crash (pages and sitemap still render).
      return { records: [], rejected: [], fetchedAt: new Date().toISOString(), source: "error", error: `test harness: ${(e as Error).message}` };
    }
  }
  return { records: [], rejected: [], fetchedAt: new Date().toISOString(), source: "none" };
}

export async function getCatalogRecordBySlug(slug: string) {
  const snap = await getCatalog();
  return { snap, record: snap.records.find((r) => r.slug === slug) ?? null };
}
