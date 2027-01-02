/** The job board (founder, 2027-01-02): official job orders as facts only, and ads employers place with us, checked by a person first. */
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import zlib from "node:zlib";
import { hubMeta, jobMeta, JobPage, JobsHub, StateJobsPage } from "@/components/jobs/JobPages";
import type { AccessDb } from "@/lib/access/db";
import { objectsOf, readOrder, scanJobs, unzipText } from "@/lib/jobs/feed";
import { jobGate, jobRoutes } from "@/lib/jobs/gate";
import { JOB_KINDS } from "@/lib/jobs/kinds";
import { decideJob, JOB_DAYS, jobKey, ownJob, readApplication, readJob, whoseKey } from "@/lib/jobs/own";
import { hourlyRange, isOpen, jobPath, openJobs, payText, shownJob, today } from "@/lib/jobs/store";
import { photoFor } from "@/lib/photos";
import { paths } from "@/lib/seo/routes";
import { US_STATES } from "@/lib/taxonomy/states";

const SITE = "https://carnivalriderental.us";
const on = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dol = (d: string) => `${d.slice(8)}-${MON[Number(d.slice(5, 7)) - 1]}-${d.slice(0, 4)}`;

/** A made-up order in the government's shape. */
const ORDER = {
  caseNumber: "H-400-26342-000001", empNaics: "711190", empBusinessName: "Sunny Shows LLC", empTradeName: "SUNNY SHOWS", empPocFirstname: "Pat", empPhone: "+13525550199", recApplyPhone: "+13525550199", recApplyEmail: "jobs@sunnyshows.example", recApplyUrl: "https://sunnyshows.example",
  tempneedJobtitle: "Amusement & Recreation Attendant", tempneedSoc: "39-3091", jobDuties: 'Set up and tear down {rides} for Sunny Shows, a "traveling" carnival. Call Pat.', tempneedStart: dol(on(60)), tempneedEnd: dol(on(300)),
  jobCity: "OCALA", jobState: "FL", wageFrom: "12.5", wageTo: "15", wagePer: "Hour", tempneedWkrPos: "20", jobHoursTotal: "40", jobMinexpmonths: "0", jobMultiplesites: "1", recIsLodging: "1", dateAcceptanceLtrIssued: `${on(-3)}T00:00:00Z`,
};
const HIDDEN = /sunny|\bpat\b|555-?0199|sunnyshows/i;
const GOOD = { title: "RIDE OPERATOR FOR THE SEASON", kind: "rides", payFrom: "$14", payTo: "18", per: "hour", city: "Ocala", state: "FL", travels: "yes", housing: "yes", openings: "5", starts: on(30), details: "Run a ride six days a week. We teach you.\nCall me at 352-228-0142 or boss@showfolks.example", company: "", name: "Sam Boss", phone: "352 228 0142", email: "Sam.Boss@Fastmail.com", fair: "yes" };
const PRIVATE = /Sam Boss|228-?0142|fastmail|showfolks/i;
const APPLY = { name: "Alex Worker", phone: "614 228 0177", email: "alex.worker@fastmail.com", state: "OH", adult: "yes", experience: "none", startWhen: "now", details: "I can drive a forklift." };

/** A zip with one deflated file, as the government sends it. */
const zip = (text: string): Uint8Array => {
  const name = Buffer.from("list.json"), raw = Buffer.from(text), body = zlib.deflateRawSync(raw);
  const local = Buffer.alloc(30), central = Buffer.alloc(46), end = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8); local.writeUInt32LE(body.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(name.length, 26);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(8, 10); central.writeUInt32LE(body.length, 20); central.writeUInt32LE(raw.length, 24); central.writeUInt16LE(name.length, 28);
  const at = 30 + name.length + body.length;
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(46 + name.length, 12); end.writeUInt32LE(at, 16);
  return new Uint8Array(Buffer.concat([local, name, body, central, name, end]));
};
const serve = (orders: unknown[]) => (async () => new Response(zip(JSON.stringify(orders)) as BodyInit)) as unknown as typeof fetch;

