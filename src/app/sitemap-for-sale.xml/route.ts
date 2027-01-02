import { accessDb, accessStorageMode } from "@/lib/access/db";
import { saleRoutes } from "@/lib/sale/routes";
import { sitemapFile } from "@/lib/seo/sitemap-files";

/** The ads come from the database: made when it is asked for, like sitemap-rental-items.xml. */
export const dynamic = "force-dynamic";
export const GET = async () => sitemapFile(accessStorageMode().kind === "disabled" ? [] : await saleRoutes(await accessDb()));
