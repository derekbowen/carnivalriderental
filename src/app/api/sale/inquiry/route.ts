import crypto from "node:crypto";
import { nowIso } from "@/lib/access/db";
import { buyerForSellerEmail, saleInquiryEmail, sendNow, teamAddress } from "@/lib/access/email";
import { isFlood } from "@/lib/access/flood";
import { accessDb } from "@/lib/access/db";
import { AnswerError } from "@/lib/access/qualify";
import { clientIp, inBackground, rateLimited, refuse, respond } from "@/lib/access/runtime";
import { siteUrl } from "@/lib/config";
import { syncEntries } from "@/lib/leads/emailit-sync";
import { knownCookie } from "@/lib/leads/gate";
import { emailTrouble } from "@/lib/leads/real-contact";
import { isTeamAddress } from "@/lib/lifecycle/leads";
import { paths } from "@/lib/seo/routes";
import { BUY_BUDGETS, BUY_EXPERIENCE, BUY_PAYING, BUY_TIMINGS, labelOf, problemText, readInquiry } from "@/lib/sale/inquiry";
import { adKey, OWN, ownAd } from "@/lib/sale/own";
import { listingById, listingPath } from "@/lib/sale/store";
import { withoutContacts } from "@/lib/sale/titles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The buyers' form on the for-sale pages: save it, tell the team (and the seller of an ad placed with us), add the person to the Emailit audience. */
export async function POST(req: Request) {
  if (await isFlood(req)) return refuse(req, 429, "Too many requests");
  if (rateLimited(`sale-inquiry:${clientIp(req) ?? "anon"}`, 10, 10 * 60e3)) return refuse(req, 429, "Too many requests");
  try {
    const i = readInquiry(Object.fromEntries((await req.formData()).entries()));
    const trouble = await emailTrouble(i.email);
    if (trouble) return refuse(req, 422, trouble);
    const db = await accessDb();
    const listing = i.listingId ? await listingById(db, i.listingId) : null;
    const id = crypto.randomUUID();
    await db.query(
      `INSERT INTO sale_inquiries (id, email, name, phone, organization, wants, listing_id, section, state, budget, timing, experience, paying, details, source_path, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, i.email, i.name, i.phone, i.organization, i.wants, listing?.id ?? null, i.section ?? listing?.section ?? null, i.state, i.budget, i.timing, i.experience, i.paying, i.details, i.sourcePath, nowIso()],
    );
    inBackground(async () => {
      if (isTeamAddress(i.email)) return;
      const said = { ...i, budget: labelOf(BUY_BUDGETS, i.budget), timing: labelOf(BUY_TIMINGS, i.timing), experience: labelOf(BUY_EXPERIENCE, i.experience), paying: labelOf(BUY_PAYING, i.paying) };
      // An ad placed with us: the buyer's answers go to its seller (the form says so).
      const ad = listing?.source === OWN && !listing.endedAt ? await ownAd(db, listing.id) : null;
      if (ad?.status === "up") await sendNow(ad.email, buyerForSellerEmail({ ...said, details: said.details && withoutContacts(said.details), title: ad.title, manageUrl: `${siteUrl()}${paths.saleManage(ad.id, adKey(ad.id, "seller"))}` }), `sale-buyer:${id}`);
      await sendNow(teamAddress(), saleInquiryEmail({ ...said, adUrl: listing ? `${siteUrl()}${listingPath(listing)}` : null }), `sale-inquiry:${id}`);
      await syncEntries(db, { limit: 5 });
    });
    return respond(req, paths.saleThanks(), { "Set-Cookie": knownCookie() });
  } catch (e) {
    if (e instanceof AnswerError) return refuse(req, 422, problemText(e.field));
    console.error("[sale] inquiry failed:", (e as Error).message);
    return refuse(req, 503, "We couldn’t save that. Please try again in a minute.");
  }
}