let db: AccessDb;
const post = async (route: "post" | "decide" | "apply", fields: Record<string, string>) => {
  const { POST } = route === "post" ? await import("@/app/api/jobs/post/route") : route === "apply" ? await import("@/app/api/jobs/apply/route") : await import("@/app/api/jobs/decide/route");
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  return POST(new Request(`${SITE}/api/jobs/${route}`, { method: "POST", headers: { origin: SITE, accept: "application/json" }, body: form }));
};
const latest = async () => (await ownJob(db, String((await db.query(`SELECT job_id FROM job_posters ORDER BY created_at DESC LIMIT 1`))[0].job_id)))!;

beforeEach(async () => {
  for (const [k, v] of Object.entries({ APP_ENV: "development", DATABASE_PATH: ":memory:", ACCESS_DATABASE_URL: "", ACCESS_RATE_LIMIT: "off", EMAILIT_API_KEY: "", RESEND_API_KEY: "", ACCESS_SESSION_SECRET: "a-test-secret-long-enough" })) vi.stubEnv(k, v);
  db = await (await import("@/lib/access/db")).accessDb();
  for (const t of ["jobs", "job_posters", "job_applications", "access_job_runs"]) await db.query(`DELETE FROM ${t}`);
});

describe("official job orders", () => {
  it("keeps the facts and never who the employer is", () => {
    const j = readOrder(ORDER)!;
    expect(j).toMatchObject({ id: "g26342000001", kind: "rides", title: "Ride and game worker", city: "Ocala", state: "FL", payFromCents: 1250, payToCents: 1500, payPer: "hour", openings: 20, hours: 40, experienceMonths: 0, travels: true, housing: true, startsOn: on(60), applyBy: on(39), url: "https://seasonaljobs.dol.gov/jobs/H-400-26342-000001" });
    expect(JSON.stringify(j)).not.toMatch(HIDDEN);
  });
  it("takes carnival work only", () => {
    const not = (o: object) => expect(readOrder({ ...ORDER, ...o }), JSON.stringify(o)).toBeNull();
    not({ jobDuties: "Clean hotel rooms.", tempneedDescription: "A resort." });
    not({ empNaics: "721110" });
    not({ caseNumber: "JO-A-300-26342-000001" });
    not({ jobState: "ZZ" });
    not({ wageFrom: "" });
    expect(readOrder({ ...ORDER, empNaics: "445292", tempneedJobtitle: "Carnival Worker" })).not.toBeNull();
    expect(readOrder({ ...ORDER, tempneedSoc: "35-3023", jobDuties: "Mobile food concessions at fairs" })!.kind).toBe("food");
  });
  it("unpacks the file piece by piece, and notices one that was cut short", async () => {
    const got = [];
    for await (const o of objectsOf(unzipText(zip(JSON.stringify([ORDER, { a: { b: "}" } }, { c: '\\"{' }]))))) got.push(o);
    expect(got).toEqual([ORDER, { a: { b: "}" } }, { c: '\\"{' }]);
    await expect((async () => { for await (const o of objectsOf(unzipText(zip('[{"a":1},{"b"')))) void o; })()).rejects.toThrow("cut short");
    expect(() => unzipText(new Uint8Array(60))).toThrow("zip");
  });
  it("reads it once a day, tells the team once when it can't, and keeps what it has", async () => {
    const now = new Date(), later = (h: number) => new Date(now.getTime() + h * 3600e3), send = vi.fn(async () => undefined) as never;
    expect(await scanJobs(db, { fetch: serve([ORDER]), now, send })).toMatchObject({ ran: true, orders: 4, jobs: 1, error: null });
    expect(await scanJobs(db, { fetch: serve([ORDER]), now: later(3), send })).toEqual({ ran: false });
    const down = (async () => new Response("", { status: 503 })) as unknown as typeof fetch;
    expect(await scanJobs(db, { fetch: down, now: later(24), send })).toMatchObject({ ran: true, error: "HTTP 503" });
    expect(await scanJobs(db, { fetch: down, now: later(25.5), send })).toMatchObject({ ran: true, error: "HTTP 503" });
    expect(send).toHaveBeenCalledTimes(1);
    expect(await openJobs(db)).toHaveLength(1);
  });
  it("is open until three weeks before the start, and stays readable after", async () => {
    await scanJobs(db, { fetch: serve([ORDER, { ...ORDER, caseNumber: "H-400-26342-000002", tempneedStart: dol(on(20)) }]) });
    expect((await openJobs(db)).map((j) => j.id)).toEqual(["g26342000001"]);
    const closed = (await shownJob(db, "g26342000002"))!;
    expect(isOpen(closed)).toBe(false);
    expect(jobGate({ closed: true }).reasons).toContain("the job is closed");
    expect((await jobRoutes(db)).map((r) => r.path)).toEqual(["/jobs", "/jobs/post", "/jobs/florida", "/jobs/florida/ride-and-game-worker-ocala-g26342000001"]);
  });
  it("has a page with the facts, the link to the government's page and the rule, and no employer", async () => {
    await scanJobs(db, { fetch: serve([ORDER]) });
    const jobs = await openJobs(db), [j] = jobs;
    const html = renderToStaticMarkup(JobPage({ j, jobs, today: today() }));
    for (const words of ["Official job order", "$12.50 to $15 an hour", "based in Ocala, Florida", j.url!, "ecfr.gov/current/title-20/section-655.20"]) expect(html).toContain(words);
    // Google wants job data only where people can apply; that is the government's page.
    expect(html).not.toContain("JobPosting");
    for (const page of [html, renderToStaticMarkup(JobsHub({ jobs })), renderToStaticMarkup(StateJobsPage({ state: US_STATES.find((s) => s.abbr === "FL")!, jobs })), JSON.stringify([jobMeta(j), hubMeta(jobs)])]) expect(page).not.toMatch(HIDDEN);
  });
});

