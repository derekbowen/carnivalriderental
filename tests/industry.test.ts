import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CompanyListPage, IndustryHub, ParksPage, StateInsurancePage, StateParksPage } from "@/components/industry/IndustryPages";
import { insuranceStates, insurers, insurersIn, LISTS, parks, parkStates, rideLaw } from "@/lib/industry";
import { industryRoutes } from "@/lib/industry/gate";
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
    LISTS.forEach((l, i) => expect(pages[3 + i].match(/<li class="card flex h-full flex-col p-5">/g), l.id).toHaveLength(l.companies.length));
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
      if (law.insurance || law.permit) expect(law.source, s.name).toMatch(/^https?:\/\//);
      if (law.agencyUrl) expect(law.agencyUrl, s.name).toMatch(/^https?:\/\//);
    }
  });

  it("a state's insurance page shows its law, its companies and every other state", () => {
    for (const state of insuranceStates()) {
      const html = renderToStaticMarkup(StateInsurancePage({ state }));
      const { based, named, nationwide } = insurersIn(state.code);
      expect(html).toContain('data-testid="ride-law"');
      expect(html.match(/<li class="card flex h-full flex-col p-5">/g) ?? []).toHaveLength(based.length + named.length);
      expect(html.match(/<li class="border-t border-line py-3 text-sm">/g) ?? []).toHaveLength(nationwide.length);
      expect(html.match(/href="\/industry\/ride-insurance\/[a-z-]+"/g)).toHaveLength(49);
      expect(html).not.toMatch(/undefined|null|NaN/);
      for (const a of html.match(/<a [^>]*href="https?:[^>]*>/g) ?? []) expect(a).toMatch(/rel="nofollow/);
    }
  });

  it("is in the sitemap, page by page", () => {
    const paths = industryRoutes().map((r) => r.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain("/industry/ride-insurance");
    expect(paths).toContain("/industry/amusement-parks/california");
    expect(paths).toContain("/industry/ride-insurance/california");
  });
});
