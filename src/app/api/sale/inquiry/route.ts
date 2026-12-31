import crypto from "node:crypto";
import { nowIso } from "@/lib/access/db";
import { saleInquiryEmail, sendNow, teamAddress } from "@/lib/access/email";
import { isFlood } from "@/lib/access/flood";
import { accessDb } from "@/lib/access/db";
import { AnswerError } from "@/lib/access/qualify";
import { clientIp, inBackground, rateLimited, refuse, respond } from "@/lib/access/runtime";
import { siteUrl } from "@/lib/config";
import { syncEntries } from "@/lib/leads/emailit-sync";
import { isTeamAddress } from "@/lib/lifecycle/leads";
import { paths } from "@/lib/seo/routes";
import { BUY_BUDGETS, BUY_EXPERIENCE, BUY_TIMINGS, labelOf, problemText, readInquiry } from "@/lib/sale/inquiry";
import { listingById, listingPath } from "@/lib/sale/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The buyers' form on the for-sale pages: save it, tell the team, add the person to the Emailit audience. */
export async function POST(req: Request) {
  if (await isFlood(req)) return refuse(req, 429, "Too many requests");
  if (rateLimited(`sale-inquiry:${clientIp(req) ?? "anon"}`, 10, 10 * 60e3)) return refuse(req, 429, "Too many requests");
  try {
    const i = readInquiry(Object.fromEntries((await req.formData()).entries()));
    const db = await accessDb();
    const listing = i.listingId ? await listingById(db, i.listingId) : null;
    const id = crypto.randomUUID();
    await db.query(
      `INSERT INTO sale_inquiries (id, email, name, phone, organization, wants, listing_id, section, state, budget, timing, experience, details, source_path, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, i.email, i.name, i.phone, i.organization, i.wants, listing?.id ?? null, i.section ?? listing?.section ?? null, i.state, i.budget, i.timing, i.experience, i.details, i.sourcePath, nowIso()],
    );
    inBackground(async () => {
      if (isTeamAddress(i.email)) return;
      await sendNow(teamAddress(), saleInquiryEmail({ ...i, budget: labelOf(BUY_BUDGETS, i.budget), timing: labelOf(BUY_TIMINGS, i.timing), experience: labelOf(BUY_EXPERIENCE, i.experience), adUrl: listing ? `${siteUrl()}${listingPath(listing)}` : null }), `sale-inquiry:${id}`);
      await syncEntries(db, { limit: 5 });
    });
    return respond(req, paths.saleThanks());
  } catch (e) {
    if (e instanceof AnswerError) return refuse(req, 422, problemText(e.field));
    console.error("[sale] inquiry failed:", (e as Error).message);
    return refuse(req, 503, "We couldn’t save that. Please try again in a minute.");
  }
}
