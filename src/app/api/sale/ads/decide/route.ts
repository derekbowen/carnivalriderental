import { accessDb } from "@/lib/access/db";
import { adUpEmail, sendNow } from "@/lib/access/email";
import { isFlood } from "@/lib/access/flood";
import { inBackground, refuse, respond } from "@/lib/access/runtime";
import { siteUrl } from "@/lib/config";
import { adKey, decide, isAdId, mayDecide, ownAd, whoIs, type Decision } from "@/lib/sale/own";
import { listingById, listingPath } from "@/lib/sale/store";
import { paths } from "@/lib/seo/routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The buttons on an ad's private page: up or no (the team), down (the team or the seller). The key says who. */
export async function POST(req: Request) {
  if (await isFlood(req)) return refuse(req, 429, "Too many requests");
  const form = await req.formData();
  const [id, key, to] = ["ad", "key", "to"].map((k) => String(form.get(k) ?? ""));
  const who = isAdId(id) ? whoIs(id, key) : null;
  if (!who || !["up", "declined", "down"].includes(to)) return refuse(req, 404, "Not found");
  try {
    const db = await accessDb();
    const ad = await ownAd(db, id);
    if (!ad) return refuse(req, 404, "Not found");
    if (mayDecide(who, ad.status, to as Decision) && (await decide(db, ad, to as Decision)) && to === "up") {
      inBackground(async () => {
        const l = await listingById(db, id);
        if (l) await sendNow(ad.email, adUpEmail({ title: ad.title, url: `${siteUrl()}${listingPath(l)}`, manageUrl: `${siteUrl()}${paths.saleManage(id, adKey(id, "seller"))}` }), `sale-ad-up:${id}:${l.postedOn}`);
      });
    }
    return respond(req, paths.saleManage(id, key));
  } catch (e) {
    console.error("[sale] deciding on an ad failed:", (e as Error).message);
    return refuse(req, 503, "That didn’t work. Please try again in a minute.");
  }
}
