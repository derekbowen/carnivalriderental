/**
 * Tracking: no analytics script on any page (2026-12-30: visits are counted by Cloudflare from the requests
 * themselves), and a private funnel dashboard built from what the ledger already records, aggregates only.
 */
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { fixtureSource } from "@/lib/access/contacts";
import { memoryAccessDb } from "@/lib/access/db";
import { activateFromSession, createCheckout } from "@/lib/access/service";
import { fakeStripe } from "@/lib/access/stripe";
import { emptyLead } from "@/lib/concierge/defaults";
import { captureEmail, conversation, recordSearch, saveLead, searchRides } from "@/lib/concierge/service";
import { emailConfig } from "@/lib/email/config";
import { funnelReport } from "@/lib/lifecycle/report";

const SITE = "https://carnivalriderental.us";

describe("page views", () => {
  it("no page loads an analytics or advertising script, so no outside service sees a private address", () => {
    expect(fs.readFileSync("src/app/layout.tsx", "utf8")).not.toMatch(/<Script|<script|Analytics|SpeedInsights/);
    const pkg = JSON.parse(fs.readFileSync("package.json", "utf8")) as { dependencies: Record<string, string> };
    expect(Object.keys(pkg.dependencies).filter((d) => /analytics|insights|gtag|segment|posthog/.test(d))).toEqual([]);
  });

  it("Cloudflare's own request log stays off: it would record private pass links", () => {
    expect(fs.readFileSync("wrangler.jsonc", "utf8")).toContain('"invocation_logs": false');
  });
});

describe("funnel report", () => {
  it("counts events, sessions, consent and purchases without any email address or contact", async () => {
    const db = memoryAccessDb();
    const rt = { db, source: fixtureSource(), gateway: fakeStripe(SITE), siteUrl: SITE };
    const deps = { cfg: emailConfig({ EMAIL_MODE: "test" }), send: async () => ({ id: "msg-1" }), siteUrl: SITE, personalize: null };
    const { session } = await conversation(db);
    await saveLead(db, session, { ...emptyLead, eventDate: "2030-06-01", city: "Riverside", state: "CA", requestedRides: [{ rideType: "kiddie-train", quantity: 1 }] });
    await recordSearch(db, session, searchRides(session.details, "kiddie-train").total);
    const captured = await captureEmail(rt, session, "planner@fastmail.com", true, deps);
    const checkout = await createCheckout(db, rt.gateway, captured.eventId!, SITE);
    rt.gateway.complete(checkout.purchase.stripeCheckoutSessionId!, "paid");
    await activateFromSession(db, rt.gateway, checkout.purchase.id, checkout.purchase.stripeCheckoutSessionId!, SITE);

    const r = await funnelReport(db, 30);
    expect(r.unavailable).toEqual([]);
    const ev = (name: string) => r.events.find((e) => e.name === name && e.source === "chat");
    expect(ev("chat_started")).toMatchObject({ count: 1, sessions: 1 });
    expect(ev("email_capture_offered")?.count).toBe(1);
    expect(ev("email_capture_accepted")).toMatchObject({ count: 1, consented: 1 });
    expect(r.events.map((e) => e.name)).toContain("event_access_purchased");
    expect(r.daily[0].counts.chat_started).toBe(1);
    // A fake (or test-mode) payment is never counted as revenue.
    const paid = r.purchases.find((p) => p.status === "paid")!;
    expect(paid).toMatchObject({ count: 1, liveCents: 0 });
    expect(paid.testCents).toBeGreaterThan(0);
    expect(JSON.stringify(r)).not.toMatch(/planner@|fastmail|Fixture Amusements|555 010 00|Riverside/);
    expect((await funnelReport(db, 30, new Date(Date.now() + 40 * 864e5))).events).toEqual([]);
  });

  it("a missing table is reported, not fatal", async () => {
    const db = { engine: "sqlite", query: async (sql: string) => { if (/concierge_requests/.test(sql)) throw new Error("no such table"); return []; } } as unknown as Parameters<typeof funnelReport>[0];
    expect((await funnelReport(db, 7)).unavailable).toEqual(["concierge_requests"]);
  });

  it("the dashboard lives behind the internal console's auth and is linked from it", () => {
    expect(fs.existsSync("src/app/internal/funnel/page.tsx")).toBe(true);
    expect(fs.readFileSync("src/app/internal/layout.tsx", "utf8")).toContain('href="/internal/funnel"');
    expect(fs.readFileSync("src/middleware.ts", "utf8")).toMatch(/\/internal/);
  });
});
