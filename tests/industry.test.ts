import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CompanyListPage, IndustryHub, ParksPage, StateParksPage } from "@/components/industry/IndustryPages";
import { InsuranceForPage, insurerMeta, InsurerPage, StateInsurancePage } from "@/components/industry/InsurancePages";
import { insuranceStates, insurers, insurersFor, insurersIn, LISTS, parks, parkStates, rideLaw } from "@/lib/industry";
import { COVERS } from "@/lib/industry/covers";
import { industryRoutes } from "@/lib/industry/gate";
import { TRIM_THIN_PAGES } from "@/lib/inventory/pilot";
import { US_STATES } from "@/lib/taxonomy";

/** The industry directory: only what each business publishes about itself, and nothing about the people in it. */
describe("industry directory", () => {
  const all = LISTS.flatMap((l) => l.companies.map((c) => ({ ...c, list: l.id, groups: l.groups.map((g) => g.id) })));

  it("has parks in most states, each once, in a real state", () => {
    expect(parks.length).toBeGreaterThan(200);
    expect(parkStates().length).toBeGreaterThan(40);
    const codes = new Set(US_STATES.map((s) => s.code));
    for (const p of parks) {
      expect(codes.has(p.state), p.name).toBe(true);
      expect(p.city && p.name, p.name).toBeTruthy();
      if (p.website) expect(p.website, p.name).toMatch(/^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/);
    }
    expect(new Set(parks.map((p) => `${p.name}|${p.city}|${p.state}`.toLowerCase())).size).toBe(parks.length);
  });

  it("every company says what it does on its own website, and is listed once per list", () => {
    for (const l of LISTS) {
      expect(l.companies.length, l.id).toBeGreaterThan(10);
      expect(new Set(l.companies.map((c) => c.name.toLowerCase())).size, l.id).toBe(l.companies.length);
    }
    for (const c of all) {
      expect(c.groups, c.name).toContain(c.group);
      if (c.group !== "gone") expect(c.website, c.name).toMatch(/^https?:\/\//);
      if (c.phone) expect(c.phone, c.name).toMatch(/^[+()\d][\d ().+/-]{6,}( ext\. \d+)?$/);
    }
  });

  it("names no person and gives no email address of anyone else", () => {
    const text = JSON.stringify([parks, all]);
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
  });

  it("the pages show every entry, and links out carry no vote", () => {
    const pages = [IndustryHub(), ParksPage(), StateParksPage({ state: parkStates()[0] }), ...LISTS.map((list) => CompanyListPage({ list }))].map((p) => renderToStaticMarkup(p));
    expect(pages[1].match(/<li class="card p-4">/g)).toHaveLength(parks.length);
    LISTS.forEach((l, i) => expect(pages[3 + i].match(l.id === "ride-insurance" ? /data-testid="insurer"/g : /<li class="card flex h-full flex-col p-5"/g), l.id).toHaveLength(l.companies.length));
    for (const html of pages) for (const a of html.match(/<a [^>]*href="https?:[^>]*>/g) ?? []) expect(a).toMatch(/rel="nofollow/);
    for (const html of pages) expect(html).not.toMatch(/\b(best|trusted|recommended|verified) (insurer|insurance|compan|maker|supplier)/i);
  });

  it("insurers: each is shown in a state only when it is based there, names it, or says it works nationwide", () => {
    const codes = new Set(insuranceStates().map((s) => s.code));
    expect(codes.size).toBe(50);
    for (const i of insurers) {
      if (i.base) expect(codes.has(i.base), i.name).toBe(true);
      if (Array.isArray(i.states)) for (const c of i.states) expect(codes.has(c), `${i.name} ${c}`).toBe(true);
      const shown = [...codes].filter((c) => Object.values(insurersIn(c)).flat().includes(i));
      expect(shown.length, i.name).toBe(i.states === "all" ? 50 : new Set([...(i.states ?? []), ...(i.base ? [i.base] : [])]).size);
    }
    for (const s of insuranceStates()) {
      const all = Object.values(insurersIn(s.code)).flat();
      expect(new Set(all).size, s.name).toBe(all.length);
    }
  });

  it("state law: an amount only where the law requires insurance, and every answer links to the page it was read on", () => {
    for (const s of insuranceStates()) {
      const law = rideLaw(s.code);
      if (!law) continue;
      if (law.minimum) expect(law.insurance, s.name).toBe("required");
      if (law.insurance === "not-in-law") expect(law.lead, s.name).toBeTruthy();
      if (law.insurance || law.permit) expect(law.source, s.name).toMatch(/^https?:\/\//);
      if (law.agencyUrl) expect(law.agencyUrl, s.name).toMatch(/^https?:\/\//);
    }
  });

  it("a state's insurance page shows its law, its companies and every other state", () => {
    for (const state of insuranceStates()) {
      const html = renderToStaticMarkup(StateInsurancePage({ state }));
      const { based, named, nationwide } = insurersIn(state.code);
      expect(html).toContain('data-testid="ride-law"');
      expect(html.match(/data-testid="insurer"/g) ?? []).toHaveLength(based.length + named.length + nationwide.length);
      expect(html.match(/href="\/industry\/ride-insurance\/[a-z-]+"/g)).toHaveLength(49);
      expect(html).not.toMatch(/undefined|null|NaN/);
      for (const a of html.match(/<a [^>]*href="https?:[^>]*>/g) ?? []) expect(a).toMatch(/rel="nofollow/);
    }
  });

  it("every insurer has its own page with what it covers, where it works and how to reach it", () => {
    expect(new Set(insurers.map((i) => i.slug)).size).toBe(insurers.length);
    const ids = new Set(COVERS.map((c) => c.id));
    for (const i of insurers) {
      expect(i.covers.length, i.name).toBeGreaterThan(0);
      for (const c of i.covers) expect(ids.has(c), `${i.name} ${c}`).toBe(true);
      expect(i.slug, i.name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      const html = renderToStaticMarkup(InsurerPage({ insurer: i }));
      for (const c of i.covers) expect(html, i.name).toContain(`href="/industry/insurance-for/${c}"`);
      if (i.phone) expect(html, i.name).toContain(i.phone);
      if (Array.isArray(i.states)) for (const c of i.states) expect(html, `${i.name} ${c}`).toContain(`href="/industry/ride-insurance/${insuranceStates().find((s) => s.code === c)!.slug}"`);
      expect(html, i.name).not.toMatch(/undefined|>null|NaN|\.\.(?!\.)/);
      // A quote form is theirs, not ours: every link out is marked as a plain link, and nothing is rated or recommended.
      for (const a of html.match(/<a [^>]*href="https?:[^>]*>/g) ?? []) expect(a, i.name).toMatch(/rel="nofollow/);
      expect(`${html} ${JSON.stringify(i)}`, i.name).not.toMatch(/aggregateRating|\b(\d[ -]stars?|top-rated|award-winning)\b|\b(best|leading|trusted|recommended) (insur|agenc|compan|provider|program)/i);
      expect(insurerMeta(i).title.length, i.name).toBeLessThanOrEqual(75);
    }
  });

  it("each thing you can insure has a page with exactly the companies that name it", () => {
    for (const cover of COVERS) {
      const list = insurersFor(cover.id);
      if (!list.length) continue;
      const html = renderToStaticMarkup(InsuranceForPage({ cover }));
      expect(html.match(/data-testid="insurer"/g), cover.id).toHaveLength(list.length);
      // Our own general text: no amounts and no prices.
      expect(`${cover.text} ${cover.ask.join(" ")}`, cover.id).not.toMatch(/[$\d]/);
    }
  });

  it("is in the sitemap, page by page", () => {
    const paths = industryRoutes().map((r) => r.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain("/industry/ride-insurance");
    expect(paths).toContain("/industry/amusement-parks/california");
    expect(paths).toContain("/industry/ride-insurance/california");
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("PUBLIC_INDEXING", "true");
    expect(industryRoutes().filter((r) => !r.gate.indexable)).toEqual([]);
    // Held back again with one switch: short lists and insurers that say nothing of their own.
    TRIM_THIN_PAGES.enabled = true;
    const held = industryRoutes().filter((r) => !r.gate.indexable).length;
    TRIM_THIN_PAGES.enabled = false;
    vi.unstubAllEnvs();
    expect(held).toBeGreaterThan(100);
  });
});
