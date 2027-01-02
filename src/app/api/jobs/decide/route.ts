import { accessDb } from "@/lib/access/db";
import { jobUpEmail, sendNow } from "@/lib/access/email";
import { isFlood } from "@/lib/access/flood";
import { inBackground, refuse, respond } from "@/lib/access/runtime";
import { siteUrl } from "@/lib/config";
import { decideJob, isJobId, jobKey, ownJob, whoseKey } from "@/lib/jobs/own";
import { jobPath } from "@/lib/jobs/store";
import type { Decision } from "@/lib/sale/own";
import { paths } from "@/lib/seo/routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The buttons on a job ad's private page: up or no (the team), down (the team or the employer). The key says who. */
export async function POST(req: Request) {
  if (await isFlood(req)) return refuse(req, 429, "Too many requests");
  const form = await req.formData();
  const [id, key, to] = ["job", "key", "to"].map((k) => String(form.get(k) ?? ""));
  const who = isJobId(id) ? whoseKey(id, key) : null;
  if (!who || !["up", "declined", "down"].includes(to)) return refuse(req, 404, "Not found");
  try {
    const db = await accessDb();
    const job = await ownJob(db, id);
    if (!job) return refuse(req, 404, "Not found");
    const at = new Date().toISOString();
    if ((await decideJob(db, job, who, to as Decision, at)) && to === "up") {
      inBackground(() => sendNow(job.email, jobUpEmail({ title: job.title, url: `${siteUrl()}${jobPath(job)}`, manageUrl: `${siteUrl()}${paths.jobManage(id, jobKey(id, "seller"))}` }), `job-up:${id}:${at.slice(0, 10)}`).then(() => undefined));
    }
    return respond(req, paths.jobManage(id, key));
  } catch (e) {
    console.error("[jobs] deciding on a job failed:", (e as Error).message);
    return refuse(req, 503, "That didn’t work. Please try again in a minute.");
  }
}
