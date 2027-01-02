/**
 * Form entries go to the founder's Emailit dashboard. That account is shared with another business: we only ever touch
 * our own audience and the person who just wrote to us, and an unsubscribe stands.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { memoryAccessDb, type AccessDb } from "@/lib/access/db";
import { fixtureSource } from "@/lib/access/contacts";
import { startEventRequest } from "@/lib/access/service";
import type { EmailConfig } from "@/lib/email/config";
import { emailConfig } from "@/lib/email/config";
import { LISTS } from "@/lib/email/audience";
import { lastSync, syncEntries } from "@/lib/leads/emailit-sync";
import { readSignup } from "@/lib/leads/signup";

interface Call { method: string; path: string; body: Record<string, unknown> | null }
/** A stand-in for Emailit's API with the answers its documentation gives. */
function emailit(opts: { audience?: boolean; existing?: Record<string, unknown>; subscriber?: number; status?: number } = {}) {
  const calls: Call[] = [];
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  const f = (async (url: string | URL | Request, init?: RequestInit) => {
    const path = String(url).replace("https://api.emailit.com/v2", "");
    const method = init?.method ?? "GET";
    calls.push({ method, path, body: init?.body ? JSON.parse(String(init.body)) : null });
    if (opts.status) return json(opts.status, { error: "no" });
    const list = Object.entries(LISTS).find(([, l]) => path === `/audiences/${encodeURIComponent(l.name)}`)?.[0];
    if (list) return opts.audience === false ? json(404, { error: "Audience not found" }) : json(200, { id: `aud_${list}` });
    if (path === "/audiences") return json(201, { id: "aud_new" });
    if (path === "/contacts") return opts.existing ? json(409, { error: "Contact already exists", existing: opts.existing }) : json(201, { id: "con_1" });
    if (method === "GET" && path.includes("/subscribers/")) return json(opts.subscriber ?? 404, opts.subscriber === 200 ? { email: "x", subscribed: false } : { error: "not found" });
    return json(200, { ok: true });
  }) as typeof fetch;
  return { f, calls };
}

