import crypto from "node:crypto";
import { accessDb, nowIso } from "@/lib/access/db";
import { isFlood } from "@/lib/access/flood";
import { AnswerError } from "@/lib/access/qualify";
import { clientIp, inBackground, rateLimited, refuse, respond } from "@/lib/access/runtime";
import { syncEntries } from "@/lib/leads/emailit-sync";
import { knownCookie } from "@/lib/leads/gate";
import { takesMail } from "@/lib/leads/real-contact";
import { readSignup, SignupProblem, signupProblem } from "@/lib/leads/signup";
import { paths } from "@/lib/seo/routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The sign-up box and the form everybody fills in: save who it is with what they are here for, then put them on that list in Emailit. */
export async function POST(req: Request) {
  if (await isFlood(req)) return refuse(req, 429, "Too many requests");
  if (rateLimited(`signup:${clientIp(req) ?? "anon"}`, 6, 10 * 60e3)) return refuse(req, 429, "Too many requests");
  try {
    const raw = Object.fromEntries((await req.formData()).entries());
    // A field nobody sees: only a robot fills it in. It gets the same answer and nothing is saved.
    if (typeof raw.website === "string" && raw.website) return respond(req, paths.signedUp("info"));
    const s = readSignup(raw);
    if (!(await takesMail(s.email))) throw new SignupProblem("email", "That email address can’t receive mail. Please check the part after the @.");
    const db = await accessDb();
    await db.query(`INSERT INTO email_signups (id, email, kind, state, source_path, name, phone, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (email, kind) DO UPDATE SET name = excluded.name, phone = excluded.phone, crm_synced_at = NULL WHERE email_signups.phone IS NULL AND excluded.phone IS NOT NULL`,
      [crypto.randomUUID(), s.email, s.kind, s.state, s.sourcePath, s.name, s.phone, nowIso()]);
    inBackground(() => syncEntries(db, { limit: 5 }));
    // The small box gives only an email: who leaves that is still asked who they are.
    return respond(req, paths.signedUp(s.kind), s.phone ? { "Set-Cookie": knownCookie() } : {});
  } catch (e) {
    if (e instanceof AnswerError) return refuse(req, 422, e instanceof SignupProblem ? e.words : signupProblem(e.field));
    console.error("[signup] failed:", (e as Error).message);
    return refuse(req, 503, "We couldn’t save that. Please try again in a minute.");
  }
}
