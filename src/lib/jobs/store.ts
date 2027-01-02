/**
 * Carnival jobs (founder, 2027-01-02: "Build the job board"). Two kinds of ads stand next to each other: official job
 * orders from the U.S. Department of Labor's daily file (feed.ts) and ads employers place with us (own.ts). Everything in
 * the `jobs` table may be shown once its status is "up"; who placed an ad is in `job_posters` and never on a page.
 */
import type { AccessDb, Row, Sql } from "../access/db";
import { paths } from "../seo/routes";
import { titleSlug } from "../sale/titles";
import { US_STATES } from "../taxonomy/states";
import { kindById } from "./kinds";

export const DOL = "dol", OWN_JOB = "own";
export type PayPer = "hour" | "day" | "week" | "month";
export interface Job {
  id: string;
  source: string;
  kind: string;
  title: string;
  details: string | null;
  /** Ads placed with us, when the employer wants it on the ad. Official orders name theirs on the government's page. */
  company: string | null;
  city: string;
  /** Two letters, upper case. */
  state: string;
  travels: boolean;
  housing: boolean;
  payFromCents: number | null;
  payToCents: number | null;
  payPer: PayPer;
  openings: number | null;
  hours: number | null;
  experienceMonths: number | null;
  startsOn: string | null;
  endsOn: string | null;
  applyBy: string;
  url: string | null;
  postedOn: string;
  endedAt: string | null;
}
export const today = (now = new Date()) => now.toISOString().slice(0, 10);

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const str = (v: unknown) => (v === null || v === undefined || v === "" ? null : String(v));
export const toJob = (r: Row): Job => ({
  id: String(r.id), source: String(r.source), kind: String(r.kind), title: String(r.title), details: str(r.details), company: str(r.company), city: String(r.city), state: String(r.state),
  travels: Number(r.travels) === 1, housing: Number(r.housing) === 1, payFromCents: num(r.pay_from_cents), payToCents: num(r.pay_to_cents), payPer: String(r.pay_per) as PayPer, openings: num(r.openings), hours: num(r.hours), experienceMonths: num(r.experience_months),
  startsOn: str(r.starts_on), endsOn: str(r.ends_on), applyBy: String(r.apply_by), url: str(r.url), postedOn: String(r.posted_on), endedAt: str(r.ended_at),
});

/** Open ones: ads placed with us first, then the newest. */
export async function openJobs(db: Sql, day = today()): Promise<Job[]> {
  const rows = await db.query(`SELECT * FROM jobs WHERE status = 'up' AND ended_at IS NULL AND apply_by >= ? ORDER BY CASE WHEN source = 'own' THEN 0 ELSE 1 END, posted_on DESC, id`, [day]);
  return rows.map(toJob);
}
/** One that was up, open or not. An ad still waiting, or turned down, is nobody's business. */
export async function shownJob(db: Sql, id: string): Promise<Job | null> {
  const r = (await db.query(`SELECT * FROM jobs WHERE id = ? AND status IN ('up', 'down')`, [id]))[0];
  return r ? toJob(r) : null;
}
export const isOpen = (j: Job, day = today()) => !j.endedAt && j.applyBy >= day;

export const stateOfJob = (j: Pick<Job, "state">) => US_STATES.find((s) => s.abbr === j.state)!;
export const jobPath = (j: Pick<Job, "id" | "state" | "title" | "city">) => paths.job(stateOfJob(j).slug, titleSlug(`${j.title} ${j.city}`), j.id);

const money = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
/** "$11.99 to $18.68 an hour". */
export function payText(j: Pick<Job, "payFromCents" | "payToCents" | "payPer">): string {
  if (j.payFromCents === null) return "Ask the employer";
  const per = { hour: "an hour", day: "a day", week: "a week", month: "a month" }[j.payPer];
  return `${money(j.payFromCents)}${j.payToCents && j.payToCents > j.payFromCents ? ` to ${money(j.payToCents)}` : ""} ${per}`;
}
/** What the ads that pay by the hour say, lowest to highest. */
export function hourlyRange(jobs: readonly Job[]): string | null {
  const pay = jobs.filter((j) => j.payPer === "hour" && j.payFromCents !== null);
  return pay.length < 3 ? null : `${money(Math.min(...pay.map((j) => j.payFromCents!)))} to ${money(Math.max(...pay.map((j) => j.payToCents ?? j.payFromCents!)))} an hour`;
}
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const dayText = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}, ${d.slice(0, 4)}`;
export const openings = (jobs: readonly Job[]) => jobs.reduce((n, j) => n + (j.openings ?? 1), 0);
export const jobStates = (jobs: readonly Job[]) => US_STATES.filter((s) => jobs.some((j) => j.state === s.abbr)).map((s) => ({ ...s, jobs: jobs.filter((j) => j.state === s.abbr).length }));
/** Others to look at: the same state first, then the same work. */
export const moreJobs = (j: Job, all: readonly Job[], n = 6): Job[] => {
  const rest = all.filter((o) => o.id !== j.id), near = rest.filter((o) => o.state === j.state);
  return [...near, ...rest.filter((o) => o.kind === j.kind && !near.includes(o))].slice(0, n);
};
export const workOf = (j: Job) => kindById(j.kind);

export type NewJobRow = Omit<Job, "endedAt"> & { ref: string; status: "waiting" | "up" };
const COLUMNS = "id, source, source_ref, status, kind, title, details, company, city, state, travels, housing, pay_from_cents, pay_to_cents, pay_per, openings, hours, experience_months, starts_on, ends_on, apply_by, url, posted_on, first_seen_at, last_seen_at";
const REFRESH = ["kind", "title", "city", "state", "travels", "housing", "pay_from_cents", "pay_to_cents", "pay_per", "openings", "hours", "experience_months", "starts_on", "ends_on", "apply_by", "url", "posted_on", "last_seen_at"];
/** Adds new ones and refreshes those we have. */
export async function saveJobs(db: AccessDb | Sql, rows: readonly NewJobRow[], seenAt: string): Promise<void> {
  for (let i = 0; i < rows.length; i += 30) {
    const chunk = rows.slice(i, i + 30);
    await db.query(
      `INSERT INTO jobs (${COLUMNS}) VALUES ${chunk.map(() => `(${Array(25).fill("?").join(", ")})`).join(", ")} ON CONFLICT (id) DO UPDATE SET ${REFRESH.map((c) => `${c} = excluded.${c}`).join(", ")}`,
      chunk.flatMap((j) => [j.id, j.source, j.ref, j.status, j.kind, j.title, j.details, j.company, j.city, j.state, j.travels ? 1 : 0, j.housing ? 1 : 0, j.payFromCents, j.payToCents, j.payPer, j.openings, j.hours, j.experienceMonths, j.startsOn, j.endsOn, j.applyBy, j.url, j.postedOn, seenAt, seenAt]),
    );
  }
}