const cfg = { ...emailConfig({}), provider: "emailit", mode: "live", apiKey: "test-key" } as EmailConfig;
const entry = {
  email: "pat@fastmail.com", eventDate: "2030-06-01", city: "Columbus", state: "OH", rideType: "ferris-wheel", eventType: "city-festival", stage: "confirmed", crowd: "500-2000", duration: "day", site: "grass",
  permission: "yes", budget: "10000-20000", role: "decide", timing: "now", name: "Pat Planner", phone: "6142280142", ready: "yes",
};
let db: AccessDb;
beforeEach(() => {
  db = memoryAccessDb();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
const add = (change: Record<string, string> = {}) => startEventRequest(db, fixtureSource(), { ...entry, ...change });

describe("form entries in Emailit", () => {
  it("adds a new person with our tags and their answers, once", async () => {
    await add();
    const { f, calls } = emailit({ audience: false });
    expect(await syncEntries(db, { config: cfg, fetch: f })).toMatchObject({ added: 1, failed: 0, waiting: 0, refused: null });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([`GET /audiences/${encodeURIComponent(LISTS.rent.name)}`, "POST /audiences", "POST /contacts"]);
    const made = calls[2].body!;
    expect(made).toMatchObject({ email: "pat@fastmail.com", first_name: "Pat", last_name: "Planner", audiences: ["aud_new"], tags: expect.arrayContaining(["wants-to-rent", "ready", "state-oh", "ride-ferris-wheel"]) });
    expect(made.custom_fields).toMatchObject({ crr_city: "Columbus", crr_budget: "$10,000 to $20,000", crr_phone: "(614) 228-0142", crr_ready: "yes" });
    expect(await syncEntries(db, { config: cfg, fetch: f })).toMatchObject({ added: 0 });
    expect(calls).toHaveLength(3);
  });

  it("someone who is a contact already keeps everything they have; ours is added", async () => {
    await add({ ready: "no" });
    const { f, calls } = emailit({ existing: { id: "con_9", first_name: "Patricia", last_name: "P", custom_fields: { other_business: "keep me" } } });
    expect(await syncEntries(db, { config: cfg, fetch: f })).toMatchObject({ added: 1 });
    const change = calls.find((c) => c.path === "/contacts/con_9")!.body!;
    expect(change).not.toHaveProperty("first_name");
    expect(change).not.toHaveProperty("tags"); // would replace theirs
    expect(change).not.toHaveProperty("unsubscribed");
    expect(change).toMatchObject({ add_tags: expect.arrayContaining(["not-ready"]), remove_tags: ["ready", "just-looking"], custom_fields: { other_business: "keep me", crr_ready: "no" } });
    expect(calls.at(-1)).toMatchObject({ method: "POST", path: "/audiences/aud_rent/subscribers" });
  });

  it("somebody who unsubscribed is never signed up again", async () => {
    await add();
    const { f, calls } = emailit({ existing: { id: "con_9", custom_fields: null }, subscriber: 200 });
    await syncEntries(db, { config: cfg, fetch: f });
    expect(calls.some((c) => c.method === "POST" && c.path.endsWith("/subscribers"))).toBe(false);
  });

  it("a key without access: nothing is lost, the console says why, and it all goes in once it works", async () => {
    await add();
    await add({ email: "sam@fastmail.com" });
    const no = emailit({ status: 403 });
    expect(await syncEntries(db, { config: cfg, fetch: no.f })).toMatchObject({ added: 0, waiting: 2, refused: expect.stringContaining("API key") });
    expect(no.calls).toHaveLength(1);
    expect(await lastSync(db)).toMatchObject({ waiting: 2, refused: expect.stringContaining("API key") });
    expect(await syncEntries(db, { config: cfg, fetch: emailit().f })).toMatchObject({ added: 2, waiting: 0, refused: null });
  });

  it("only live email on Emailit adds anybody, and never our own test addresses", async () => {
    await add({ email: "qa@carnivalriderental.us" });
    const { f, calls } = emailit();
    await syncEntries(db, { config: { ...cfg, mode: "test" }, fetch: f });
    await syncEntries(db, { config: { ...cfg, provider: "resend" }, fetch: f });
    await syncEntries(db, { config: cfg, fetch: f });
    expect(calls).toEqual([]);
  });

  it("a search without the questions (the chat, older pages) is not added: they never saw the notice", async () => {
    await startEventRequest(db, fixtureSource(), { email: "chat@fastmail.com", eventDate: "2030-06-01", city: "Columbus", state: "OH", rideType: "ferris-wheel" });
    const { f, calls } = emailit();
    await syncEntries(db, { config: cfg, fetch: f });
    expect(calls).toEqual([]);
  });

  it("buyers go in with what they want, in words", async () => {
    await db.query(`INSERT INTO sale_inquiries (id, email, name, phone, wants, section, state, budget, timing, experience, paying, created_at) VALUES ('i1', 'buyer@fastmail.com', 'Bo Buyer', '(614) 228-0142', 'A used carousel', 'carnival-rides', 'OH', '25000-100000', 'season', 'new', 'part', ?)`, [new Date().toISOString()]);
    const { f, calls } = emailit();
    await syncEntries(db, { config: cfg, fetch: f });
    expect(calls.at(-1)!.body).toMatchObject({ tags: expect.arrayContaining(["wants-to-buy", "needs-financing", "buy-carnival-rides"]), custom_fields: { crr_buying: "A used carousel", crr_buying_budget: "$25,000 to $100,000", crr_buying_when: "Before next season", crr_paying: "Some of each" } });
  });

  it("sellers of an ad go in as people who want to sell, unless we declined the ad", async () => {
    for (const [id, status, email] of [["c100000001", "waiting", "seller@fastmail.com"], ["c100000002", "declined", "spam@fastmail.com"]])
      await db.query(`INSERT INTO sale_own_ads (id, status, condition, title, section, details, city, state, photos, name, phone, email, created_at) VALUES (?, ?, 'used', 'Chance Zipper', 'carnival-rides', 'Runs well, stored indoors.', 'Ocala', 'FL', 0, 'Sam Seller', '(352) 228-0142', ?, ?)`, [id, status, email, new Date().toISOString()]);
    const { f, calls } = emailit();
    await syncEntries(db, { config: cfg, fetch: f });
    expect(JSON.stringify(calls)).not.toContain("spam@fastmail.com");
    expect(calls.at(-1)!.body).toMatchObject({ email: "seller@fastmail.com", tags: expect.arrayContaining(["wants-to-sell", "state-fl"]), custom_fields: { crr_selling: "Chance Zipper", crr_city: "Ocala" } });
  });

  it("the sign-up box: each answer goes to its own list, tagged, and the three never mix", async () => {
    for (const [kind, state] of [["rent", "TX"], ["equipment", null], ["info", null]])
      await db.query(`INSERT INTO email_signups (id, email, kind, state, source_path, created_at) VALUES (?, ?, ?, ?, '/categories/ferris-wheels', ?)`, [`s-${kind}`, `${kind}@fastmail.com`, kind, state, new Date().toISOString()]);
    const { f, calls } = emailit();
    expect(await syncEntries(db, { config: cfg, fetch: f })).toMatchObject({ added: 3, failed: 0 });
    const made = Object.fromEntries(calls.filter((c) => c.path === "/contacts").map((c) => [c.body!.email, c.body!]));
    expect(made["rent@fastmail.com"]).toMatchObject({ audiences: ["aud_rent"], tags: ["carnival-ride-rental", "email-signup", "wants-to-rent", "state-tx"], custom_fields: { crr_signed_up_on: "/categories/ferris-wheels" } });
    expect(made["equipment@fastmail.com"]).toMatchObject({ audiences: ["aud_equipment"], tags: expect.arrayContaining(["wants-equipment"]) });
    expect(made["info@fastmail.com"]).toMatchObject({ audiences: ["aud_info"], tags: expect.arrayContaining(["just-looking"]) });
  });

  it("the sign-up box takes only a real address and one of our answers", () => {
    expect(readSignup({ email: " Pat@Fastmail.com ", kind: "rent", state: "oh", sourcePath: "/rides" })).toMatchObject({ email: "pat@fastmail.com", kind: "rent", state: "OH", sourcePath: "/rides" });
    expect(readSignup({ email: "pat@fastmail.com", kind: "info", state: "ZZ", sourcePath: "//evil.test/" })).toMatchObject({ state: null, sourcePath: null });
    for (const bad of [{ email: "pat", kind: "rent" }, { email: "pat@fastmail.com" }, { email: "pat@fastmail.com", kind: "other" }]) expect(() => readSignup(bad), JSON.stringify(bad)).toThrow();
  });
});
