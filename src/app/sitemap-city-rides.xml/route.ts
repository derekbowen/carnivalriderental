import { getCatalog } from "@/lib/catalog/source";
import { sitemapFile } from "@/lib/seo/sitemap-files";
import { sitemapPart } from "@/lib/seo/sitemap-routes";

/** Changes only with a release. */
export const dynamic = "force-static";
export const GET = async () => sitemapFile(sitemapPart("city-rides", await getCatalog()));
