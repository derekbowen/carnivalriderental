import { partyItemRoutes } from "@/lib/party/routes";
import { sitemapFile } from "@/lib/seo/sitemap-files";

/**
 * The party rental items come from storage, which isn't there while the site is being built: they join at the first
 * refresh. If storage is down later, the refresh fails and the last good file stays.
 */
export const dynamic = "force-static";
export const revalidate = 600;
export const GET = async () => sitemapFile(await partyItemRoutes());
