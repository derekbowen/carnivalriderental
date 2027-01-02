import { accessDb } from "@/lib/access/db";
import { adReceivedEmail, adTeamEmail, sendNow, teamAddress } from "@/lib/access/email";
import { isFlood } from "@/lib/access/flood";
import { AnswerError } from "@/lib/access/qualify";
import { clientIp, inBackground, rateLimited, refuse, respond } from "@/lib/access/runtime";
import { siteUrl } from "@/lib/config";
import { syncEntries } from "@/lib/leads/emailit-sync";
import { knownCookie } from "@/lib/leads/gate";
import { emailTrouble } from "@/lib/leads/real-contact";
import { adKey, adProblem, newAdId, readAd, saveAd } from "@/lib/sale/own";
import { MAX_PHOTO_BYTES, MAX_PHOTOS, savePhotos } from "@/lib/sale/photos";
import { sectionById } from "@/lib/sale/sections";
import { priceText } from "@/lib/sale/store";
import { paths } from "@/lib/seo/routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY = MAX_PHOTOS * MAX_PHOTO_BYTES + 200_000;

/** "Place an ad": saved with its photos and shown to nobody until the team puts it up. */
export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return refuse(req, 422, "Those photos are too big to send. Try fewer or smaller ones.");
  if (await isFlood(req)) return refuse(req, 429, "Too many requests");
  if (rateLimited(`sale-ad:${clientIp(req) ?? "anon"}`, 10, 10 * 60e3)) return refuse(req, 429, "Too many requests");
  try {
    const form = await req.formData();
    const ad = readAd(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")));
    const trouble = await emailTrouble(ad.email);
    if (trouble) return refuse(req, 422, trouble);
    const db = await accessDb();
    const id = newAdId();
    const photos = await savePhotos(id, form.getAll("photos").filter((f): f is File => typeof f !== "string"));
    await saveAd(db, id, ad, photos);
    inBackground(async () => {
      const facts = { title: ad.title, price: priceText(ad), section: sectionById(ad.section)!.name, place: `${ad.city}, ${ad.state}`, photos };
      await sendNow(teamAddress(), adTeamEmail({ ...facts, details: ad.details, name: ad.name, phone: ad.phone, email: ad.email, organization: ad.organization, url: `${siteUrl()}${paths.saleManage(id, adKey(id, "team"))}` }), `sale-ad-team:${id}`);
      await sendNow(ad.email, adReceivedEmail({ ...facts, url: `${siteUrl()}${paths.saleManage(id, adKey(id, "seller"))}` }), `sale-ad-received:${id}`);
      await syncEntries(db, { limit: 5 });
    });
    return respond(req, paths.saleAdSent(), { "Set-Cookie": knownCookie() });
  } catch (e) {
    if (e instanceof AnswerError) return refuse(req, 422, adProblem(e.field));
    console.error("[sale] placing an ad failed:", (e as Error).message);
    return refuse(req, 503, "We couldn’t save that. Please try again in a minute.");
  }
}
