/**
 * A saved search is only sold on operators a buyer can still reach (2026-12-28). Searches made before
 * Sharetribe was retired hold operator ids that no longer resolve: paying on one bought nothing.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fixtureSource, type OperatorSource } from "@/lib/access/contacts";
import { memoryAccessDb, type AccessDb } from "@/lib/access/db";
import { memoryContactCache } from "@/lib/access/matching";
import { activateFromSession, createAlternativeRequest, createCheckout, fallbackView, getEventRequest, refreshMatches, startEventRequest, unlockOperator } from "@/lib/access/service";
import { fakeStripe } from "@/lib/access/stripe";

const SITE = "http://test.local";
const columbus = { email: "buyer@example.com", eventDate: "2030-06-01", city: "Columbus", state: "OH", rideType: "carousel" };
const source = fixtureSource();
const nobody: OperatorSource = { ...source, contact: async () => null };
const cache = () => ({ cache: memoryContactCache() });

/** Rewrites a stored match list the way a pre-2026-12-26 row looks: Sharetribe user ids, no contact kinds. */
async function withRetiredIds(db: AccessDb, id: string) {
  const event = (await getEventRequest(db, id))!;
  const old = event.operators.map((o, i) => {
    const { channels: _, ...rest } = o;
    return { ...rest, operatorId: `6ac2ba15-2dfd-4851-8d25-${String(i).padStart(12, "0")}` };
  });
  await db.query(`UPDATE access_event_requests SET match_json = ? WHERE id = ?`, [JSON.stringify(old), id]);
  return (await getEventRequest(db, id))!;
}

describe("saved searches are re-checked before they are shown or sold", () => {
  let db: AccessDb;
  beforeEach(() => { db = memoryAccessDb(); });

  it("a list that can still be reached is left exactly as the customer saw it", async () => {
    const { event } = await startEventRequest(db, source, columbus, cache());
    expect(await refreshMatches(db, source, event, cache())).toEqual(event);
  });

  it("retired operator ids are matched again, and the pass then unlocks a real contact", async () => {
    const { event } = await startEventRequest(db, source, columbus, cache());
    const old = await withRetiredIds(db, event.id);
    expect(await source.contact(old.operators[0].operatorId)).toBeNull();
    const stripe = fakeStripe(SITE);
    const { purchase } = await createCheckout(db, stripe, event.id, SITE, { source });
    const now = (await getEventRequest(db, event.id))!;
    expect(now.operators).toEqual(event.operators);
    stripe.complete(purchase.stripeCheckoutSessionId!, "paid");
    const r = await activateFromSession(db, stripe, purchase.id, purchase.stripeCheckoutSessionId!, SITE);
    if (r.state !== "paid") throw new Error(r.state);
    const { unlock } = await unlockOperator(db, source, r.pass.id, now.operators[0].operatorId, { ipHash: null, userAgent: null });
    expect(unlock.contact.companyName).toMatch(/^Fixture Amusements/);
  });

  it("with no reachable operator nothing can be bought, and adding contacts later puts it back on sale", async () => {
    const { event } = await startEventRequest(db, source, columbus, cache());
    await withRetiredIds(db, event.id);
    const stripe = fakeStripe(SITE);
    await expect(createCheckout(db, stripe, event.id, SITE, { source: nobody })).rejects.toMatchObject({ code: "not_sellable" });
    expect(stripe.sessions.size).toBe(0);
    expect(await getEventRequest(db, event.id)).toMatchObject({ status: "insufficient", matchedOperators: 0, operators: [] });
    // The console clears cached flags when it saves a contact; here the ledger's cache is emptied the same way.
    await db.query(`DELETE FROM operator_contact_status`);
    expect(await refreshMatches(db, source, (await getEventRequest(db, event.id))!)).toMatchObject({ status: "matched", matchedOperators: event.matchedOperators });
  });

  it("never charges for a different number of contacts than the customer was shown", async () => {
    const { event } = await startEventRequest(db, source, columbus, cache());
    await withRetiredIds(db, event.id);
    const keep = new Set(event.operators.slice(0, 3).map((o) => o.operatorId));
    const three: OperatorSource = { ...source, contact: async (id) => (keep.has(id) ? source.contact(id) : null) };
    const stripe = fakeStripe(SITE);
    await expect(createCheckout(db, stripe, event.id, SITE, { source: three })).rejects.toMatchObject({ code: "changed" });
    expect(stripe.sessions.size).toBe(0);
    // The refreshed page showed three; now it can be bought.
    await expect(createCheckout(db, stripe, event.id, SITE, { source: three })).resolves.toMatchObject({ url: expect.any(String) });
  });

  it("a request with a pass keeps the list the pass unlocks from, but is not sold again", async () => {
    const { event } = await startEventRequest(db, source, columbus, cache());
    const stripe = fakeStripe(SITE);
    const { purchase } = await createCheckout(db, stripe, event.id, SITE);
    stripe.complete(purchase.stripeCheckoutSessionId!, "paid");
    await activateFromSession(db, stripe, purchase.id, purchase.stripeCheckoutSessionId!, SITE);
    const old = await withRetiredIds(db, event.id);
    await expect(createCheckout(db, stripe, event.id, SITE, { source })).rejects.toMatchObject({ code: "not_sellable" });
    expect((await getEventRequest(db, event.id))!.operators).toEqual(old.operators);
  });

  it("an alternative the customer picked is matched again as that alternative", async () => {
    // Trackless trains near Anchorage-like gaps vary with the inventory, so find any search with an offer.
    for (const [city, state] of [["Billings", "MT"], ["Rapid City", "SD"], ["Fargo", "ND"], ["Boise", "ID"], ["Albuquerque", "NM"], ["Spokane", "WA"]]) {
      const { event, sellable } = await startEventRequest(db, source, { ...columbus, city, state }, cache());
      if (sellable || !(await fallbackView(db, event.id)).offers.length) continue;
      const alt = (await createAlternativeRequest(db, source, event.id, 0, cache())).event;
      await withRetiredIds(db, alt.id);
      const again = await refreshMatches(db, source, (await getEventRequest(db, alt.id))!, cache());
      expect(again.operators).toEqual(alt.operators);
      expect(again).toMatchObject({ rideType: alt.rideType, rideClass: alt.rideClass, tier: alt.tier, status: "matched" });
      return;
    }
    throw new Error("no search in this list has an alternative; add a city that does");
  });
});
