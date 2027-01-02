/**
 * The free directory (founder decision 2026-12-31): the form asks about the event, shows what rides cost, and the
 * server gives the operators' phone numbers only to people who are ready. Everyone's answers are saved either way.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { accessDb } from "@/lib/access/db";
import { cleanPhone } from "@/lib/leads/phone";
import { BUDGET_CHOICES, budgetLabel, reasonsNotReady, readAnswers, whatToSettle, type Answers } from "@/lib/access/qualify";
import { accessRuntime } from "@/lib/access/runtime";
import { showContacts, startEventRequest } from "@/lib/access/service";
import { ANY_RIDE_COST, COST_RANGES, costFor, costText, PUBLISHED_PRICES } from "@/lib/pricing/published-prices";
import { POST as start } from "@/app/api/access/start/route";
import { POST as contacts } from "@/app/api/access/contacts/route";
import { POST as alternative } from "@/app/api/access/alternative/route";
import { demandReport, rentersCsv } from "@/lib/leads/demand";
import { leadsReport } from "@/lib/lifecycle/leads";

const SITE = "https://carnivalriderental.us";
const READY = {
  email: "planner@fastmail.com", eventDate: "2030-06-01", city: "Columbus", state: "OH", ride: "ferris-wheel", eventType: "city-festival",
  stage: "confirmed", crowd: "500-2000", duration: "day", site: "pavement", permission: "yes", budget: "10000-20000", role: "decide", timing: "now",
  name: "Pat Planner", phone: "614-228-0142", organization: "Columbus Fall Festival", details: "", ready: "yes",
};
const post = (handler: (r: Request) => Promise<Response>, path: string, fields: Record<string, string>) => {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  return handler(new Request(`${SITE}${path}`, { method: "POST", headers: { origin: SITE }, body: form }));
};
const last = async () => (await (await accessDb()).query(`SELECT * FROM access_event_requests ORDER BY created_at DESC LIMIT 1`))[0];
const passes = async () => Number((await (await accessDb()).query(`SELECT COUNT(*) AS n FROM access_passes`))[0].n);
const whereTo = (r: Response) => r.headers.get("location") ?? "";

beforeEach(() => {
  vi.unstubAllEnvs();
  for (const [k, v] of Object.entries({ DIRECTORY_MODE: "", APP_ENV: "development", DATABASE_PATH: ":memory:", ACCESS_DATABASE_URL: "", ACCESS_SESSION_SECRET: "free-directory-test-secret-long-enough", ACCESS_OPERATOR_SOURCE: "fixture", ACCESS_RATE_LIMIT: "off", EMAILIT_API_KEY: "" })) vi.stubEnv(k, v);
  delete (globalThis as Record<string, unknown>).__accessDb;
  delete (globalThis as Record<string, unknown>).__accessDbKey;
});

const NOBODY = { ipHash: null, userAgent: null };

describe("who gets the phone numbers", () => {
  it("someone with a real event, a workable budget and a yes gets the operators right away", async () => {
    const res = await post(start, "/api/access/start", READY);
    expect(whereTo(res)).toMatch(/\/pass\//);
    expect(await passes()).toBeGreaterThan(0);
    expect(await last()).toMatchObject({ contact_name: "Pat Planner", phone: "(614) 228-0142", organization: "Columbus Fall Festival", ready: 1 });
  });

  it.each([
    ["not ready", { ready: "no" }],
    ["no event", { stage: "looking" }],
    ["no date", { eventDate: "" }],
    ["no budget", { budget: "none" }],
    ["a budget far under what a Ferris wheel costs", { budget: "under-1000" }],
    ["no place", { permission: "no" }],
  ])("stopped: %s. Saved, no contact opened, and no way around it", async (_, change) => {
    const res = await post(start, "/api/access/start", { ...READY, email: `stopped-${_.length}@fastmail.com`, ...change });
    expect(whereTo(res)).toMatch(/\/connect\/[0-9a-f-]{36}$/);
    const row = await last();
    expect(row).toMatchObject({ contact_name: "Pat Planner", ready: 0 });
    // Asking for the contacts of that search directly is refused by the server too.
    const direct = await post(contacts, "/api/access/contacts", { event: String(row.id) });
    expect(whereTo(direct)).toBe(`/connect/${row.id}`);
    const rt = await accessRuntime();
    for (const e of await rt.db.query(`SELECT id FROM access_event_requests WHERE email = ?`, [String(row.email)])) await expect(showContacts(rt.db, rt.source, String(e.id), NOBODY)).rejects.toMatchObject({ code: "not_ready" });
    expect((await rt.db.query(`SELECT COUNT(*) AS n FROM access_passes p JOIN access_event_requests e ON e.id = p.event_request_id WHERE e.email = ?`, [String(row.email)]))[0].n).toBe(0);
  });

  it("a wider or similar search made from a saved one keeps the answers: no way around the stop", async () => {
    // No swinging pirate ship near Wichita: the page offers similar rides.
    const quiet = { ...READY, city: "Wichita", state: "KS", ride: "swinging-pirate-ship", budget: "2500-5000" };
    for (const [email, ready, opens] of [["no-train@fastmail.com", "no", false], ["train@fastmail.com", "yes", true]] as const) {
      await post(start, "/api/access/start", { ...quiet, email, ready });
      const row = await last();
      const res = await post(alternative, "/api/access/alternative", { event: String(row.id), offer: "0" });
      expect(whereTo(res), email).toMatch(opens ? /\/pass\// : /\/connect\/[0-9a-f-]{36}$/);
      const made = await (await accessDb()).query(`SELECT e.ready, e.answers_json, (SELECT COUNT(*) FROM access_passes p WHERE p.event_request_id = e.id) AS n FROM access_event_requests e WHERE e.email = ? AND e.id <> ?`, [email, String(row.id)]);
      expect(made).toHaveLength(1);
      expect(Number(made[0].ready), email).toBe(opens ? 1 : 0);
      expect(Number(made[0].n) > 0, email).toBe(opens);
    }
  });

  it("a search that never went through the questions (the chat, an old link) opens nothing", async () => {
    const rt = await accessRuntime();
    const { event } = await startEventRequest(rt.db, rt.source, { email: "chat@fastmail.com", eventDate: "2030-06-01", city: "Columbus", state: "OH", rideType: "ferris-wheel" });
    expect(event.ready).toBeNull();
    await expect(showContacts(rt.db, rt.source, event.id, NOBODY)).rejects.toMatchObject({ code: "not_ready" });
  });

  it("a missing or silly answer is sent back to that field; nothing is saved", async () => {
    for (const [field, value] of [["phone", "12345"], ["name", ""], ["budget", "a million"], ["ready", "maybe"]] as const) {
      const res = await post(start, "/api/access/start", { ...READY, email: "wrong@fastmail.com", [field]: value });
      expect(whereTo(res), field).toContain(`field=${field}`);
      expect(whereTo(res), field).not.toContain("fastmail");
    }
    expect((await (await accessDb()).query(`SELECT COUNT(*) AS n FROM access_event_requests WHERE email = 'wrong@fastmail.com'`))[0].n).toBe(0);
  });
});

describe("the rules", () => {
  const event = { eventDate: "2030-06-01", rideType: "ferris-wheel", rideClass: null };
  const answers = readAnswers(READY)!.answers;
  const but = (change: Partial<Answers>) => reasonsNotReady({ ...answers, ...change }, event);

  it("lists everything that is missing, and nothing when it's all there", () => {
    expect(but({})).toEqual([]);
    expect(but({ stage: "looking", permission: "no", budget: "none", ready: false })).toEqual(["no_event", "no_place", "no_budget", "not_ready"]);
    expect(reasonsNotReady(answers, { ...event, eventDate: null })).toEqual(["no_date"]);
  });

  it("judges the budget against the ride they want", () => {
    expect(but({ budget: "1000-2500" })).toEqual(["low_budget"]);
    expect(reasonsNotReady({ ...answers, budget: "1000-2500" }, { ...event, rideType: null, rideClass: "kiddie" })).toEqual([]);
    expect(whatToSettle("low_budget", costFor("ferris-wheel", null)).text).toMatch(/\$10,000/);
  });

  it("takes US phone numbers as people write them", () => {
    for (const p of ["6142280142", "(614) 228-0142", "+1 614.228.0142", "1-614-228-0142 x12"]) expect(cleanPhone(p), p).toBe("(614) 228-0142");
    for (const p of ["228-0142", "1111111111", "0142280142", "call me"]) expect(cleanPhone(p), p).toBeNull();
  });

  it("prices are the founder's figures of 2027-01-02, else published ones with a source, and are called a guide", () => {
    expect(PUBLISHED_PRICES.every((p) => p.url.startsWith("https://"))).toBe(true);
    expect(Object.fromEntries(COST_RANGES.map((r) => [r.id, costText(r)]))).toEqual({
      train: "$700 to $2,250", attraction: "$850 to $1,800", kiddie: "$1,100 to $6,000", family: "$2,500 to $7,000",
      carousel: "$6,800 to $6,900", big: "$8,500 and up", "ferris-wheel": "$10,000 to $30,000",
    });
    expect(costText(ANY_RIDE_COST)).toBe("$700 to $30,000");
  });

  it("a budget saved under an older label still reads and still counts", () => {
    expect(BUDGET_CHOICES.map((b) => b.id)).not.toContain("over-20000");
    expect(budgetLabel("over-20000")).toBe("More than $20,000");
    expect(but({ budget: "over-20000" })).toEqual([]);
    expect(but({ budget: "20000-30000" })).toEqual([]);
  });
});

describe("what the team sees", () => {
  it("leads, the demand page and the download hold every answer, ready or not, without our own tests", async () => {
    await post(start, "/api/access/start", { ...READY, email: "one@fastmail.com", organization: "=HYPERLINK(\"http://evil.example\")" });
    await post(start, "/api/access/start", { ...READY, email: "two@fastmail.com", ready: "no" });
    await post(start, "/api/access/start", { ...READY, email: "qa@carnivalriderental.us" });
    const db = await accessDb();
    const d = await demandReport(db, 30);
    expect(d).toMatchObject({ searches: expect.any(Number), ready: expect.any(Number), notReady: expect.any(Number) });
    expect(d.byState.find((r) => r.label === "OH")?.searches).toBe(d.searches);
    const csv = await rentersCsv(db, 30);
    expect(csv).toContain("one@fastmail.com");
    expect(csv).toContain("two@fastmail.com");
    expect(csv).not.toContain("qa@carnivalriderental.us");
    expect(csv).toContain("$10,000 to $20,000");
    // A spreadsheet must not run what a visitor typed.
    expect(csv).toContain(`"'=HYPERLINK(""http://evil.example"")"`);
    expect(csv).not.toMatch(/"=HYPERLINK/);
    const leads = await leadsReport(db, 30);
    expect(leads.find((l) => l.email === "one@fastmail.com")).toMatchObject({ outcome: "got_contacts", name: "Pat Planner", phone: "(614) 228-0142" });
    expect(leads.find((l) => l.email === "two@fastmail.com")).toMatchObject({ outcome: "not_ready", ready: false });
  });
});
