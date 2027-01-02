import fs from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The pilot module with open indexing switched off (the rollback state, pilot.ts): only paths that
 * `allowed` accepts are approved, as under the waves.
 */
const mockWaves = (allowed: (p: string) => boolean) =>
  vi.doMock("@/lib/inventory/pilot", async () => ({
    ...(await vi.importActual<typeof import("@/lib/inventory/pilot")>("@/lib/inventory/pilot")),
    OPEN_INDEXING: { enabled: false },
    nearCopiesHeldBack: () => true,
    thinPagesHeldBack: () => true,
    inPilot: allowed,
    approvedForIndexing: allowed,
  }));
const production = () => {
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("PUBLIC_INDEXING", "true");
};
const PRIVATE = /^\/(connect|pass|internal|api|requests|request|concierge|preview)(\/|$)|^\/s(\?|$)|\?/;

describe("indexing pilot allowlist", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); vi.doUnmock("@/lib/inventory/pilot"); });

  it("is enabled for the recorded waves, and every listed path is a real page that meets its supply gate", async () => {
    const { PSEO_PILOT, FIRST_COHORT_PATHS, TRIM_THIN_PAGES } = await import("@/lib/inventory/pilot");
    TRIM_THIN_PAGES.enabled = true; // so a page under its supply floor says so
    const { inventoryRoutes } = await import("@/lib/inventory");
    const wave2 = JSON.parse(fs.readFileSync("src/lib/inventory/indexing-wave-2.json", "utf8"));
    expect(PSEO_PILOT.enabled).toBe(true);
    // The authorization and the content review are recorded separately (the founder did not review pages).
    expect(PSEO_PILOT.authorization).toMatch(/Founder instruction, 2026-10-14/);
    expect(PSEO_PILOT.authorization).toMatch(/lets index 1000 pages/);
    expect(PSEO_PILOT.contentReview).toMatch(/NOT by the founder/);
    expect(wave2.authorization).toMatch(/Founder instruction, 2026-10-14/);
    expect(wave2.contentReview).toMatch(/NOT reviewed page by page by the founder/);
    // Wave 1 first and unchanged; wave 2 adds category hubs and city / ride + city pages up to the target.
    expect([...PSEO_PILOT.corePaths]).toEqual(["/", "/rides", "/categories/ferris-wheels", ...wave2.categoryPaths]);
    expect(PSEO_PILOT.paths.slice(0, FIRST_COHORT_PATHS.length)).toEqual([...FIRST_COHORT_PATHS]);
    const all = [...PSEO_PILOT.paths, ...PSEO_PILOT.corePaths];
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBe(wave2.targetIndexableUrls);
    const routes = new Map(inventoryRoutes().map((r) => [r.path, r]));
    for (const p of PSEO_PILOT.paths) {
      expect(routes.has(p), p).toBe(true);
      expect(routes.get(p)!.gate.reasons.some((x) => x.startsWith("only ")), p).toBe(false);
    }
    // No two pilot pages fall in the same near-duplicate group.
    const heads = JSON.parse(fs.readFileSync("reports/pseo-duplicates.json", "utf8")).groupHeadOf as Record<string, string>;
    for (const p of PSEO_PILOT.paths) expect(heads[p] ?? p, p).toBe(p);
  }, 30_000); // evaluates every route's gate on the full snapshot

  it("with open indexing off, it stands in for copy approval on listed paths only, never for the environment or supply gates", async () => {
    mockWaves((p) => ["/ohio/columbus", "/alaska/anchorage"].includes(p));
    const inv = await import("@/lib/inventory");
    const columbus = inv.cityBySlugs("ohio", "columbus")!;
    const anchorage = inv.cityBySlugs("alaska", "anchorage")!;
    const austin = inv.cityBySlugs("texas", "austin")!;
    // Environment gate still closed.
    expect(inv.inventoryCityGate(columbus).indexable).toBe(false);
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("PUBLIC_INDEXING", "true");
    expect(inv.inventoryCityGate(columbus)).toEqual({ indexable: true, reasons: [] });
    expect(inv.inventoryCityGate(austin).indexable).toBe(false); // not on the list
    expect(inv.inventoryCityGate(anchorage).indexable).toBe(false); // listed, but thin
    expect(inv.inventoryRideCityGate(columbus, "ferris-wheel").indexable).toBe(false); // only the exact path counts
  });
});

