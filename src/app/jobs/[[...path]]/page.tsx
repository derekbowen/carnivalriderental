import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { hubMeta, jobMeta, JobPage, JobsHub, stateJobsMeta, StateJobsPage } from "@/components/jobs/JobPages";
import { accessDb } from "@/lib/access/db";
import { jobGate } from "@/lib/jobs/gate";
import { isOpen, jobPath, openJobs, shownJob, today } from "@/lib/jobs/store";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";
import { US_STATES } from "@/lib/taxonomy/states";

/**
 * /jobs, /jobs/{state} and /jobs/{state}/{title}-{job}. Made at the first visit and kept for half an hour, like the
 * for-sale pages: there is no database when the site is built. An unreachable database fails the page and the kept copy stays.
 */
export const revalidate = 1800;
export const dynamicParams = true;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ path?: string[] }> };
const load = cache(async (key: string) => {
  const path = key ? key.split("/") : [];
  const state = path.length ? US_STATES.find((s) => s.slug === path[0]) : undefined;
  if (path.length > 2 || (path.length && !state)) return null;
  const db = await accessDb();
  const jobs = await openJobs(db);
  if (!state) return { view: "hub" as const, jobs };
  if (path.length === 1) return { view: "state" as const, jobs, state };
  const id = /-([gj]\d{9,12})$/.exec(path[1])?.[1];
  const job = id ? jobs.find((j) => j.id === id) ?? (await shownJob(db, id)) : null;
  return job ? { view: "job" as const, jobs, job } : null;
});
const find = async (props: Props) => load(((await props.params).path ?? []).join("/"));

export async function generateMetadata(props: Props): Promise<Metadata> {
  const p = await find(props);
  if (!p) return { robots: { index: false, follow: false } };
  if (p.view === "hub") return seoMetadata({ path: paths.jobs(), ...hubMeta(p.jobs), gate: jobGate() });
  if (p.view === "state") return seoMetadata({ path: paths.jobsIn(p.state.slug), ...stateJobsMeta(p.state, p.jobs.filter((j) => j.state === p.state.abbr)), gate: jobGate() });
  return seoMetadata({ path: jobPath(p.job), ...jobMeta(p.job), gate: jobGate({ closed: !isOpen(p.job) }) });
}
export default async function Page(props: Props) {
  const p = await find(props);
  if (!p) notFound();
  if (p.view === "hub") return <JobsHub jobs={p.jobs} />;
  if (p.view === "state") return <StateJobsPage state={p.state} jobs={p.jobs} />;
  const here = `${paths.jobs()}/${((await props.params).path ?? []).join("/")}`;
  if (here !== jobPath(p.job)) permanentRedirect(jobPath(p.job));
  return <JobPage j={p.job} jobs={p.jobs} today={today()} />;
}
