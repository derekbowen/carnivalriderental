import { sitemapIndex } from "@/lib/seo/sitemap-files";

export const dynamic = "force-static";
export const GET = () => sitemapIndex();