describe("wave 3: event pages and buyer guides (founder 2026-10-24)", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

  it("records its authorization, lists only real pages, and opens them only with indexing on", async () => {
    const { WAVE_3, inPilot } = await import("@/lib/inventory/pilot");
    const { GUIDES } = await import("@/lib/content/guides");
    const { OCCASIONS } = await import("@/lib/taxonomy");
    const { paths } = await import("@/lib/seo/routes");
    const { guideGate } = await import("@/lib/seo/pseo");
    expect(WAVE_3.authorization).toMatch(/Founder instruction, 2026-10-24/);
    expect(WAVE_3.contentReview).toMatch(/NOT reviewed page by page by the founder/);
    const events = new Set(OCCASIONS.map((o) => paths.occasion(o.id)));
    for (const p of WAVE_3.eventPaths) expect(events.has(p), p).toBe(true);
    const guides = new Set(GUIDES.map((g) => paths.guide(g.id)));
    // Later guides are approved by OPEN_INDEXING, not by this wave.
    for (const p of WAVE_3.guidePaths) expect(guides.has(p), p).toBe(true);
    for (const p of [...WAVE_3.eventPaths, ...WAVE_3.guidePaths]) expect(inPilot(p), p).toBe(true);
    // Only the listed event pages: the state versions and other events stay out.
    expect(inPilot("/events/weddings/texas")).toBe(false);
    expect(inPilot("/events/bar-mitzvahs")).toBe(false);
    expect(guideGate("ferris-wheel-rental-cost").indexable).toBe(false);
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("PUBLIC_INDEXING", "true");
    expect(guideGate("ferris-wheel-rental-cost")).toEqual({ indexable: true, reasons: [] });
  });
});

describe("near-duplicate gate (with open indexing off, only group heads can be indexed)", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); vi.doUnmock("@/lib/inventory/pilot"); vi.doUnmock("@/lib/inventory/index-eligible.json"); });
  // Every path approved but open indexing off: the near-duplicate gate is what remains.
  const approveAll = () => mockWaves(() => true);

  it("the eligible list matches the current snapshot", async () => {
    const eligible = JSON.parse(fs.readFileSync("src/lib/inventory/index-eligible.json", "utf8"));
    const { INVENTORY_GENERATED_AT } = await import("@/lib/inventory");
    expect(eligible.inventoryGeneratedAt).toBe(INVENTORY_GENERATED_AT);
  });

  it("with every other gate open, only heads are indexable; non-heads stay noindex with a self-canonical", async () => {
    approveAll();
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("PUBLIC_INDEXING", "true");
    const inv = await import("@/lib/inventory");
    const head = inv.cityBySlugs("california", "san-francisco")!;
    const member = inv.cityBySlugs("california", "fremont")!;
    expect(inv.inventoryCityGate(head)).toEqual({ indexable: true, reasons: [] });
    const g = inv.inventoryCityGate(member);
    expect(g.indexable).toBe(false);
    expect(g.reasons.join()).toMatch(/near-duplicate/);
    const meta = inv.inventoryMetadata({ path: "/california/fremont", title: "t", description: "d", gate: g });
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates?.canonical).toMatch(/\/california\/fremont$/);
    const routes = inv.inventoryRoutes();
    const eligible = JSON.parse(fs.readFileSync("src/lib/inventory/index-eligible.json", "utf8"));
    expect(routes.filter((r) => r.gate.indexable).length).toBe(eligible.count);
  }, 30_000); // evaluates every route's gate on the full snapshot

  it("a stale list blocks indexing everywhere", async () => {
    approveAll();
    vi.doMock("@/lib/inventory/index-eligible.json", () => ({ default: { inventoryGeneratedAt: "old", paths: ["/california/san-jose"] } }));
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("PUBLIC_INDEXING", "true");
    const inv = await import("@/lib/inventory");
    const g = inv.inventoryCityGate(inv.cityBySlugs("california", "san-jose")!);
    expect(g.indexable).toBe(false);
    expect(g.reasons.join()).toMatch(/stale/);
  });
});

