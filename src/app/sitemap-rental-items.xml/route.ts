import { partyItemRoutes } from "@/lib/party/routes";
import { sitemapFile } from "@/lib/seo/sitemap-files";

/**
 * The party rental items come from storage, which isn't there while the site is being built, so this file is made when it
 * is asked for: a stored copy would be empty after every release. If storage is down it fails, and search engines retry.
 */
export const dynamic = "force-dynamic";
export const GET = async () => sitemapFile(await partyItemRoutes());
