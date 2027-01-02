import { accessDb, accessStorageMode } from "@/lib/access/db";
import { saleRoutes } from "@/lib/sale/routes";
import { sitemapFile } from "@/lib/seo/sitemap-files";

/** The for-sale pages come from the database, like the rental items from storage (sitemap-rental-items.xml). */
export const dynamic = "force-static";
export const revalidate = 600;
export const GET = async () => sitemapFile(accessStorageMode().kind === "disabled" ? [] : await saleRoutes(await accessDb()));
