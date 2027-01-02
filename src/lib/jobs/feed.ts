/**
 * Official carnival job orders. Shows that want to bring seasonal workers in from abroad (H-2B) must first offer the jobs
 * here: the order goes on SeasonalJobs.dol.gov with pay, dates and the number of openings, and until 21 days before the
 * start any qualified U.S. worker who applies has to be hired (20 CFR 655.20(t)). The Department of Labor publishes the
 * orders as a daily file for other job sites to re-publish (seasonaljobs.dol.gov/feeds).
 *
 * We take the facts only. The employer's name, people, phone numbers and email addresses in the file are never kept: they
 * are on the government's page, which every ad links to.
 */
import { nowIso, type AccessDb } from "../access/db";
import { sendNow, teamAddress } from "../access/email";
import { US_STATES } from "../taxonomy/states";
import { kindById } from "./kinds";
import { DOL, saveJobs, today, type NewJobRow, type PayPer } from "./store";

/** A file holds the orders accepted in the 20 days before its date; an order is open for about 70 days. */
const BACK = [0, 20, 40, 60];
export const fileUrl = (day: string) => `https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/h2b/${day}`;
const back = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10);
const MAX_BYTES = 30_000_000;

type Order = Record<string, unknown>;
const s = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).replace(/\s+/g, " ").trim() : "");
const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** "20-Feb-2027" */
const date = (v: unknown): string | null => {
  const m = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(s(v)), mon = m ? MON.indexOf(m[2].toLowerCase()) : -1;
  return m && mon >= 0 ? `${m[3]}-${String(mon + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
};
const cents = (v: unknown) => { const n = Number(s(v)); return s(v) && n > 0 && n < 100_000 ? Math.round(n * 100) : null; };
const whole = (v: unknown) => { const n = Number(s(v)); return s(v) && Number.isInteger(n) && n >= 0 && n < 10_000 ? n : null; };
/** "PLEASANT GROVE" and "pleasant grove " both become "Pleasant Grove"; "McAllen" stays. */
const town = (v: unknown) => { const t = s(v); return t === t.toUpperCase() || t === t.toLowerCase() ? t.toLowerCase().replace(/(^|[\s.'-])\p{L}/gu, (c) => c.toUpperCase()) : t; };

const SHOW = /\bcarnivals?\b|\bamusement rides?\b|\bmobile (food )?concession/i;
/** Shows, parks, fairs and the food stands that travel with them. The word alone isn't enough: a hotel may mention one too. */
const TRADE = /^(7139|7111|7113|7131|7223)/;
const kindOfWork = (soc: string) => (soc.startsWith("39-") ? "rides" : soc.startsWith("35-") ? "food" : soc.startsWith("53-3") ? "driver" : soc.startsWith("49-") || soc.startsWith("47-2111") ? "mechanic" : "crew");

/** One order as a job, or null when it isn't carnival work or misses what an ad needs. */
export function readOrder(o: Order): NewJobRow | null {
  const ref = s(o.caseNumber);
  const words = [o.tempneedJobtitle, o.jobDuties, o.tempneedDescription].map(s).join(" ");
  if (!/^H-400-\d{5}-\d{6}$/.test(ref) || !(TRADE.test(s(o.empNaics)) || /\bcarnival/i.test(s(o.tempneedJobtitle))) || !SHOW.test(words)) return null;
  const where = s(o.jobState).toLowerCase(), state = US_STATES.find((x) => x.abbr.toLowerCase() === where || x.name.toLowerCase() === where);
  const startsOn = date(o.tempneedStart), city = town(o.jobCity), from = cents(o.wageFrom), to = cents(o.wageTo);
  const per = ({ hour: "hour", week: "week", month: "month" } as Record<string, PayPer>)[s(o.wagePer).toLowerCase()];
  if (!state || !startsOn || !/^\p{L}[\p{L} .'-]{1,60}$/u.test(city) || from === null || !per) return null;
  const kind = kindById(kindOfWork(s(o.tempneedSoc)));
  return {
    id: `g${ref.replace(/\D/g, "").slice(3)}`, ref, source: DOL, status: "up", kind: kind.id, title: kind.title, details: null, company: null, city, state: state.abbr,
    travels: s(o.jobMultiplesites) === "1", housing: s(o.recIsLodging) === "1", payFromCents: from, payToCents: to !== null && to > from ? to : null, payPer: per,
    openings: whole(o.tempneedWkrPos) || null, hours: whole(o.jobHoursTotal) || null, experienceMonths: whole(o.jobMinexpmonths),
    startsOn, endsOn: date(o.tempneedEnd), applyBy: back(startsOn, 21), url: `https://seasonaljobs.dol.gov/jobs/${ref}`, postedOn: s(o.dateAcceptanceLtrIssued).slice(0, 10) || today(),
  };
}

