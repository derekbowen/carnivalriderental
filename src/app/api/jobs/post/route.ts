import { accessDb } from "@/lib/access/db";
import { jobReceivedEmail, jobTeamEmail, sendNow, teamAddress } from "@/lib/access/email";
import { isFlood } from "@/lib/access/flood";
import { AnswerError } from "@/lib/access/qualify";
import { clientIp, inBackground, rateLimited, refuse, respond } from "@/lib/access/runtime";
import { siteUrl } from "@/lib/config";
import { kindById } from "@/lib/jobs/kinds";
import { jobKey, jobProblem, newJobId, readJob, saveJob } from "@/lib/jobs/own";
import { payText } from "@/lib/jobs/store";
import { knownCookie } from "@/lib/leads/gate";
import { emailTrouble } from "@/lib/leads/real-contact";
import { paths } from "@/lib/seo/routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** "Post a job": saved and shown to nobody until the team puts it up. */
export async function POST(req: Request) {
  if (await isFlood(req)) return refuse(req, 429, "Too many requests");
  if (rateLimited(`job-post:${clientIp(req) ?? "anon"}`, 10, 10 * 60e3)) return refuse(req, 429, "Too many requests");
  try {
    const job = readJob(Object.fromEntries((await req.formData()).entries()));
    const trouble = await emailTrouble(job.email);
    if (trouble) return refuse(req, 422, trouble);
    const id = newJobId();
    await saveJob(await accessDb(), id, job);
    inBackground(async () => {
      const facts = { title: job.title, pay: payText(job), place: `${job.city}, ${job.state}`, kind: kindById(job.kind).label };
      await sendNow(teamAddress(), jobTeamEmail({ ...facts, details: job.details ?? "", company: job.company, name: job.name, phone: job.phone, email: job.email, url: `${siteUrl()}${paths.jobManage(id, jobKey(id, "team"))}` }), `job-team:${id}`);
      await sendNow(job.email, jobReceivedEmail({ ...facts, url: `${siteUrl()}${paths.jobManage(id, jobKey(id, "seller"))}` }), `job-received:${id}`);
    });
    return respond(req, paths.jobPosted(), { "Set-Cookie": knownCookie() });
  } catch (e) {
    if (e instanceof AnswerError) return refuse(req, 422, jobProblem(e.field));
    console.error("[jobs] posting a job failed:", (e as Error).message);
    return refuse(req, 503, "We couldn’t save that. Please try again in a minute.");
  }
}
