import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog/source";
import { accessDb, accessStorageMode } from "@/lib/access/db";
import { partyItemRoutes } from "@/lib/party/routes";
import { saleRoutes } from "@/lib/sale/routes";
import { canonicalUrl } from "@/lib/seo/routes";
import { sitemapRoutes } from "@/lib/seo/sitemap-routes";

export const revalidate = 600;

/**
 * Only routes that pass every publication gate: the same gate objects decide each page's robots
 * metadata and canonical, so the sitemap can't disagree with the pages. Empty in development by
 * design. No lastmod: the pages change with the inventory snapshot, and a build or export timestamp
 * stamped on every URL would say nothing true about any one page. The party rental items come from storage and the
 * for-sale pages from the database: there is neither while the site is being built, so they join at the first refresh; if it is down later, the refresh fails and
 * the last good sitemap stays.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const snap = await getCatalog();
  const sale = accessStorageMode().kind === "disabled" ? [] : await saleRoutes(await accessDb());
  const urls = [...sitemapRoutes(snap), ...(await partyItemRoutes()), ...sale]
    .filter((r) => r.gate.indexable)
    .map((r) => canonicalUrl(r.path));
  return [...new Set(urls)].map((url) => ({ url }));
}
