/** The team's own emails: a new search and a sale. Customer details only, never operator data, never in the way. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { fixtureSource } from "@/lib/access/contacts";
import { memoryAccessDb } from "@/lib/access/db";
import { memoryContactCache } from "@/lib/access/matching";
import { activateFromSession, createCheckout, startEventRequest } from "@/lib/access/service";
import { fakeStripe } from "@/lib/access/stripe";
import { alertTeamOfSearch } from "@/lib/lifecycle/team-alerts";

const EVENT = { email: "planner@fastmail.com", eventDate: "2030-06-01", city: "Columbus", state: "OH", rideType: "carousel" };
const OPERATOR = /Fixture Amusements|555 010|example\.test|Pat Fixture|op-fixture/;
const search = (db: ReturnType<typeof memoryAccessDb>, over: Partial<typeof EVENT> = {}) => startEventRequest(db, fixtureSource(), { ...EVENT, ...over }, { cache: memoryContactCache() });

function inbox() {
  const mail: { to: string; subject: string; text: string; html: string }[] = [];
  const send = async (to: string, c: { subject: string; text: string; html: string }) => { mail.push({ to, ...c }); return { sent: true, deliveredTo: to }; };
  return { mail, send };
}

describe("team alerts", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it("a new search is emailed once per customer per day, with the offer they saw", async () => {
    const db = memoryAccessDb();
    const { mail, send } = inbox();
    const { event } = await search(db);
    expect(await alertTeamOfSearch(db, event.id, { send })).toEqual({ sent: true });
    expect(mail[0]).toMatchObject({ to: "support@carnivalriderental.us", subject: "New search: carousel near Columbus, OH (2030-06-01)" });
    expect(mail[0].text).toContain("planner@fastmail.com");
    expect(mail[0].text).toContain("Event Access, $19.99");
    expect(mail[0].text).toContain("/internal/leads");
    expect(`${mail[0].text}${mail[0].html}`).not.toMatch(OPERATOR);
    const again = await search(db, { rideType: "ferris-wheel" });
    expect(await alertTeamOfSearch(db, again.event.id, { send })).toMatchObject({ sent: false, reason: "already alerted today" });
    expect(await alertTeamOfSearch(db, again.event.id, { send, now: new Date(Date.now() + 2 * 864e5) })).toEqual({ sent: true });
  });

  it("our own test searches stay quiet, and EMAIL_ADMIN_RECIPIENT redirects the rest", async () => {
    const db = memoryAccessDb();
    const { mail, send } = inbox();
    for (const email of ["qa@carnivalriderental.us", "buyer@example.com"]) expect((await alertTeamOfSearch(db, (await search(db, { email })).event.id, { send })).sent).toBe(false);
    vi.stubEnv("EMAIL_ADMIN_RECIPIENT", "owner@owner-mail.test");
    await alertTeamOfSearch(db, (await search(db)).event.id, { send });
    expect(mail.map((m) => m.to)).toEqual(["owner@owner-mail.test"]);
  });

  it("a sale emails the customer their pass and the team a notice, once, however often Stripe reports it", async () => {
    const sent: { to: string; subject: string; text: string }[] = [];
    vi.stubEnv("EMAILIT_API_KEY", "test-key");
    vi.stubEnv("EMAIL_MODE", "live");
    vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
      const b = JSON.parse(String(init.body)) as { to: string | string[]; subject: string; text: string };
      sent.push({ to: [b.to].flat().join(), subject: b.subject, text: b.text });
      return new Response(JSON.stringify({ id: "m1", object: "email" }), { status: 200 });
    });
    const db = memoryAccessDb();
    const stripe = fakeStripe("https://carnivalriderental.us");
    const { event } = await search(db);
    const { purchase } = await createCheckout(db, stripe, event.id, "https://carnivalriderental.us");
    stripe.complete(purchase.stripeCheckoutSessionId!, "paid");
    for (let i = 0; i < 2; i++) await activateFromSession(db, stripe, purchase.id, purchase.stripeCheckoutSessionId!, "https://carnivalriderental.us");
    expect(sent.map((m) => m.to)).toEqual(["planner@fastmail.com", "support@carnivalriderental.us"]);
    // The fake checkout is a test payment, and the notice says so.
    expect(sent[1].subject).toBe("Test sale: $19.99 Event Access, carousel near Columbus, OH");
    expect(sent[1].text).toContain("No real money moved");
    expect(sent[1].text).not.toMatch(OPERATOR);
    expect(sent[1].text).not.toMatch(/pass\/open/); // the customer's private link stays with the customer
  });
});
