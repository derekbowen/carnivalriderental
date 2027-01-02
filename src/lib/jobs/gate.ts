import type { Sql } from "../access/db";
import { publicIndexingEnabled } from "../config";
import type { GateResult } from "../seo/publication";
import type { SitemapRoute } from "../seo/sitemap-routes";
import { paths } from "../seo/routes";
import { jobPath, jobStates, openJobs } from "./store";

/** Open jobs are for search engines; a closed one has to leave them (Google's rule for job ads). */
export function jobGate(o: { closed?: boolean } = {}): GateResult {
  const reasons = [...(publicIndexingEnabled() ? [] : ["public indexing is off"]), ...(o.closed ? ["the job is closed"] : [])];
  return { indexable: !reasons.length, reasons };
}
export async function jobRoutes(db: Sql): Promise<SitemapRoute[]> {
  const jobs = await openJobs(db), gate = jobGate();
  return [
    { path: paths.jobs(), family: "jobs", gate },
    { path: paths.postJob(), family: "jobs", gate },
    ...jobStates(jobs).map((s) => ({ path: paths.jobsIn(s.slug), family: "jobs", gate })),
    ...jobs.map((j) => ({ path: jobPath(j), family: "job", gate })),
  ];
}