describe("the form for employers", () => {
  it("tidies it up and takes contact details out of the text", () => {
    expect(readJob(GOOD)).toMatchObject({ title: "Ride Operator for the Season", payFromCents: 1400, payToCents: 1800, phone: "(352) 228-0142", email: "sam.boss@fastmail.com", company: null, travels: true, openings: 5 });
    expect(readJob(GOOD).details).not.toMatch(PRIVATE);
    expect(readJob({ ...GOOD, payTo: "14", openings: "", starts: "" })).toMatchObject({ payToCents: null, openings: null, startsOn: null });
  });
  it("says which answer is wrong", () => {
    for (const [field, name, value] of [["title", "title", "a"], ["kind", "kind", "pilot"], ["pay", "payFrom", ""], ["pay", "payFrom", "good"], ["pay", "payFrom", "1400"], ["pay", "payTo", "9"], ["per", "per", "ever"], ["city", "city", ""], ["state", "state", "ZZ"], ["travels", "travels", ""], ["openings", "openings", "many"], ["starts", "starts", "2020-01-01"], ["details", "details", "Nice"], ["name", "name", "1"], ["phone", "phone", "000"], ["email", "email", "x"], ["fair", "fair", ""]])
      expect(() => readJob({ ...GOOD, [name]: value }), `${name}: ${value}`).toThrow(expect.objectContaining({ field }));
  });
});

