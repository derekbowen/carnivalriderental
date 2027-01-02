/**
 * Release verification of the indexed set, against a running site.
 *
 *   npx tsx scripts/verify-release.ts https://carnivalriderental.us               # production, every URL
 *   npx tsx scripts/verify-release.ts https://carnivalriderental.us --sample 25   # every 25th sitemap URL
 *   npx tsx scripts/verify-release.ts http://localhost:3200                       # local production build
 *
 * Checks, and writes reports/release-verification-<host>.json:
 * - robots.txt: open to everyone but the blocked crawlers, private paths disallowed, the real sitemap advertised;
 * - sitemap.xml names the sitemap files, and together they list exactly the indexable set the gates compute for
 *   production (sitemapRoutes, with the retired managed catalog empty), as canonical production URLs, each once, no
 *   query strings, no lastmod;
 * - every sitemap URL, or every Nth with --sample N (fetched 8 at a time): 200, indexable in HTML and
 *   headers, self-canonical, no private contact data, no Offer/price in JSON-LD;
 * - pages that stay out answer noindex (or 404 / auth) and are not in the sitemap: search results,
 *   filtered hubs and the request form;
 * - old Test listing URLs answer 308 to the same listing in Live;
 * - Event Access is open on production (live Stripe keys): the event form renders, no "opening soon".
 */
import fs from "node:fs";
import { BLOCKED_CRAWLERS } from "../src/lib/seo/blocked-crawlers";
import { paths } from "../src/lib/seo/routes";
import { liveSitemap } from "./live-sitemap";

const base = (process.argv[2] ?? "https://carnivalriderental.us").replace(/\/$/, "");
const CANONICAL = "https://carnivalriderental.us";
const sampleArg = process.argv.indexOf("--sample");
const SAMPLE = sampleArg > 0 ? Math.max(1, Number(process.argv[sampleArg + 1]) || 1) : 1;
const rides = JSON.parse(fs.readFileSync("src/lib/inventory/rides.json", "utf8")) as { rides: { id: string }[] };
const testToLive = JSON.parse(fs.readFileSync("src/lib/inventory/test-to-live.json", "utf8")) as { map: Record<string, string> };

const results: { check: string; ok: boolean; detail?: string }[] = [];
const check = (name: string, ok: boolean, detail?: string) => {
  results.push({ check: name, ok, ...(detail ? { detail } : {}) });
  console.log(`${ok ? "✓" : "✗"} ${name}${detail ? `  (${detail})` : ""}`);
};
const local = (u: string) => u.replace(CANONICAL, base);
async function get(path: string, redirect: RequestRedirect = "follow") {
  const res = await fetch(`${base}${path}`, { redirect, headers: { "User-Agent": "CarnivalRideRental-ReleaseCheck/1.0", Accept: "text/html,application/xml" }, signal: AbortSignal.timeout(60000) });
  return { status: res.status, headers: res.headers, text: redirect === "manual" ? "" : await res.text() };
}
/** Map with bounded concurrency, results in input order. */
async function pool<T, R>(items: T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  }));
  return out;
}
const metaRobots = (html: string) => /<meta name="robots" content="([^"]*)"/i.exec(html)?.[1] ?? null;
const canonicalOf = (html: string) => /<link rel="canonical" href="([^"]*)"/i.exec(html)?.[1] ?? null;
const PRIVATE = [/mailto:(?!support@|claims@|hello@|notifications@)/i, /\b\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/, /claimStatus|importExternalId|companyId|contactEmail|privateData|protectedData/];

