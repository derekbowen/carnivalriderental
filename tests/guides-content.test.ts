/**
 * Buyer guides follow the copy rules in lib/content/guides.ts, plus the founder rules of 2026-10-17:
 * no prices, no savings or competitor claims, ownership never asserted (only asked about), and
 * related links that resolve to real guides.
 */
import { describe, expect, it } from "vitest";
import { GUIDES, guideById } from "@/lib/content/guides";
import { RIDES } from "@/lib/inventory";
import { figuresFaq, footprintText, rideFigures, spaceFigure } from "@/lib/inventory/ride-figures";

const textOf = (g: (typeof GUIDES)[number]) =>
  [g.title, g.metaTitle, g.metaDescription, g.answer, g.intro, g.figures?.heading, g.figures?.note, g.checklistTitle, g.checklistIntro, ...g.sections.flatMap((s) => [s.heading, s.intro, s.note, ...s.items]), ...g.checklist.flatMap((c) => [c.group, ...c.questions]), ...g.faq.flatMap((f) => [f.q, f.a]), ...(g.related ?? []).map((r) => r.text)]
    .filter(Boolean)
    .join("\n");

describe("buyer guides", () => {
  it("have unique ids and related links that resolve", () => {
    expect(new Set(GUIDES.map((g) => g.id)).size).toBe(GUIDES.length);
    for (const g of GUIDES) for (const r of g.related ?? []) expect(guideById(r.id), `${g.id} → ${r.id}`).toBeTruthy();
  });

  it("make no price, savings or guarantee claims", () => {
    for (const g of GUIDES) {
      const t = textOf(g);
      expect(t, g.id).not.toMatch(/\$\s?\d/);
      expect(t, g.id).not.toMatch(/\bsav(e|es|ed|ing|ings)\b/i);
      expect(t, g.id).not.toMatch(/\bguarantee/i);
      expect(t, g.id).not.toMatch(/\b(cheapest|lowest price|best price)\b(?! headline)/i);
    }
  });

  it("never assert that listed operators own their rides", () => {
    for (const g of GUIDES) {
      const t = textOf(g);
      expect(t, g.id).not.toMatch(/\b(listed operators|our operators|operators listed on [^.]*) (own|owns)\b/i);
      expect(t, g.id).not.toMatch(/\bbelongs? to the (independent )?operator\b/i);
    }
  });

  it("the owner vs broker guide covers ownership, crews, insurance and inspections, and links back", () => {
    const g = guideById("ride-owner-vs-rental-broker")!;
    expect(g.sections.map((s) => s.id)).toEqual(["direct-rental", "brokered-rental", "ownership", "crew", "insurance", "inspections", "how-we-fit"]);
    for (const id of ["ownership", "crew", "insurance", "inspections"]) expect(g.sections.find((s) => s.id === id)!.items.every((i) => i.endsWith("?")), id).toBe(true);
    expect(g.related?.map((r) => r.id)).toEqual(["how-to-rent-carnival-rides"]);
    expect(guideById("how-to-rent-carnival-rides")!.related?.map((r) => r.id)).toEqual(["ride-owner-vs-rental-broker", "ferris-wheel-rental-cost"]);
    // The broker material lives in one guide only (no duplicate section in how-to-rent).
    expect(guideById("how-to-rent-carnival-rides")!.sections.some((s) => /broker/i.test(s.heading))).toBe(false);
    expect(textOf(g)).toContain("We don’t verify who owns each ride");
  });

  it("the Ferris wheel cost and wedding guides quote no prices and link to each other", () => {
    const cost = guideById("ferris-wheel-rental-cost")!;
    const wedding = guideById("ferris-wheel-wedding-rental")!;
    for (const g of [cost, wedding]) expect(textOf(g), g.id).not.toMatch(/\d/);
    expect(cost.related?.map((r) => r.id)).toContain("ferris-wheel-wedding-rental");
    expect(wedding.related?.map((r) => r.id)).toContain("ferris-wheel-rental-cost");
    for (const id of ["whats-included"]) expect(cost.sections.find((s) => s.id === id)!.items.every((i) => i.endsWith("?")), id).toBe(true);
    for (const id of ["venue", "timing", "operator-questions"]) expect(wedding.sections.find((s) => s.id === id)!.items.every((i) => i.endsWith("?")), id).toBe(true);
  });
});

describe("short answers and dates", () => {
  it("every guide opens with a short answer that stands on its own, and dates that make sense", () => {
    for (const g of GUIDES) {
      const words = g.answer.split(/\s+/).length;
      expect(words, g.id).toBeGreaterThanOrEqual(30);
      expect(words, g.id).toBeLessThanOrEqual(75);
      expect(g.published, g.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(g.updated >= g.published, g.id).toBe(true);
      expect(g.metaTitle.length, g.id).toBeLessThanOrEqual(60);
      expect(g.metaDescription.length, g.id).toBeLessThanOrEqual(165);
    }
  });
});

describe("ride figures from our listings", () => {
  const f = rideFigures();

  it("show a ride type only with enough listings behind it, and match the listings", () => {
    expect(f.space.length).toBeGreaterThanOrEqual(10);
    expect(f.height.length).toBeGreaterThanOrEqual(20);
    for (const s of f.space) expect(s.listings, s.rideType).toBeGreaterThanOrEqual(5);
    for (const h of f.height) expect(h.listings, h.rideType).toBeGreaterThanOrEqual(10);
    const counted = RIDES.filter((r) => r.rideType === "carousel" && r.facts.some((x) => x.label === "Space needed (operator's figure)")).length;
    expect(spaceFigure("carousel")!.listings).toBe(counted);
  });

  it("keep the sizes and heights in order and plausible", () => {
    const area = (p: { long: number; short: number }) => p.long * p.short;
    for (const s of f.space) {
      expect(area(s.low), s.rideType).toBeLessThanOrEqual(area(s.middle));
      expect(area(s.middle), s.rideType).toBeLessThanOrEqual(area(s.high));
      expect(area(s.high), s.rideType).toBeLessThanOrEqual(area(s.largest));
      expect(s.middle.long, s.rideType).toBeGreaterThanOrEqual(s.middle.short);
    }
    for (const h of f.height) {
      expect(h.low, h.rideType).toBeGreaterThanOrEqual(24);
      expect(h.low <= h.middle && h.middle <= h.high, h.rideType).toBe(true);
      expect(h.high, h.rideType).toBeLessThanOrEqual(60);
    }
  });

  it("the same number appears in the guide, its answer and the ride pages", () => {
    const wheel = footprintText(spaceFigure("ferris-wheel")!.middle);
    const g = guideById("carnival-ride-space-requirements")!;
    expect(g.answer).toContain(wheel);
    expect(g.figures!.rows.find((r) => r[0] === "Ferris wheel")![1]).toBe(wheel);
    expect(figuresFaq("ferris-wheel")!.a).toContain(wheel);
    for (const r of [...g.figures!.rows, ...guideById("carnival-ride-height-requirements")!.figures!.rows]) expect(r.every(Boolean)).toBe(true);
    expect(figuresFaq("not-a-ride-type")).toBeNull();
  });
});