describe("open indexing (founder 2026-10-27)", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

  it("records its authorization and its content review separately", async () => {
    const { OPEN_INDEXING } = await import("@/lib/inventory/pilot");
    expect(OPEN_INDEXING.enabled).toBe(true);
    expect(OPEN_INDEXING.authorization).toMatch(/Founder instruction, 2026-10-27/);
    expect(OPEN_INDEXING.authorization).toMatch(/undo all no index/);
    expect(OPEN_INDEXING.contentReview).toMatch(/NOT reviewed page by page by the founder/);
  });

  it("opens every public page, near copies and thin ones too, and nothing outside production", async () => {
    const inv = await import("@/lib/inventory");
    const pseo = await import("@/lib/seo/pseo");
    const { ALL_PAGES, nearCopiesHeldBack, thinPagesHeldBack, TRIM_EVENT_STATES } = await import("@/lib/inventory/pilot");
    const { operatorPageGate } = await import("@/lib/seo/publication");
    const { sitemapRoutes } = await import("@/lib/seo/sitemap-routes");
    const { stateBySlug, occasionById } = await import("@/lib/taxonomy");
    const { seoMetadata } = await import("@/lib/seo/metadata");
    const empty = { records: [], rejected: [], fetchedAt: "", source: "live-catalog" as const };
    const open = { indexable: true, reasons: [] };
    expect(ALL_PAGES.authorization).toMatch(/Founder instruction, 2027-01-02 .*Don't no index them/);
    expect([nearCopiesHeldBack(), thinPagesHeldBack(), TRIM_EVENT_STATES.enabled]).toEqual([false, false, false]);
    expect(sitemapRoutes(empty).filter((r) => r.gate.indexable)).toEqual([]);
    production();
    // A big city, a near copy of another city page, a town with few rides near it and one with none: each open and its own canonical.
    for (const [state, city] of [["california", "oakland"], ["california", "fremont"], ["colorado", "arvada"], ["alaska", "anchorage"]]) {
      const g = inv.inventoryCityGate(inv.cityBySlugs(state, city)!);
      expect(g, city).toEqual(open);
      expect(inv.inventoryMetadata({ path: `/${state}/${city}`, title: "t", description: "d", gate: g })).toMatchObject({ robots: { index: true, follow: true }, alternates: { canonical: expect.stringMatching(new RegExp(`/${state}/${city}$`)) } });
    }
    expect(inv.rideListingGate(inv.RIDES[0].id)).toEqual(open);
    for (const s of ["texas", "alaska"]) expect(pseo.stateGate(stateBySlug(s)!, empty), s).toEqual(open);
    expect(pseo.occasionGate(occasionById("bar-mitzvahs")!, empty)).toEqual(open);
    for (const s of ["texas", "alaska"]) {
      const eg = pseo.occasionStateGate(occasionById("bar-mitzvahs")!, stateBySlug(s)!, empty);
      expect(eg, s).toEqual(open);
      expect(seoMetadata({ path: `/${s}/bar-mitzvahs`, title: "t", description: "d", gate: eg })).toMatchObject({ robots: { index: true, follow: true }, alternates: { canonical: expect.stringMatching(new RegExp(`/${s}/bar-mitzvahs$`)) } });
    }
    expect(operatorPageGate()).toEqual(open);
    expect(inv.directoryGate()).toEqual(open);
    for (const p of pseo.SITE_PAGES) expect(pseo.sitePageGate(p), p).toEqual(open);
  }, 30_000);

  it("the sitemap holds every public page there is and never names a private page", async () => {
    production();
    const inv = await import("@/lib/inventory");
    const { US_STATES, OCCASIONS } = await import("@/lib/taxonomy");
    const { sitemapRoutes } = await import("@/lib/seo/sitemap-routes");
    const routes = sitemapRoutes({ records: [], rejected: [], fetchedAt: "", source: "live-catalog" });
    expect(routes.filter((r) => !r.gate.indexable)).toEqual([]);
    const open = new Set(routes.map((r) => r.path));
    expect(open.size).toBe(routes.length);
    for (const r of inv.RIDES) expect(open.has(`/s/${r.id}`), r.id).toBe(true);
    for (const c of inv.CITIES) expect(open.has(inv.inventoryCityPath(c)), c.slug).toBe(true);
    for (const s of US_STATES) for (const o of OCCASIONS) expect(open.has(`/${s.slug}/${o.id}`), `${s.slug} ${o.id}`).toBe(true);
    expect([...open].filter((p) => PRIVATE.test(p))).toEqual([]);
  }, 30_000);

  it("one sitemap file per kind of page, each with its own address, none over the limit, all named in /sitemap.xml", async () => {
    const files = await import("@/lib/seo/sitemap-files");
    const { SITEMAP_PARTS, sitemapPart } = await import("@/lib/seo/sitemap-routes");
    const snap = { records: [], rejected: [], fetchedAt: "", source: "live-catalog" as const };
    const locs = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(locs(await files.sitemapIndex().text())).toEqual([]);
    expect(locs(await files.sitemapFile(sitemapPart("rides", snap)).text())).toEqual([]);
    production();
    const index = files.sitemapIndex();
    expect(index.headers.get("content-type")).toMatch(/^application\/xml/);
    const named = locs(await index.text());
    const routes = (fs.readdirSync("src/app") as string[]).filter((f) => /^sitemap-.*\.xml$/.test(f));
    expect(named.map((n) => n.slice(1)).sort()).toEqual(routes.sort());
    // What comes from the database or from storage is made when it is asked for: a stored copy would be empty after every release.
    for (const f of routes) expect(fs.readFileSync(`src/app/${f}/route.ts`, "utf8"), f).toContain(`export const dynamic = "${/rental-items|for-sale|jobs/.test(f) ? "force-dynamic" : "force-static"}";`);
    for (const part of SITEMAP_PARTS) {
      expect(fs.readFileSync(`src/app/sitemap-${part}.xml/route.ts`, "utf8")).toContain(`sitemapPart("${part}"`);
      const list = locs(await files.sitemapFile(sitemapPart(part, snap)).text());
      expect(list.length, part).toBe(sitemapPart(part, snap).length);
      expect(list.length, part).toBeLessThan(45_000);
    }
    const one = { path: "/x", family: "x", gate: { indexable: true, reasons: [] } };
    expect(() => files.sitemapFile(Array.from({ length: 50_001 }, (_, i) => ({ ...one, path: `/x${i}` })))).toThrow(/50000/);
  }, 60_000);
});