/** The only file in a zip, as a stream of text: unpacked it is too big to hold in a Worker's memory. */
export function unzipText(zip: Uint8Array): ReadableStream<string> {
  const v = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let end = zip.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip file");
  const entry = v.getUint32(end + 16, true);
  if (v.getUint32(entry, true) !== 0x02014b50) throw new Error("the zip file is damaged");
  const method = v.getUint16(entry + 10, true), size = v.getUint32(entry + 20, true), at = v.getUint32(entry + 42, true);
  const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
  const body = new Blob([zip.slice(from, from + size)]).stream();
  const raw = method === 0 ? body : body.pipeThrough(new DecompressionStream("deflate-raw") as unknown as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>);
  return raw.pipeThrough(new TextDecoderStream() as unknown as ReadableWritablePair<string, Uint8Array<ArrayBuffer>>);
}
/** The objects of a long JSON list, one after the other. */
export async function* objectsOf(text: ReadableStream<string>): AsyncGenerator<Order> {
  let depth = 0, inString = false, escaped = false, held = "";
  const reader = text.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    let from = 0;
    for (let i = 0; i < value.length; i++) {
      const c = value.charCodeAt(i);
      if (inString) {
        if (escaped) escaped = false;
        else if (c === 92) escaped = true;
        else if (c === 34) inString = false;
      } else if (c === 34) inString = true;
      else if (c === 123) { if (depth++ === 0) { held = ""; from = i; } }
      else if (c === 125 && --depth === 0) { yield JSON.parse(held + value.slice(from, i + 1)) as Order; held = ""; from = i + 1; }
    }
    if (depth > 0) held += value.slice(from);
  }
  if (depth !== 0 || inString) throw new Error("the file was cut short");
}

export async function readFeed(day: string, f: typeof fetch = fetch): Promise<{ orders: number; jobs: NewJobRow[] }> {
  const found = new Map<string, NewJobRow>();
  let orders = 0;
  for (const n of BACK) {
    const res = await f(fileUrl(back(day, n)), { headers: { "User-Agent": "Mozilla/5.0 (compatible; RideListingsBot/1.0)" }, signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const zip = new Uint8Array(await res.arrayBuffer());
    if (zip.length > MAX_BYTES) throw new Error(`${zip.length} bytes is more than we take`);
    for await (const o of objectsOf(unzipText(zip))) {
      orders++;
      const j = readOrder(o);
      // The newest file comes first and wins.
      if (j && !found.has(j.id)) found.set(j.id, j);
    }
  }
  return { orders, jobs: [...found.values()] };
}

const JOB = "jobs-feed", EVERY_MS = 22 * 3600e3, RETRY_MS = 3600e3;
interface State { lastGoodAt: string | null; orders: number; jobs: number; error: string | null }
/** Once a day, asked every ten minutes by the site's schedule. A file that can't be read changes nothing. */
export async function scanJobs(db: AccessDb, opts: { fetch?: typeof fetch; now?: Date; send?: typeof sendNow } = {}): Promise<{ ran: boolean } & Partial<State>> {
  const now = opts.now ?? new Date(), started = now.toISOString();
  const row = (await db.query(`SELECT started_at, result FROM access_job_runs WHERE name = ?`, [JOB]))[0];
  const before = row?.result ? (JSON.parse(String(row.result)) as State) : null;
  if (row && (now.getTime() - Date.parse(String(row.started_at)) < RETRY_MS || (before?.lastGoodAt && now.getTime() - Date.parse(before.lastGoodAt) < EVERY_MS))) return { ran: false };
  // Two copies of the site may be asked at once: only the one that changes the row reads the files.
  const mine = row
    ? await db.query(`UPDATE access_job_runs SET started_at = ?, finished_at = NULL WHERE name = ? AND started_at = ? RETURNING name`, [started, JOB, row.started_at])
    : await db.query(`INSERT INTO access_job_runs (name, started_at) VALUES (?, ?) ON CONFLICT (name) DO NOTHING RETURNING name`, [JOB, started]);
  if (!mine.length) return { ran: false };
  let state: State;
  try {
    const { orders, jobs } = await readFeed(today(now), opts.fetch);
    if (!orders) throw new Error("the files were empty");
    await saveJobs(db, jobs, started);
    state = { lastGoodAt: started, orders, jobs: jobs.length, error: null };
  } catch (e) {
    const error = (e as Error).message.slice(0, 300);
    console.error("[jobs] reading the government's file failed:", error);
    state = { lastGoodAt: before?.lastGoodAt ?? null, orders: 0, jobs: before?.jobs ?? 0, error };
    const text = `The government's daily list of seasonal jobs couldn't be read (${error}). The jobs we have stay up until their last day to apply, and the site tries again every hour. You get this email once, not at every try.`;
    if (!before?.error) await (opts.send ?? sendNow)(teamAddress(), { subject: "Jobs: the government's daily list couldn't be read", text, html: `<p>${text.replace(/[&<>]/g, " ")}</p>` }, `jobs-feed-failed:${started.slice(0, 10)}`).catch(() => undefined);
  }
  await db.query(`UPDATE access_job_runs SET finished_at = ?, result = ? WHERE name = ?`, [nowIso(), JSON.stringify(state), JOB]);
  return { ran: true, ...state };
}
