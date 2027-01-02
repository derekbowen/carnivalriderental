import { publicIndexingEnabled } from "../config";
import { canonicalUrl } from "./routes";
import { SITEMAP_PARTS, type SitemapRoute } from "./sitemap-routes";

/**
 * /sitemap.xml lists the files, /sitemap-{file}.xml the addresses. They stand at the top of the site because a sitemap
 * may only speak for addresses below its own folder. Three come from the site's stores (rental items, for-sale ads, jobs).
 */
export const SITEMAP_FILES = [...SITEMAP_PARTS, "rental-items", "for-sale", "jobs"] as const;
export const MAX_PER_FILE = 50_000;

const xml = (body: string) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}\n`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
const NS = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';

export function sitemapIndex(): Response {
  const files = publicIndexingEnabled() ? SITEMAP_FILES : [];
  return xml(`<sitemapindex ${NS}>\n${files.map((f) => `<sitemap><loc>${canonicalUrl(`/sitemap-${f}.xml`)}</loc></sitemap>`).join("\n")}\n</sitemapindex>`);
}

/**
 * Only routes that pass every publication gate: the same gate objects decide each page's robots metadata and canonical,
 * so the sitemap can't disagree with the pages. Empty in development by design. No lastmod: the pages change with the
 * inventory snapshot, and a build timestamp stamped on every URL would say nothing true about any one page.
 */
export function sitemapFile(routes: SitemapRoute[]): Response {
  const urls = [...new Set(routes.filter((r) => r.gate.indexable).map((r) => canonicalUrl(r.path)))];
  if (urls.length > MAX_PER_FILE) throw new Error(`a sitemap file may hold ${MAX_PER_FILE} addresses, this one has ${urls.length}`);
  return xml(`<urlset ${NS}>\n${urls.map((u) => `<url><loc>${u}</loc></url>`).join("\n")}\n</urlset>`);
}