describe("the trims (off since 2027-01-02): each still works when its switch is turned on again", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); vi.doUnmock("@/lib/inventory/pilot"); });
  const heads = JSON.parse(fs.readFileSync("reports/pseo-duplicates.json", "utf8")).groupHeadOf as Record<string, string>;
  const kept = new Set<string>(JSON.parse(fs.readFileSync("src/lib/inventory/index-eligible.json", "utf8")).paths);
  const empty = { records: [], rejected: [], fetchedAt: "", source: "live-catalog" as const };
  const turnOn = async (...which: ("TRIM_NEAR_COPIES" | "TRIM_EVENT_STATES" | "TRIM_THIN_PAGES")[]) => {
    const pilot = await import("@/lib/inventory/pilot");
    for (const w of which) pilot[w].enabled = true;
  };

  it("event-by-state pages: none is listed, every event's main page is, links still followed", async () => {
    await turnOn("TRIM_EVENT_STATES");
    production();
    const { pseoRoutes, occasionStateGate } = await import("@/lib/seo/pseo");
    const { OCCASIONS, occasionById, stateBySlug } = await import("@/lib/taxonomy");
    const { seoMetadata } = await import("@/lib/seo/metadata");
    const routes = pseoRoutes(empty);
    expect(routes.filter((r) => r.family === "occasion-state" && r.gate.indexable)).toEqual([]);
    const open = new Set(routes.filter((r) => r.gate.indexable).map((r) => r.path));
    for (const o of OCCASIONS) expect(open.has(`/events/${o.id}`), o.id).toBe(true);
    const eg = occasionStateGate(occasionById("bar-mitzvahs")!, stateBySlug("texas")!, empty);
    expect(eg).toEqual({ indexable: false, reasons: ["near-duplicate of the event's main page"] });
    expect(seoMetadata({ path: "/texas/bar-mitzvahs", title: "t", description: "d", gate: eg })).toMatchObject({ robots: { index: false, follow: true }, alternates: { canonical: expect.stringMatching(/\/texas\/bar-mitzvahs$/) } });
  }, 30_000);

  it("thin pages: a town with too few rides is noindex without a canonical, a state without rides too", async () => {
    await turnOn("TRIM_THIN_PAGES");
    production();
    const inv = await import("@/lib/inventory");
    const pseo = await import("@/lib/seo/pseo");
    const { stateBySlug } = await import("@/lib/taxonomy");
    const tg = inv.inventoryCityGate(inv.cityBySlugs("colorado", "arvada")!);
    expect(tg.reasons.join()).toMatch(/^only \d+ rides/);
    const tm = inv.inventoryMetadata({ path: "/colorado/arvada", title: "t", description: "d", gate: tg });
    expect(tm.robots).toEqual({ index: false, follow: false });
    expect(tm.alternates).toBeUndefined();
    expect(pseo.stateGate(stateBySlug("alaska")!, empty).indexable).toBe(false);
    expect(inv.inventoryRoutes().some((r) => r.path === "/alaska/anchorage")).toBe(false);
  }, 30_000);

  it("records the founder's words for each", async () => {
    const { TRIM_EVENT_STATES, TRIM_NEAR_COPIES } = await import("@/lib/inventory/pilot");
    expect(TRIM_EVENT_STATES.authorization).toMatch(/Trim event pages too/);
    expect(TRIM_NEAR_COPIES.authorization).toMatch(/Founder instruction, 2027-01-01/);
  });

  it("near copies: holds a page back only when a page we keep really shows the same rides, and keeps big cities and the first waves", async () => {
    await turnOn("TRIM_NEAR_COPIES");
    production();
    const inv = await import("@/lib/inventory");
    const { PSEO_PILOT } = await import("@/lib/inventory/pilot");
    const shown = (path: string) => {
      const [, st, city, type] = path.split("/");
      const c = inv.cityBySlugs(st, city)!;
      return new Set(inv.ridesNear(c.lat, c.lng).filter((r) => !type || r.rideType === type).map((r) => r.id));
    };
    const held = inv.inventoryRoutes().filter((r) => r.gate.reasons.some((x) => x.startsWith("near-duplicate"))).map((r) => r.path);
    expect(held.length).toBeGreaterThan(10_000);
    for (const p of held) expect(kept.has(heads[p]), p).toBe(true);
    for (const p of held.filter((_, i) => i % 400 === 0)) {
      const a = shown(p), b = shown(heads[p]);
      const both = [...a].filter((x) => b.has(x)).length;
      expect(both / (a.size + b.size - both), `${p} vs ${heads[p]}`).toBeGreaterThanOrEqual(0.9);
    }
    for (const p of PSEO_PILOT.paths) expect(kept.has(p), p).toBe(true);
    for (const c of inv.CITIES.filter((x) => x.pop >= 250_000)) expect(held).not.toContain(inv.inventoryCityPath(c));
  }, 30_000);

  it("the directory links every ride + city page we keep, and no near copy of one", async () => {
    const { directoryForState, directoryStates } = await import("@/lib/seo/directory");
    const linked = directoryStates().flatMap((s) => directoryForState(s.state).cities.flatMap((c) => c.rideTypes.map((t) => t.href)));
    expect(new Set(linked)).toEqual(new Set([...kept].filter((p) => p.split("/").length === 4)));
  }, 30_000);
});

