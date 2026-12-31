import { accessDb } from "@/lib/access/db";
import { rateLimited, clientIp, inBackground } from "@/lib/access/runtime";
import { visitorPlace } from "@/lib/access/visitor-place";
import { paths } from "@/lib/seo/routes";
import { listingById, recordClick } from "@/lib/sale/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python|headless/i;
const go = (to: string) => new Response(null, { status: 302, headers: { Location: to, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "origin" } });

/** "See the ad": counts which equipment people want (no personal data), then goes to the ad on its own website. */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("ad") ?? "";
  if (!/^[a-z]\d{1,12}$/.test(id)) return go(paths.sale());
  try {
    const db = await accessDb();
    const listing = await listingById(db, id);
    if (!listing) return go(paths.sale());
    if (!BOT.test(req.headers.get("user-agent") ?? "bot") && !rateLimited(`sale-go:${clientIp(req) ?? "anon"}`, 60, 10 * 60e3)) inBackground(() => recordClick(db, id, visitorPlace(req.headers).state));
    return go(listing.url);
  } catch (e) {
    console.error("[sale] click failed:", (e as Error).message);
    return go(paths.sale());
  }
}