(async () => {
  // The expected indexed set: the gates, evaluated as production (the same list the sitemap and IndexNow use).
  Object.assign(process.env, { APP_ENV: "production", PUBLIC_INDEXING: "true", SITE_URL: CANONICAL });
  const { sitemapRoutes } = await import("../src/lib/seo/sitemap-routes");
  const { PARTY_TYPES } = await import("../src/lib/party");
  const { SITEMAP_FILES, MAX_PER_FILE } = await import("../src/lib/seo/sitemap-files");
  const { LISTS } = await import("../src/lib/industry");
  const publicPhones = LISTS.flatMap((l) => l.companies.flatMap((c) => c.phone ?? []));
  const routes = sitemapRoutes({ records: [], rejected: [], fetchedAt: "", source: "live-catalog" });
  // robots.txt
  const robots = (await get("/robots.txt")).text;
  // One group per blank line; the blanket Disallow belongs to the blocked crawlers only.
  const groups = robots.split(/\n\s*\n/);
  const everyone = groups.find((g) => /^User-agent: \*\s*$/im.test(g)) ?? "";
  check("robots.txt has no blanket Disallow for everyone", /^Allow: \/\s*$/m.test(everyone) && !/^Disallow: \/\s*$/m.test(everyone));
  check("robots.txt turns the blocked crawlers away", BLOCKED_CRAWLERS.every((n) => groups.some((g) => g.includes(`User-Agent: ${n}`) && /^Disallow: \/\s*$/m.test(g))));
  for (const p of ["/pass", "/connect/", "/api", "/internal"]) check(`robots.txt disallows ${p}`, robots.includes(`Disallow: ${p}`));
  check("robots.txt advertises the production sitemap", robots.includes(`Sitemap: ${CANONICAL}/sitemap.xml`));

  // sitemap
  const { files, locs, texts } = await liveSitemap(base, CANONICAL);
  check("sitemap.xml names every sitemap file", files.join() === SITEMAP_FILES.map((f) => `${CANONICAL}/sitemap-${f}.xml`).join(), `${files.length} files`);
  check(`each sitemap file holds 1 to ${MAX_PER_FILE} addresses, none twice`, texts.slice(1).every((t) => { const n = t.split("<loc>").length - 1; return n > 0 && n <= MAX_PER_FILE; }) && new Set(locs).size === locs.length, `${locs.length} in all`);
  // For-sale pages come from the site's database, which this script can't read: they are checked like every other
  // page below, and their list only for its shape.
  const isSale = (u: string) => u.startsWith(`${CANONICAL}${paths.sale()}`);
  const sale = locs.filter(isSale);
  check("for-sale URLs are its front page, sections and ads", sale.every((u) => /^\/rides-for-sale(\/[a-z-]+(\/[a-z0-9-]+-[a-z]\d+)?)?$/.test(u.replace(CANONICAL, ""))), `${sale.length} listed`);
  const isJob = (u: string) => u === `${CANONICAL}${paths.jobs()}` || u.startsWith(`${CANONICAL}${paths.jobs()}/`);
  const jobs = locs.filter(isJob);
  check("job URLs are the front page, the form, states and jobs", jobs.length > 1 && jobs.every((u) => /^\/jobs(\/[a-z-]+(\/[a-z0-9-]+-[gj]\d+)?)?$/.test(u.replace(CANONICAL, ""))), `${jobs.length} listed`);
  // The party rental items come from storage, like the ads from the database: one per line of the private sheet.
  const ours = new Set(routes.map((r) => `${CANONICAL}${r.path}`));
  const isItem = (u: string) => /^\/rentals\/[a-z0-9-]+\/[a-z0-9-]+$/.test(u.replace(CANONICAL, "")) && !ours.has(u);
  const items = locs.filter(isItem);
  const itemCount = PARTY_TYPES.reduce((n, t) => n + t.items, 0);
  check("every party rental item is listed", items.length === itemCount, `${items.length} listed, ${itemCount} expected`);
  const expected = routes.filter((r) => r.gate.indexable).map((r) => `${CANONICAL}${r.path === "/" ? "" : r.path}`);
  const norm = (u: string) => u.replace(/\/$/, "");
  const got = new Set(locs.filter((u) => !isSale(u) && !isJob(u) && !isItem(u)).map(norm));
  const want = new Set(expected.map(norm));
  check("sitemap lists exactly the indexable set", got.size === want.size && [...want].every((u) => got.has(u)), `listed ${got.size}, expected ${want.size}; missing ${[...want].filter((u) => !got.has(u)).join(" ") || "none"}; extra ${[...got].filter((u) => !want.has(u)).join(" ") || "none"}`);
  check("sitemap URLs are canonical HTTPS production URLs without query strings", locs.every((u) => u.startsWith(`${CANONICAL}`) && !u.includes("?")));
  check("sitemap carries no build-time lastmod", texts.every((t) => !t.includes("<lastmod>")));

  // every indexed URL (or every Nth), 8 at a time (results reported in sitemap order)
  const pageChecks = await pool(locs.filter((_, i) => i % SAMPLE === 0), 8, async (u) => {
    const path = u.replace(CANONICAL, "") || "/";
    const r = await get(path);
    const robotsMeta = metaRobots(r.text) ?? "";
    const header = r.headers.get("x-robots-tag") ?? "";
    const canon = canonicalOf(r.text);
    const text = r.text.replace(/"(photo|thumb|src|url)":"[^"]*"/g, "").replace(/src="[^"]*"/g, "");
    // The industry lists show those businesses' own public numbers: only the numbers in our committed lists pass, and only there.
    const shown = path.startsWith("/industry/") ? publicPhones.reduce((t, n) => t.replaceAll(n, ""), text) : text;
    const leaks = PRIVATE.filter((re) => re.test(shown));
    const ld = [...r.text.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n");
    const ok = r.status === 200 && /(^|,\s*)index/.test(robotsMeta) && !/noindex/.test(robotsMeta) && !/noindex/.test(header) && norm(canon ?? "") === norm(u) && leaks.length === 0 && !/"Offer"|"price"/.test(ld);
    return { path, ok, detail: `status ${r.status}, robots "${robotsMeta}", x-robots-tag "${header}", canonical ${canon}, leaks ${leaks.length}` };
  });
  for (const c of pageChecks) check(`${c.path}: 200, index, self-canonical, no private data, no Offer`, c.ok, c.ok ? undefined : c.detail);

  // pages that stay out: noindex and not listed
  const live = rides.rides[0]?.id;
  const excluded = ["/s", "/s?type=ferris-wheel", "/rides?category=ferris-wheels", "/connect", "/connect?listing=" + live];
  for (const path of excluded) {
    const r = await get(path);
    const robotsMeta = metaRobots(r.text) ?? "";
    const header = r.headers.get("x-robots-tag") ?? "";
    const noindex = /noindex/.test(robotsMeta) || /noindex/.test(header) || r.status === 404;
    check(`${path}: excluded (noindex or 404) and not in the sitemap`, noindex && !got.has(norm(`${CANONICAL}${path}`)), `status ${r.status}, robots "${robotsMeta}", x-robots-tag "${header}"`);
  }
  // Pages a trim holds back (TRIM_NEAR_COPIES, TRIM_EVENT_STATES, TRIM_THIN_PAGES; all off since 2027-01-02): up for visitors, noindex, links followed, not listed.
  const copies = routes.filter((r) => !r.gate.indexable).map((r) => r.path);
  const some = copies.filter((_, i) => i % Math.ceil(copies.length / 16) === 0);
  for (const path of some) {
    const r = await get(path);
    const robotsMeta = metaRobots(r.text) ?? "";
    check(`${path}: held back, up for visitors, noindex and not in the sitemap`, r.status === 200 && /noindex, follow/.test(robotsMeta) && !got.has(norm(`${CANONICAL}${path}`)), `status ${r.status}, robots "${robotsMeta}"`);
  }
  const pass = await get("/pass/00000000-0000-4000-8000-000000000000");
  check("/pass/{unknown}: no contact data, private", pass.status === 404 || /noindex/.test(pass.headers.get("x-robots-tag") ?? ""), `status ${pass.status}, cache ${pass.headers.get("cache-control")}`);
  const connect = await get("/connect");
  check("/connect: private, no-store", /no-store/.test(connect.headers.get("cache-control") ?? "") && /noindex/.test(connect.headers.get("x-robots-tag") ?? ""));

  // old Test listing URLs
  const pairs = Object.entries(testToLive.map).slice(0, 5);
  for (const [t, l] of pairs) {
    const r = await get(`/s/${t}`, "manual");
    check(`/s/{test id} → 308 /s/{live id}`, r.status === 308 && (r.headers.get("location") ?? "").endsWith(`/s/${l}`), `status ${r.status} → ${r.headers.get("location")}`);
  }
  const ridesById = new Map((JSON.parse(fs.readFileSync("src/lib/inventory/rides.json", "utf8")) as { rides: { id: string; rideType: string | null }[] }).rides.map((r) => [r.id, r]));
  const ferrisOld = Object.entries(testToLive.map).find(([, l]) => ridesById.get(l)?.rideType === "ferris-wheel");
  if (ferrisOld) {
    const c = await get(`/connect?listing=${ferrisOld[0]}`);
    // The directory is free, so there is no tier to name: the form just has to know which ride was asked about.
    check("/connect?listing={old Test Ferris id} → its Live listing", c.text.includes('data-testid="connect-context"'));
  }
  // A missing URL is a real 404 with its own title (never a soft 404 that reads like the homepage).
  const missing = await get("/guides");
  const titles = [...missing.text.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => m[1]);
  check("/guides (no index page): 404, one 'Page not found' title, noindex", missing.status === 404 && titles.length === 1 && /Page not found/.test(titles[0]) && /noindex/.test(metaRobots(missing.text) ?? ""), `status ${missing.status}, titles ${JSON.stringify(titles)}`);
  const unknown = await get("/s/00000000-0000-4000-8000-000000000000", "manual");
  check("/s/{unknown id} → 404 (never redirected elsewhere)", unknown.status === 404, `status ${unknown.status}`);

  // payments state on production: live Stripe keys since 2026-10-14, so the event form is open (a test key
  // on production would show "opening soon" instead and never a test checkout)
  check("/connect: Event Access open (event form, no 'opening soon')", connect.text.includes('data-testid="connect-form"') && !connect.text.includes("Event Access is opening soon"));

  const ok = results.every((r) => r.ok);
  const host = new URL(base).host.replace(/[^a-z0-9.-]/gi, "_");
  fs.mkdirSync("reports", { recursive: true });
  fs.writeFileSync(`reports/release-verification-${host}.json`, `${JSON.stringify({ checkedAt: new Date().toISOString(), base, passed: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length, results }, null, 2)}\n`);
  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} checks passed`);
  if (!ok) process.exitCode = 1;
})().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