describe("rollback: with open indexing off, only the waves are approved", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); vi.doUnmock("@/lib/inventory/pilot"); });

  it("closes every page outside the waves again", async () => {
    mockWaves((p) => p === "/guides/how-to-rent-carnival-rides");
    production();
    const inv = await import("@/lib/inventory");
    const pseo = await import("@/lib/seo/pseo");
    const { operatorPageGate } = await import("@/lib/seo/publication");
    const { categoryPageById } = await import("@/lib/content/category-pages");
    const { stateBySlug, occasionById } = await import("@/lib/taxonomy");
    const empty = { records: [], rejected: [], fetchedAt: "", source: "live-catalog" as const };
    expect(inv.inventoryCityGate(inv.cityBySlugs("texas", "dallas")!).reasons.join(" ")).toMatch(/not founder-approved/);
    expect(inv.rideListingGate(inv.RIDES[0].id).indexable).toBe(false);
    expect(inv.directoryGate().reasons).toContain("directory not founder-approved");
    expect(pseo.stateGate(stateBySlug("texas")!, empty).reasons).toContain("state page not approved for indexing");
    expect(pseo.occasionGate(occasionById("bar-mitzvahs")!, empty).reasons).toContain("occasion copy not approved");
    expect(pseo.occasionStateGate(occasionById("bar-mitzvahs")!, stateBySlug("texas")!, empty).indexable).toBe(false);
    expect(pseo.categoryHubGate({ ...categoryPageById("carousels")!, id: "not-in-the-indexed-set" }, empty).reasons).toContain("category copy not approved");
    expect(operatorPageGate()).toEqual({ indexable: false, reasons: ["operator page copy not approved"] });
    expect(pseo.sitePageGate("/privacy").indexable).toBe(false);
    expect(pseo.guideGate("how-to-rent-carnival-rides")).toEqual({ indexable: true, reasons: [] });
  });
});
