/**
 * Job ads employers place with us, free (founder, 2027-01-02). Like the for-sale ads: a person on the team puts each one
 * up, and the employer's name, phone and email are never on a page. Somebody who applies fills in the form on the ad and
 * the answers go to the employer's email. Pay is required: it is what people ask first, and several states demand it.
 */
import crypto from "node:crypto";
import { nowIso, type AccessDb, type Sql } from "../access/db";
import { AnswerError, type Option } from "../access/qualify";
import { sessionSecret } from "../access/session";
import { cleanPhone } from "../leads/phone";
import { describe, mayDecide, type Decision, type Who } from "../sale/own";
import { cleanTitle, withoutContacts } from "../sale/titles";
import { US_STATES } from "../taxonomy/states";
import { JOB_KINDS } from "./kinds";
import { OWN_JOB, saveJobs, today, toJob, type Job, type PayPer } from "./store";

/** Who may do what with an ad is the same rule as for equipment ads. */
export { mayDecide, type Decision } from "../sale/own";

/** An ad comes down by itself after this long. */
export const JOB_DAYS = 60;
export const PAY_PER: Option[] = [{ id: "hour", label: "An hour" }, { id: "day", label: "A day" }, { id: "week", label: "A week" }, { id: "month", label: "A month" }];
/** Outside these a number is a typing mistake, in dollars. */
const SANE: Record<string, [number, number]> = { hour: [2, 250], day: [20, 2_500], week: [100, 12_000], month: [400, 50_000] };
export const YES_NO: Option[] = [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }];

export type JobStatus = "waiting" | "up" | "declined" | "down";
export interface Poster { name: string; phone: string; email: string }
export type NewJob = Pick<Job, "kind" | "title" | "details" | "company" | "city" | "state" | "travels" | "housing" | "payFromCents" | "payToCents" | "payPer" | "openings" | "startsOn"> & Poster;
export type OwnJob = Job & Poster & { status: JobStatus };

const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const person = (raw: Record<string, unknown>): Poster => {
  const email = line(raw.email, 200).toLowerCase(), phone = cleanPhone(line(raw.phone, 40)), name = line(raw.name, 120);
  if (!/\p{L}{2}/u.test(name)) throw new AnswerError("name");
  if (!phone) throw new AnswerError("phone");
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) throw new AnswerError("email");
  return { name, phone, email };
};
const pick = (field: string, v: unknown, options: readonly Option[]) => { const id = line(v, 40); if (!options.some((o) => o.id === id)) throw new AnswerError(field); return id; };
const dollars = (v: unknown, per: string, field: string): number | null => {
  const t = line(v, 20).replace(/[$,\s]/g, "");
  if (!t) return null;
  const n = Number(t), [low, high] = SANE[per];
  if (!/^\d+(\.\d{1,2})?$/.test(t) || n < low || n > high) throw new AnswerError(field);
  return Math.round(n * 100);
};

export function readJob(raw: Record<string, unknown>, day = today()): NewJob {
  const title = cleanTitle(line(raw.title, 100)), details = describe(raw.details), city = withoutContacts(line(raw.city, 80)).trim();
  if (title.length < 3) throw new AnswerError("title");
  const kind = pick("kind", raw.kind, JOB_KINDS), payPer = pick("per", raw.per, PAY_PER) as PayPer;
  const payFromCents = dollars(raw.payFrom, payPer, "pay"), payToCents = dollars(raw.payTo, payPer, "pay");
  if (payFromCents === null || (payToCents !== null && payToCents < payFromCents)) throw new AnswerError("pay");
  if (city.length < 2) throw new AnswerError("city");
  const state = line(raw.state, 2).toUpperCase();
  if (!US_STATES.some((s) => s.abbr === state)) throw new AnswerError("state");
  const travels = pick("travels", raw.travels, YES_NO) === "yes", housing = pick("housing", raw.housing, YES_NO) === "yes";
  const many = line(raw.openings, 6), openings = many ? Number(many) : null;
  if (openings !== null && !(Number.isInteger(openings) && openings > 0 && openings < 1000)) throw new AnswerError("openings");
  const startsOn = line(raw.starts, 10) || null;
  if (startsOn && (!/^\d{4}-\d{2}-\d{2}$/.test(startsOn) || Number.isNaN(Date.parse(startsOn)) || startsOn < day || startsOn > `${Number(day.slice(0, 4)) + 2}`)) throw new AnswerError("starts");
  if (details.length < 20) throw new AnswerError("details");
  const who = person(raw);
  if (raw.fair !== "yes") throw new AnswerError("fair");
  return { kind, title, details, company: withoutContacts(line(raw.company, 120)).trim() || null, city, state, travels, housing, payFromCents, payToCents: payToCents === payFromCents ? null : payToCents, payPer, openings, startsOn, ...who };
}

