import crypto from "node:crypto";
import { accessDb } from "@/lib/access/db";
import { applicantEmail, sendNow } from "@/lib/access/email";
import { isFlood } from "@/lib/access/flood";
import { AnswerError, type Option } from "@/lib/access/qualify";
import { clientIp, inBackground, rateLimited, refuse, respond } from "@/lib/access/runtime";
import { siteUrl } from "@/lib/config";
import { EXPERIENCE, jobKey, jobProblem, ownJob, readApplication, saveApplication, START_WHEN, YES_NO } from "@/lib/jobs/own";
import { isOpen } from "@/lib/jobs/store";
import { knownCookie } from "@/lib/leads/gate";
import { emailTrouble } from "@/lib/leads/real-contact";
import { paths } from "@/lib/seo/routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const label = (o: Option[], id: string) => o.find((x) => x.id === id)?.label ?? id;

/** "Apply": saved, then sent to the employer who placed the ad. */
export async function POST(req: Request) {
  if (await isFlood(req)) return refuse(req, 429, "Too many requests");
  if (rateLimited(`job-apply:${clientIp(req) ?? "anon"}`, 15, 10 * 60e3)) return refuse(req, 429, "Too many requests");
  try {
    const a = readApplication(Object.fromEntries((await req.formData()).entries()));
    const trouble = await emailTrouble(a.email);
    if (trouble) return refuse(req, 422, trouble);
    const db = await accessDb();
    const job = await ownJob(db, a.jobId);
    if (!job || job.status !== "up" || !isOpen(job)) return refuse(req, 422, jobProblem("job"));
    const id = crypto.randomUUID();
    await saveApplication(db, a, id);
    inBackground(async () => {
      await sendNow(job.email, applicantEmail({ ...a, title: job.title, adult: label(YES_NO, a.adult), experience: label(EXPERIENCE, a.experience), start: label(START_WHEN, a.startWhen), manageUrl: `${siteUrl()}${paths.jobManage(job.id, jobKey(job.id, "seller"))}` }), `job-applicant:${id}`);
    });
    return respond(req, paths.jobSent(), { "Set-Cookie": knownCookie() });
  } catch (e) {
    if (e instanceof AnswerError) return refuse(req, 422, jobProblem(e.field));
    console.error("[jobs] applying failed:", (e as Error).message);
    return refuse(req, 503, "We couldn’t save that. Please try again in a minute.");
  }
}
