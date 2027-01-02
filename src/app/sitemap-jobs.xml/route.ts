import { accessDb, accessStorageMode } from "@/lib/access/db";
import { jobRoutes } from "@/lib/jobs/gate";
import { sitemapFile } from "@/lib/seo/sitemap-files";

/** The jobs come from the database: made when it is asked for, like sitemap-rental-items.xml. */
export const dynamic = "force-dynamic";
export const GET = async () => sitemapFile(accessStorageMode().kind === "disabled" ? [] : await jobRoutes(await accessDb()));