export const EXPERIENCE: Option[] = [{ id: "none", label: "None yet, I can learn" }, { id: "some", label: "One season" }, { id: "more", label: "Two seasons or more" }];
export const START_WHEN: Option[] = [{ id: "now", label: "Right away" }, { id: "month", label: "Within a month" }, { id: "season", label: "When the season starts" }];
export interface Application extends Poster { jobId: string; state: string | null; adult: string; experience: string; startWhen: string; details: string | null }
export function readApplication(raw: Record<string, unknown>): Application {
  const jobId = line(raw.job, 20);
  if (!isJobId(jobId)) throw new AnswerError("job");
  const state = line(raw.state, 2).toUpperCase();
  return { jobId, ...person(raw), state: US_STATES.some((s) => s.abbr === state) ? state : null, adult: pick("adult", raw.adult, YES_NO), experience: pick("experience", raw.experience, EXPERIENCE), startWhen: pick("startWhen", raw.startWhen, START_WHEN), details: line(raw.details, 1500) || null };
}

const PROBLEMS: Record<string, string> = {
  title: "Say what the job is.",
  details: "Tell people a bit more about the work. Two or three sentences are enough.",
  pay: "Type the pay as a number that fits, like 14 or 14.50. Leave the second box empty if everybody starts at the same pay.",
  openings: "Type how many people you need, like 5, or leave it empty.",
  starts: "Choose a start date from today on, or leave it empty.",
  city: "Enter the town the job is in, or where the show is based.",
  state: "Choose the state.",
  fair: "Tick the box to say the job is real and paid and nobody pays to apply.",
  email: "Check your email address and try again.",
  phone: "Check your phone number. We need a real one, with the area code.",
  name: "Enter your name.",
  job: "This job is closed. Please look at the others.",
};
export const jobProblem = (field: string) => PROBLEMS[field] ?? "One answer is missing. Please check the form and send it again.";

export const newJobId = () => `j${crypto.randomInt(100_000_000, 999_999_999)}`;
export const isJobId = (id: string) => /^j\d{9}$/.test(id);
export async function saveJob(db: AccessDb, id: string, j: NewJob, at = nowIso()): Promise<void> {
  const { name, phone, email, ...ad } = j;
  await db.transaction(async (tx) => {
    await saveJobs(tx, [{ ...ad, id, source: OWN_JOB, ref: id, status: "waiting", hours: null, experienceMonths: null, endsOn: null, applyBy: lastDay(at), url: null, postedOn: at.slice(0, 10) }], at);
    await tx.query(`INSERT INTO job_posters (job_id, name, phone, email, created_at) VALUES (?, ?, ?, ?, ?)`, [id, name, phone, email, at]);
  });
}
const lastDay = (at: string) => new Date(Date.parse(at) + JOB_DAYS * 864e5).toISOString().slice(0, 10);
export async function ownJob(db: Sql, id: string): Promise<OwnJob | null> {
  const r = (await db.query(`SELECT j.*, p.name, p.phone, p.email FROM jobs j JOIN job_posters p ON p.job_id = j.id WHERE j.id = ? AND j.source = 'own'`, [id]))[0];
  return r ? { ...toJob(r), status: String(r.status) as JobStatus, name: String(r.name), phone: String(r.phone), email: String(r.email) } : null;
}
export const saveApplication = (db: Sql, a: Application, id: string = crypto.randomUUID()) =>
  db.query(`INSERT INTO job_applications (id, job_id, name, phone, email, state, adult, experience, start_when, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [id, a.jobId, a.name, a.phone, a.email, a.state, a.adult, a.experience, a.startWhen, a.details, nowIso()]);

/** Opens one job ad for one side. Sent by email only; made from the site's secret, so it can't be guessed. */
export const jobKey = (id: string, who: Who) => crypto.createHmac("sha256", sessionSecret()).update(`job:${who}:${id}`).digest("base64url").slice(0, 32);
export function whoseKey(id: string, key: string): Who | null {
  for (const who of ["team", "seller"] as const) {
    const right = Buffer.from(jobKey(id, who)), got = Buffer.from(key);
    if (right.length === got.length && crypto.timingSafeEqual(right, got)) return who;
  }
  return null;
}
/** The team decides anything; the employer ("seller" in the shared rules) can only take the ad down. True when it changed something. */
export async function decideJob(db: AccessDb, job: OwnJob, who: Who, to: Decision, at = nowIso()): Promise<boolean> {
  if (!mayDecide(who, job.status, to)) return false;
  return db.transaction(async (tx) => {
    const changed = to === "up"
      ? await tx.query(`UPDATE jobs SET status = 'up', ended_at = NULL, posted_on = ?, apply_by = ? WHERE id = ? AND status = ? RETURNING id`, [at.slice(0, 10), lastDay(at), job.id, job.status])
      : await tx.query(`UPDATE jobs SET status = ?, ended_at = ? WHERE id = ? AND status = ? RETURNING id`, [to, at, job.id, job.status]);
    if (changed.length) await tx.query(`UPDATE job_posters SET decided_at = ? WHERE job_id = ?`, [at, job.id]);
    return changed.length > 0;
  });
}
