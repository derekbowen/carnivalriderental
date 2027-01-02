import { ArrowRightIcon, BadgeCheckIcon, BedDoubleIcon, CalendarDaysIcon, ClockIcon, GraduationCapIcon, MapPinIcon, TruckIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { PhotoCredit } from "@/components/PhotoCredit";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { count, HOME, Picture, Shell } from "@/components/industry/shared";
import { fairsIn } from "@/lib/fairs";
import { JOB_KINDS } from "@/lib/jobs/kinds";
import { EXPERIENCE, START_WHEN, YES_NO } from "@/lib/jobs/own";
import { dayText, hourlyRange, isOpen, jobPath, jobStates, moreJobs, openings, OWN_JOB, payText, stateOfJob, workOf, type Job } from "@/lib/jobs/store";
import { photoFor } from "@/lib/photos";
import { paths } from "@/lib/seo/routes";
import { jobPostingNode, pageGraph } from "@/lib/seo/structured-data";
import { US_STATES } from "@/lib/taxonomy/states";
import { ApplyForm, WorkSignup } from "./JobForms";

type State = (typeof US_STATES)[number];
const HUB = { name: "Carnival jobs", path: paths.jobs() };
const STATES = US_STATES.map((s) => ({ abbr: s.abbr, name: s.name }));
const LAW = "https://www.ecfr.gov/current/title-20/section-655.20";
const place = (j: Job) => `${j.city}, ${stateOfJob(j).name}`;
const OFFICIAL = "Official job order";

function JobRow({ j }: { j: Job }) {
  const facts = [j.openings && j.openings > 1 ? `${j.openings} openings` : null, j.housing ? (j.source === OWN_JOB ? "Housing" : "Help with housing") : null, j.startsOn ? `Starts ${dayText(j.startsOn).replace(/, \d{4}$/, "")}` : null].filter(Boolean);
  return (
    <li className="relative flex h-full flex-col rounded-xl border border-line bg-surface p-4 hover:border-ink">
      <h3 className="font-sans text-base font-bold leading-snug"><Link href={jobPath(j)} className="after:absolute after:inset-0 hover:underline">{j.title}</Link></h3>
      <p className="mt-0.5 text-sm text-ink-soft">{j.company ? `${j.company}, ` : ""}{place(j)}</p>
      <p className="mt-2 font-semibold">{payText(j)}</p>
      <p className="mt-auto pt-2 text-sm text-ink-soft">{facts.join(" · ")}</p>
    </li>
  );
}
const Rows = ({ jobs, testId }: { jobs: readonly Job[]; testId?: string }) => <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid={testId}>{jobs.map((j) => <JobRow key={j.id} j={j} />)}</ul>;

const Hiring = () => (
  <section className="mt-14 rounded-2xl bg-ink p-6 text-white sm:p-8" aria-labelledby="hiring-heading">
    <h2 id="hiring-heading" className="text-2xl text-white">Hiring for your show?</h2>
    <p className="mt-2 max-w-2xl text-white/80">Post a job for free. People apply on the page, and their name, phone and experience go straight to your email. Your own phone and email stay off the ad.</p>
    <Link href={paths.postJob()} className="btn-primary mt-5 inline-flex">Post a job</Link>
  </section>
);
const States = ({ jobs, but }: { jobs: readonly Job[]; but?: string }) => (
  <ul className="mt-4 flex flex-wrap gap-2" data-testid="job-states">
    {jobStates(jobs).filter((s) => s.code !== but).map((s) => <li key={s.code}><Link href={paths.jobsIn(s.slug)} className="inline-flex min-h-10 items-center rounded-full border border-line-strong bg-surface px-3.5 text-sm font-semibold hover:border-ink">{s.name}<span className="ml-1.5 font-normal text-muted">{s.jobs}</span></Link></li>)}
  </ul>
);
const PutNameDown = ({ page }: { page: string }) => (
  <section className="mt-14 rounded-2xl border border-line bg-surface p-5 sm:p-8" aria-labelledby="name-down" data-chat-clear="">
    <h2 id="name-down" className="text-2xl">Want to work at a carnival?</h2>
    <p className="mb-5 mt-1 max-w-2xl text-ink-soft">Put your name down and we&rsquo;ll write to you when carnivals are hiring.</p>
    <WorkSignup page={page} states={STATES} />
  </section>
);
const Official = () => (
  <p className="mt-6 max-w-3xl text-sm text-muted">Most of these are official job orders from the U.S. Department of Labor. A show that wants to bring workers in from abroad has to offer the job here first, and <a className="underline" href={LAW} target="_blank" rel="nofollow noopener">has to hire any qualified U.S. worker who applies</a> until three weeks before the start.</p>
);

// ------------------------------------------------------------------------------ /jobs
export const hubMeta = (jobs: readonly Job[]) => ({
  title: "Carnival Jobs: Rides, Games, Food and Crew",
  description: `${jobs.length ? `${count(jobs.length, "carnival job", "carnival jobs")} with ${count(openings(jobs), "opening", "openings")}, with pay, start date and housing.` : "Jobs with traveling carnivals and fairs, with pay, start date and housing."} Free to apply, and free to post.`,
});
export function JobsHub({ jobs }: { jobs: Job[] }) {
  const states = jobStates(jobs), pay = hourlyRange(jobs), photo = photoFor(["midway"], "jobs")!;
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path: HUB.path, name: "Carnival jobs", description: hubMeta(jobs).description, type: "CollectionPage", crumbs: [HOME, HUB] })} />
      <Breadcrumbs items={[HOME, HUB]} />
      <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1fr_24rem]">
        <div>
          <h1 className="text-4xl sm:text-5xl">{jobs.length ? "Carnivals are hiring" : "Carnival jobs"}</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">{jobs.length ? <>{count(jobs.length, "carnival job", "carnival jobs")} with {count(openings(jobs), "opening", "openings")}, from shows in {count(states.length, "state", "states")}: rides, games, food stands and crew.{pay ? ` The hourly jobs pay ${pay}.` : ""} Most travel with the show, and most give you a place to sleep or help you find one.</> : "Jobs with traveling carnivals and fairs. None are open today; they fill up from November to spring."}</p>
          <p className="mt-5 flex flex-wrap gap-3">{jobs.length > 0 && <a href="#jobs" className="btn-primary inline-flex">See the jobs</a>}<Link href={paths.postJob()} className={`${jobs.length ? "btn-ghost" : "btn-primary"} inline-flex`}>Post a job, free</Link></p>
        </div>
        <figure className="max-lg:hidden"><Picture photo={photo} className="aspect-[3/2] w-full rounded-2xl object-cover" /><figcaption className="mt-2 text-xs text-muted"><PhotoCredit photo={photo} /></figcaption></figure>
      </div>
      {states.length > 1 && (
        <section className="mt-10" aria-labelledby="by-state"><h2 id="by-state" className="text-2xl">By the show&rsquo;s home state</h2><States jobs={jobs} /></section>
      )}
      <div id="jobs" className="scroll-mt-24">
        {JOB_KINDS.map((k) => ({ k, list: jobs.filter((j) => j.kind === k.id) })).filter((x) => x.list.length).map(({ k, list }) => (
          <section key={k.id} className="mt-10" aria-labelledby={`k-${k.id}`}><h2 id={`k-${k.id}`} className="text-2xl">{k.label} <span className="font-sans text-base font-normal text-muted">{list.length}</span></h2><Rows jobs={list.slice(0, 9)} testId="jobs" />{list.length > 9 && <details className="group mt-3"><summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-line-strong bg-surface px-4 font-semibold hover:border-ink group-open:hidden">Show {list.length - 9} more</summary><Rows jobs={list.slice(9)} /></details>}</section>
        ))}
      </div>
      {jobs.some((j) => j.source !== OWN_JOB) && <Official />}
      <PutNameDown page={HUB.path} />
      <Hiring />
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /jobs/{state}
export const stateJobsMeta = (s: State, here: readonly Job[]) => ({
  title: `Carnival Jobs in ${s.name}`,
  description: here.length ? `${count(here.length, "carnival job", "carnival jobs")} with shows based in ${s.name}: ${count(openings(here), "opening", "openings")}, with pay, start date and housing.` : `Jobs with carnivals based in ${s.name}, and shows in other states hiring now, with pay, start date and housing.`,
});
export function StateJobsPage({ state, jobs }: { state: State; jobs: Job[] }) {
  const here = jobs.filter((j) => j.state === state.abbr), path = paths.jobsIn(state.slug), crumbs = [HOME, HUB, { name: state.name, path }];
  const rest = jobs.filter((j) => j.state !== state.abbr);
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path, name: `Carnival jobs in ${state.name}`, description: stateJobsMeta(state, here).description, type: "CollectionPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">Carnival jobs in {state.name}</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">{here.length ? <>{count(here.length, "job", "jobs")} and {count(openings(here), "opening", "openings")} with shows based here. Most travel, so the work may take you to other states.</> : <>No show based in {state.name} has an open job here today. Traveling shows hire from everywhere, so look at the ones below.</>}</p>
      {here.length > 0 && <Rows jobs={here} testId="jobs" />}
      {rest.length > 0 && <section className="mt-12" aria-labelledby="elsewhere"><h2 id="elsewhere" className="text-2xl">{here.length ? "Shows in other states" : "Hiring now"}</h2><Rows jobs={rest.slice(0, here.length ? 6 : 12)} /><States jobs={jobs} but={state.code} /></section>}
      {jobs.some((j) => j.source !== OWN_JOB) && <Official />}
      <PutNameDown page={path} />
      <Hiring />
      {fairsIn(state.code).length > 0 && <p className="mt-8"><Link href={paths.fairsIn(state.slug)} className="font-semibold text-accent-strong hover:underline">Fairs and carnivals in {state.name} <ArrowRightIcon className="inline h-4 w-4" aria-hidden="true" /></Link></p>}
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /jobs/{state}/{title}-{id}
export const jobMeta = (j: Job) => ({
  title: `${j.title.replace(/\b[a-z]/g, (c, at: number) => (/^(and|or|of|for|the|in|at|to)\b/.test(j.title.slice(at)) ? c : c.toUpperCase()))} Job in ${j.city}, ${j.state}`,
  description: `${j.title}${j.company ? ` with ${j.company}` : ""}, based in ${place(j)}. Pay: ${payText(j)}.${j.openings && j.openings > 1 ? ` ${j.openings} openings.` : ""}${j.housing ? (j.source === OWN_JOB ? " Housing." : " Help with housing.") : ""} Apply by ${dayText(j.applyBy)}.`,
});
const Fact = ({ icon: Icon, label, children }: { icon: typeof MapPinIcon; label: string; children: React.ReactNode }) => (
  <div className="flex gap-3"><Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent-strong" aria-hidden="true" /><div><dt className="text-sm text-muted">{label}</dt><dd className="mt-0.5 font-semibold">{children}</dd></div></div>
);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
export function JobPage({ j, jobs, today }: { j: Job; jobs: Job[]; today: string }) {
  const own = j.source === OWN_JOB, open = isOpen(j, today), state = stateOfJob(j), path = jobPath(j), work = workOf(j);
  const crumbs = [HOME, HUB, { name: state.name, path: paths.jobsIn(state.slug) }, { name: j.title, path }];
  const more = moreJobs(j, jobs), photo = photoFor(work.photos, j.id);
  return (
    <Shell>
      <JsonLd nodes={[...pageGraph({ path, name: j.title, description: jobMeta(j).description, crumbs }), ...(own && open ? [jobPostingNode({ path, title: j.title, html: `<p>${esc(j.details ?? "").replace(/\n+/g, "</p><p>")}</p>`, company: j.company, postedOn: j.postedOn, applyBy: j.applyBy, city: j.city, state: j.state, payFrom: j.payFromCents === null ? null : j.payFromCents / 100, payTo: j.payToCents === null ? null : j.payToCents / 100, payPer: j.payPer, openings: j.openings })] : [])]} />
      <Breadcrumbs items={crumbs} />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_24rem] lg:gap-12">
        <div>
          {!own && <p className="flex items-center gap-1.5 font-semibold text-ok"><BadgeCheckIcon className="h-5 w-5" aria-hidden="true" />{OFFICIAL}</p>}
          <h1 className="mt-1 text-4xl">{j.title}</h1>
          <p className="mt-2 text-lg text-ink-soft">{j.company ? <>{j.company}, based in {place(j)}</> : <>{own ? "Based in" : j.travels ? "Travels to fairs and carnivals, based in" : "Fair and carnival work, based in"} {place(j)}</>}</p>
          {!open && <p className="mt-5 rounded-lg border border-line bg-warn-wash px-4 py-3 font-semibold text-warn" role="status" data-testid="job-closed">This job is closed. Look at the open ones below.</p>}
          <p className="mt-6 font-display text-3xl font-bold" data-testid="job-pay">{payText(j)}</p>
          {!own && j.travels && j.payToCents !== null && <p className="text-sm text-ink-soft">It depends on where the show is that week.</p>}
          <dl className="mt-6 grid gap-5 sm:grid-cols-2">
            {j.startsOn && <Fact icon={CalendarDaysIcon} label="Season">{dayText(j.startsOn)}{j.endsOn ? ` to ${dayText(j.endsOn)}` : ""}</Fact>}
            {j.openings && <Fact icon={UsersIcon} label="Openings">{j.openings}</Fact>}
            <Fact icon={BedDoubleIcon} label="A place to sleep">{own ? (j.housing ? "Yes" : "No") : j.housing ? "Provided, or they help you find one" : "Not in the order; ask"}</Fact>
            <Fact icon={TruckIcon} label="Travel">{j.travels ? "Yes, with the show" : "No, one place"}</Fact>
            {j.hours && <Fact icon={ClockIcon} label="Hours">About {j.hours} a week</Fact>}
            {j.experienceMonths !== null && <Fact icon={GraduationCapIcon} label="Experience">{j.experienceMonths ? `${j.experienceMonths} months` : "None needed"}</Fact>}
          </dl>
          {open && !own && j.url && (
            <div className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-6" data-testid="job-apply">
              <h2 className="text-xl">How to apply</h2>
              <p className="mt-2 text-ink-soft">The show&rsquo;s name, phone number and email are on the government&rsquo;s page for this job. Call them and say you saw the job order. Until <strong className="text-ink">{dayText(j.applyBy)}</strong> they <a className="underline" href={LAW} target="_blank" rel="nofollow noopener">have to hire any qualified U.S. worker who applies</a>.</p>
              <a href={j.url} target="_blank" rel="nofollow noopener" className="btn-primary mt-4 inline-flex">Get the phone number and apply</a>
              <p className="mt-3 text-xs text-muted">Opens SeasonalJobs.dol.gov, U.S. Department of Labor. Job order {j.url.split("/").at(-1)}.</p>
            </div>
          )}
          {j.details && <section className="mt-8" aria-labelledby="about"><h2 id="about" className="text-2xl">About the job</h2><p className="mt-3 whitespace-pre-line leading-relaxed">{j.details}</p></section>}
          <section className="mt-8" aria-labelledby="work">
            <h2 id="work" className="text-2xl">What this kind of work is like</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink-soft">{work.does.map((d) => <li key={d}>{d}</li>)}</ul>
            <p className="mt-3 text-ink-soft">Fairs are busiest in the evening and on weekends, you work outside in all weather, and moving days are long. Ask what a rainy day pays, what the bed costs and how often you get paid.</p>
          </section>
          {open && own && <section className="mt-10 rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="apply" data-chat-clear><h2 id="apply" className="text-2xl">Apply for this job</h2><p className="mb-5 mt-1 text-ink-soft">Open until {dayText(j.applyBy)}.</p><ApplyForm jobId={j.id} states={STATES} yesNo={YES_NO} experience={EXPERIENCE} startWhen={START_WHEN} /></section>}
        </div>
        {photo && <figure><Picture photo={photo} className="aspect-[3/2] w-full rounded-2xl object-cover" /><figcaption className="mt-2 text-xs text-muted">Not this show. <PhotoCredit photo={photo} /></figcaption></figure>}
      </div>
      {more.length > 0 && <section className="mt-12" aria-labelledby="more"><h2 id="more" className="text-2xl">More carnival jobs</h2><Rows jobs={more} testId="more-jobs" /></section>}
      <p className="mt-8"><Link href={paths.jobs()} className="font-semibold text-accent-strong hover:underline">All carnival jobs <ArrowRightIcon className="inline h-4 w-4" aria-hidden="true" /></Link></p>
      <Hiring />
    </Shell>
  );
}
