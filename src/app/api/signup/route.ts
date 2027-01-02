import crypto from "node:crypto";
import { accessDb, nowIso } from "@/lib/access/db";
import { isFlood } from "@/lib/access/flood";
import { AnswerError } from "@/lib/access/qualify";
import { clientIp, inBackground, rateLimited, refuse, respond } from "@/lib/access/runtime";
import { syncEntries } from "@/lib/leads/emailit-sync";
import { readSignup, signupProblem } from "@/lib/leads/signup";
import { paths } from "@/lib/seo/routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The sign-up box: save the address with what the person is here for, then put it on that list in Emailit. */
export async function POST(req: Request) {
  if (await isFlood(req)) return refuse(req, 429, "Too many requests");
  if (rateLimited(`signup:${clientIp(req) ?? "anon"}`, 6, 10 * 60e3)) return refuse(req, 429, "Too many requests");
  try {
    const raw = Object.fromEntries((await req.formData()).entries());
    // A field nobody sees: only a robot fills it in. It gets the same answer and nothing is saved.
    if (typeof raw.website === "string" && raw.website) return respond(req, paths.signedUp("info"));
    const s = readSignup(raw);
    const db = await accessDb();
    await db.query(`INSERT INTO email_signups (id, email, kind, state, source_path, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (email, kind) DO NOTHING`, [crypto.randomUUID(), s.email, s.kind, s.state, s.sourcePath, nowIso()]);
    inBackground(() => syncEntries(db, { limit: 5 }));
    return respond(req, paths.signedUp(s.kind));
  } catch (e) {
    if (e instanceof AnswerError) return refuse(req, 422, signupProblem(e.field));
    console.error("[signup] failed:", (e as Error).message);
    return refuse(req, 503, "We couldn’t save that. Please try again in a minute.");
  }
}
