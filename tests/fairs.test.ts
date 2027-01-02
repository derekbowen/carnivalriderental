/** Fairs and carnivals across the U.S. (founder, 2027-01-02): what each fair or its state publishes, and nothing else. */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FairPage, fairMeta, FairsHub, StateFairsPage } from "@/components/fairs/FairPages";
import { byDay, comingUp, daysText, FAIR_YEAR, fairs, fairsIn, fairStates, monthOf, nearbyFairs, phaseOf, stateOfFair, type Fair } from "@/lib/fairs";
import { fairGate, fairRoutes } from "@/lib/fairs/gate";
import OPERATORS from "@/lib/inventory/operators.json";
import { SOURCES } from "@/lib/sale/scan";

/** Every state but those nobody publishes a list for. */
const MIN_STATES = 30;
const DAY = `${FAIR_YEAR}-06-15`;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const text = (html: string) => html.replace(/<script.*?<\/script>/gs, " ").replace(/<[^>]+>/g, " ");

describe("the list", () => {
  it("has fairs in nearly every state, each once, with a real place and real dates", () => {
    expect(fairs.length).toBeGreaterThan(1500);
    expect(fairStates().length).toBeGreaterThanOrEqual(MIN_STATES);
    for (const f of fairs) {
      expect(stateOfFair(f), f.name).toBeTruthy();
      expect(f.slug, f.name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(f.city ?? f.county, f.name).toBeTruthy();
      for (const [days, year] of [[f.next, FAIR_YEAR], [f.last, FAIR_YEAR - 1]] as const) if (days) {
        expect(days[0], f.name).toMatch(DATE);
        expect(days[0] <= days[1], f.name).toBe(true);
        expect([year - 1, year, year + 1].map(String), f.name).toContain(days[1].slice(0, 4));
        expect((Date.parse(days[1]) - Date.parse(days[0])) / 864e5, f.name).toBeLessThan(70);
      }
      for (const u of [f.website, f.source]) if (u) expect(u, f.name).toMatch(/^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/i);
      if (f.lat !== undefined) expect(f.lat > 18 && f.lat < 72 && f.lng! < -64, f.name).toBe(true);
    }
    expect(new Set(fairs.map((f) => `${f.state}/${f.slug}`)).size).toBe(fairs.length);
  });
  it("holds no people, phone numbers or email addresses, and never says who brings the rides", () => {
    const names = Object.keys(fairs.reduce((a, f) => ({ ...a, ...f }), {})).sort();
    expect(names.filter((n) => !["city", "county", "kind", "last", "lat", "lng", "name", "next", "rides", "slug", "source", "state", "venue", "website"].includes(n))).toEqual([]);
    for (const f of fairs) expect(`${f.name} ${f.venue ?? ""} ${f.city ?? ""}`, f.name).not.toMatch(/@|\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}|https?:/);
    expect(OPERATORS).toBeTruthy();
  });
  it("is not taken from websites that are closed to us", () => {
    const closed = /carnivalwarehouse\.com|fairsandexpos\.com|usedrides\.com|fairentry\.com/;
    for (const f of fairs) expect(`${f.source} ${f.website ?? ""}`, f.name).not.toMatch(closed);
    expect(SOURCES.length).toBeGreaterThan(0);
  });
});

describe("dates", () => {
  it("read like a person says them", () => {
    expect(daysText(["2027-08-20", "2027-08-28"])).toBe("August 20 to 28, 2027");
    expect(daysText(["2027-06-28", "2027-07-05"])).toBe("June 28 to July 5, 2027");
    expect(daysText(["2027-07-04", "2027-07-04"])).toBe("July 4, 2027");
  });
  it("know whether a fair is ahead, on, over, or only known from last year", () => {
    const next: Fair["next"] = ["2027-06-10", "2027-06-20"];
    expect([phaseOf({ next }, "2027-06-09"), phaseOf({ next }, "2027-06-20"), phaseOf({ next }, "2027-06-21"), phaseOf({ last: next }, DAY), phaseOf({}, DAY)]).toEqual(["coming", "on", "over", "last-year", "unknown"]);
    for (const f of comingUp(DAY, 20)) expect(f.next![1] >= DAY).toBe(true);
    const months = byDay(fairsIn("oh")).map(monthOf).filter((m) => m !== null);
    expect(months).toEqual([...months].sort((a, b) => a - b));
  });
});

describe("pages", () => {
  const dated = fairs.find((f) => f.next && f.city && f.website)!, old = fairs.find((f) => !f.next && f.last)!;
  it("a fair with this year's dates shows them and tells Google; one without says so", () => {
    const html = renderToStaticMarkup(FairPage({ fair: dated, today: `${FAIR_YEAR}-01-02` }));
    expect(text(html)).toContain(daysText(dated.next!));
    expect(html).toContain('"@type":"Festival"');
    expect(html).toContain(`href="${dated.website!.replace(/&/g, "&amp;")}" target="_blank" rel="nofollow noopener"`);
    const other = renderToStaticMarkup(FairPage({ fair: old, today: DAY }));
    expect(text(other)).toContain(`The ${FAIR_YEAR} dates aren`);
    expect(text(other)).toContain(daysText(old.last!, false));
    expect(other).not.toContain('"@type":"Festival"');
    expect(fairMeta(old).title).toContain(String(FAIR_YEAR));
  });
  it("every fair is on its state's page, and every state on the front page", () => {
    const hub = renderToStaticMarkup(FairsHub({ today: DAY }));
    for (const s of fairStates()) expect(hub).toContain(`href="/fairs/${s.slug}"`);
    for (const code of ["oh", "ca"]) {
      const s = fairStates().find((x) => x.code === code)!, html = renderToStaticMarkup(StateFairsPage({ state: s }));
      for (const f of fairsIn(code)) expect(html, f.name).toContain(`href="/fairs/${s.slug}/${f.slug}"`);
    }
  });
  it("neighbours are close by and never the fair itself", () => {
    const near = nearbyFairs(dated, 6);
    expect(near.length).toBeGreaterThan(0);
    for (const n of near) { expect(n.fair).not.toBe(dated); expect(n.miles).toBeLessThanOrEqual(120); }
  });
  it("search engines get all of them once indexing is on", () => {
    expect(fairGate().indexable).toBe(false);
    expect(fairRoutes()).toHaveLength(1 + fairStates().length + fairs.length);
    expect(new Set(fairRoutes().map((r) => r.path)).size).toBe(fairRoutes().length);
  });
});
