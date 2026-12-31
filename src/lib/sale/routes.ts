import type { Sql } from "../access/db";
import { paths } from "../seo/routes";
import { saleGate } from "./gate";
import { SALE_SECTIONS } from "./sections";
import { listingPath, openListings } from "./store";

/** Every for-sale page with its gate, for the sitemap: the front page, sections with ads, and each ad that is up. */
export async function saleRoutes(db: Sql) {
  const ads = await openListings(db);
  return [
    { path: paths.sale(), family: "sale", gate: saleGate({ empty: !ads.length }) },
    ...SALE_SECTIONS.map((s) => ({ path: paths.saleSection(s.id), family: "sale-section", gate: saleGate({ empty: !ads.some((l) => l.section === s.id) }) })),
    ...ads.map((l) => ({ path: listingPath(l), family: "sale-ad", gate: saleGate() })),
  ];
}