describe("an ad placed with us", () => {
  it("waits for a yes, goes up without the employer's details, and the employer can take it down", async () => {
    expect(await (await post("post", GOOD)).json()).toEqual({ location: paths.jobPosted() });
    const job = await latest();
    expect(job.status).toBe("waiting");
    expect([await openJobs(db), await shownJob(db, job.id)]).toEqual([[], null]);
    await post("decide", { job: job.id, key: jobKey(job.id, "seller"), to: "up" });
    expect((await post("decide", { job: job.id, key: "x".repeat(32), to: "up" })).status).toBe(404);
    expect((await latest()).status).toBe("waiting");

    await post("decide", { job: job.id, key: jobKey(job.id, "team"), to: "up" });
    const jobs = await openJobs(db), [j] = jobs;
    expect(j).toMatchObject({ id: job.id, applyBy: on(JOB_DAYS) });
    expect(Object.keys(j)).not.toEqual(expect.arrayContaining(["email"]));
    const html = renderToStaticMarkup(JobPage({ j, jobs, today: today() }));
    expect(html).toContain("Apply for this job");
    expect(html).not.toMatch(PRIVATE);
    // Google's job search: the employer keeps the name off, so Google's own word for it.
    const data = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)![1].replace(/\\u003c/g, "<"));
    const posting = (data["@graph"] as Record<string, unknown>[]).find((n) => n["@type"] === "JobPosting")!;
    expect(posting).toMatchObject({ title: j.title, hiringOrganization: { name: "confidential" }, validThrough: `${j.applyBy}T23:59:59Z`, directApply: true, baseSalary: { currency: "USD", value: { minValue: 14, maxValue: 18, unitText: "HOUR" } } });

    await post("decide", { job: job.id, key: jobKey(job.id, "seller"), to: "down" });
    expect(await openJobs(db)).toEqual([]);
    const after = (await shownJob(db, job.id))!;
    expect(renderToStaticMarkup(JobPage({ j: after, jobs: [], today: today() }))).toMatch(/This job is closed(?!.*JobPosting)/s);
  });
  it("sends who applies to the employer, and never the employer's details back", async () => {
    await post("post", { ...GOOD, company: "Boss Amusements" });
    const job = await latest();
    expect((await post("apply", { ...APPLY, job: job.id })).status).toBe(422);
    await decideJob(db, job, "team", "up");
    for (const [k, v] of Object.entries({ EMAIL_PROVIDER: "emailit", EMAILIT_API_KEY: "test-key", EMAIL_MODE: "live" })) vi.stubEnv(k, v);
    const mails: { to: string; html: string }[] = [];
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      if (/\/emails$/.test(String(url))) { const b = JSON.parse(String(init!.body)); mails.push({ to: String(b.to), html: b.html }); }
      return new Response(JSON.stringify({ id: "x", data: [] }), { status: 200, headers: { "content-type": "application/json" } });
    });
    const r = await post("apply", { ...APPLY, job: job.id }), answer = await r.text();
    expect([r.status, answer]).toEqual([200, JSON.stringify({ location: paths.jobSent() })]);
    await vi.waitFor(() => expect(mails).toHaveLength(1));
    expect(mails[0].to).toContain("sam.boss@fastmail.com");
    for (const words of ["Alex Worker", "(614) 228-0177", "None yet, I can learn", "Right away", "forklift"]) expect(mails[0].html).toContain(words);
    expect(await db.query(`SELECT name, job_id FROM job_applications`)).toEqual([{ name: "Alex Worker", job_id: job.id }]);
    vi.unstubAllGlobals();
  });
  it("a key opens one ad for one side, and official orders can't be applied for here", () => {
    expect([whoseKey("j123456789", jobKey("j123456789", "team")), whoseKey("j123456789", jobKey("j123456789", "seller")), whoseKey("j123456780", jobKey("j123456789", "team")), whoseKey("j123456789", "")]).toEqual(["team", "seller", null, null]);
    expect(() => readApplication({ ...APPLY, job: "g26342000001" })).toThrow(expect.objectContaining({ field: "job" }));
  });
});

describe("words", () => {
  it("every kind of work has a photo, and pay reads like a person says it", () => {
    for (const k of JOB_KINDS) expect(photoFor(k.photos, "x"), k.id).not.toBeNull();
    expect(payText({ payFromCents: 50000, payToCents: null, payPer: "week" })).toBe("$500 a week");
    expect(hourlyRange([])).toBeNull();
    expect(jobPath({ id: "j123456789", state: "FL", title: "Ride Operator", city: "Ocala" })).toBe("/jobs/florida/ride-operator-ocala-j123456789");
  });
});
