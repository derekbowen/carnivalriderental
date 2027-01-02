import type { CatalogSnapshot } from "../catalog/source";
import { coreRoutes, directoryRoutes, inventoryRoutes, listingRoutes } from "../inventory";
import { fairRoutes } from "../fairs/gate";
import { industryRoutes } from "../industry/gate";
import { partyRoutes } from "../party/routes";
import { pseoRoutes, sitePageRoutes } from "./pseo";
import { allSeoRoutes, type GateResult } from "./publication";

export interface SitemapRoute { path: string; family: string; gate: GateResult }

/**
 * Every public page family with its gate, one sitemap file per kind of page (sitemap-files.ts): a file may hold 50,000
 * addresses and there are more pages than that, and Search Console counts each file by itself, so it shows which kinds
 * Google takes. Private pages (connect, pass, internal, API, search results, previews) are never in it.
 */
const PARTS = {
  pages: (snap: CatalogSnapshot): SitemapRoute[] => [...coreRoutes(), ...allSeoRoutes(), ...pseoRoutes(snap).filter((r) => r.family !== "occasion-state"), ...directoryRoutes(), ...sitePageRoutes()],
  rides: (): SitemapRoute[] => listingRoutes(),
  cities: (): SitemapRoute[] => inventoryRoutes().filter((r) => r.family === "city"),
  "city-rides": (): SitemapRoute[] => inventoryRoutes().filter((r) => r.family !== "city"),
  events: (snap: CatalogSnapshot): SitemapRoute[] => pseoRoutes(snap).filter((r) => r.family === "occasion-state"),
  rentals: (): SitemapRoute[] => partyRoutes(),
  industry: (): SitemapRoute[] => industryRoutes(),
  fairs: (): SitemapRoute[] => fairRoutes(),
};
export type SitemapPart = keyof typeof PARTS;
export const SITEMAP_PARTS = Object.keys(PARTS) as SitemapPart[];
export const sitemapPart = (part: SitemapPart, snap: CatalogSnapshot): SitemapRoute[] => PARTS[part](snap);

/** All of them in one list, for IndexNow and the release check. */
export const sitemapRoutes = (snap: CatalogSnapshot): SitemapRoute[] => SITEMAP_PARTS.flatMap((p) => sitemapPart(p, snap));
