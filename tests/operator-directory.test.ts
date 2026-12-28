/**
 * Our own operator directory (locked data): the contacts Event Access sells, keyed by the snapshot's
 * opaque operator key. Loading a file is console-only, validated as a whole, and never echoes a contact.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import operatorsFile from "@/lib/inventory/operators.json";

const KEYS = [...new Set(Object.values((operatorsFile as { byListing: Record<string, string> }).byListing))];
const row = (operatorKey: string, contact: Record<string, unknown> = {}) => ({ operatorKey, companyId: "test-co", contact: { companyName: "Test Co", phone: "614-555-0100", email: null, website: null, ...contact } });
const auth = `Basic ${btoa("ops:console-test")}`;

async function setup() {
  vi.resetModules();
  for (const [k, v] of Object.entries({ APP_ENV: "development", DATABASE_PATH: ":memory:", ACCESS_DATABASE_URL: "", INTERNAL_USER: "ops", INTERNAL_PASSWORD: "console-test" })) vi.stubEnv(k, v);
  const { accessDb } = await import("@/lib/access/db");
  const db = await accessDb();
  await db.query("DELETE FROM operator_directory"); // the in-memory ledger is shared across this file
  return { db, dir: await import("@/lib/access/directory"), route: await import("@/app/internal/api/contacts/route") };
}
const post = (body: unknown, headers: Record<string, string> = {}) => new Request("http://localhost/internal/api/contacts", { method: "POST", headers: { "Content-Type": "application/json", authorization: auth, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });

describe("operator directory", () => {
  beforeEach(() => vi.unstubAllEnvs());
  afterEach(() => vi.unstubAllEnvs());

  it("saves, normalises and replaces contacts, and drops unusable channels", async () => {
    const { db, dir } = await setup();
    await dir.loadDirectory(db, [row(KEYS[0], { email: "not-an-email", website: "www.example.com/" }), row(KEYS[1], { phone: null, website: "nonsense" })], "test");
    const a = await dir.readOperator(db, KEYS[0]);
    expect(a).toMatchObject({ companyName: "Test Co", phone: "614-555-0100", email: null, website: "https://www.example.com" });
    const r = await dir.directoryReport(db);
    expect(r).toMatchObject({ operators: KEYS.length, reachable: 1 });
    expect(r.missing).toHaveLength(KEYS.length - 1);
    expect(r.missing.find((m) => m.operatorKey === KEYS[1])?.companyId).toBe("test-co");
    await dir.loadDirectory(db, [row(KEYS[0], { phone: null, email: "new@example.com" })], "test");
    expect(await dir.readOperator(db, KEYS[0])).toMatchObject({ phone: null, email: "new@example.com", website: null });
  });

  it("the console upload needs the console password and JSON, and never echoes a contact", async () => {
    const { db, dir, route } = await setup();
    expect((await route.POST(post([row(KEYS[0])], { authorization: "" }))).status).toBe(401);
    expect((await route.POST(post([row(KEYS[0])], { "Content-Type": "text/plain" }))).status).toBe(415);
    const ok = await route.POST(post([row(KEYS[0])]));
    const text = await ok.text();
    expect(ok.status).toBe(200);
    expect(JSON.parse(text)).toEqual({ ok: true, saved: 1 });
    expect(ok.headers.get("cache-control")).toBe("no-store");
    expect((await dir.directoryReport(db)).reachable).toBe(1);
  });

  it("a file with one bad row saves nothing", async () => {
    const { db, dir, route } = await setup();
    for (const bad of [[row(KEYS[0]), row("NOT-A-KEY")], [], { a: 1 }, "{oops"]) expect((await route.POST(post(bad))).status).toBe(400);
    expect((await dir.directoryReport(db)).reachable).toBe(0);
  });

  it("one operator can be typed in by hand; blanks keep what is stored; bad input saves nothing", async () => {
    const { db, dir, route } = await setup();
    const put = (body: unknown, headers: Record<string, string> = {}) => route.PUT(new Request("http://localhost/internal/api/contacts", { method: "PUT", headers: { "Content-Type": "application/json", authorization: auth, ...headers }, body: JSON.stringify(body) }));
    const typed = { operatorKey: KEYS[4], companyName: "Hand Typed Rides", contactName: "", phone: "(614) 555-0133", email: "", website: "" };
    expect((await put(typed, { authorization: "" })).status).toBe(401);
    expect((await put(typed, { "Content-Type": "text/plain" })).status).toBe(415);
    for (const [bad, message] of [
      [{ ...typed, phone: "555-0133" }, /area code/],
      [{ ...typed, phone: "", email: "nope" }, /email/],
      [{ ...typed, phone: "" }, /phone number, an email or a website/],
      [{ ...typed, companyName: " " }, /company name/],
      [{ ...typed, operatorKey: "000000000000" }, /No ride/],
      [{ ...typed, operatorKey: "x" }, /Check the form/],
    ] as const) {
      const res = await put(bad);
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error: string }).error).toMatch(message);
    }
    expect((await dir.directoryReport(db)).reachable).toBe(0);
    const ok = await put(typed);
    expect(await ok.text()).toBe('{"ok":true}'); // never echoes the contact
    expect(ok.headers.get("cache-control")).toBe("no-store");
    expect(await dir.readOperator(db, KEYS[4])).toMatchObject({ companyName: "Hand Typed Rides", phone: "(614) 555-0133", email: null });
    expect((await put({ ...typed, companyName: "", phone: "", website: "hand-typed.example.com" })).status).toBe(200);
    expect(await dir.readOperator(db, KEYS[4])).toMatchObject({ companyName: "Hand Typed Rides", phone: "(614) 555-0133", website: "https://hand-typed.example.com" });
    const r = await dir.directoryReport(db);
    expect(r.reachable).toBe(1);
    expect(r.missing[0].example).toMatchObject({ id: expect.any(String), title: expect.any(String) });
  });

  it("the production contact source reads the directory by operator key", async () => {
    const { db, dir } = await setup();
    await dir.loadDirectory(db, [row(KEYS[2])], "test");
    const { directorySource } = await import("@/lib/access/contacts");
    const { RIDES, operatorKeyFor } = await import("@/lib/inventory");
    const ride = RIDES.find((r) => operatorKeyFor(r.id) === KEYS[2])!;
    const src = directorySource();
    expect((await src.authorsFor([ride.id])).get(ride.id)).toBe(KEYS[2]);
    expect((await src.contact(KEYS[2]))?.companyName).toBe("Test Co");
    expect(await src.contact(KEYS[3])).toBeNull();
  });
});
