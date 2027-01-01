/**
 * Near-copy report for the inventory city pages; decides which of them search engines may list.
 *   npm run pseo:duplicates   (writes reports/pseo-duplicates.json and src/lib/inventory/index-eligible.json)
 *
 * City pages share one template, so what tells them apart is the rides they show. Two pages of a family (city, or one
 * ride type + city) are near copies when both are at least DUP alike:
 *   - full: overlap (Jaccard) of all listings within the radius
 *   - shown: overlap of the 12 (city) or 24 (ride + city) cards on the page
 * Pages are taken one by one, and a page is held back only if a page already kept is a near copy of it, compared
 * directly. Order: pages of the indexing waves (Google has known them longest), then by population. A city of BIG_CITY
 * people or more always keeps its own city page.
 *
 * Until 2027-01-01 groups were chained (A like B, B like C), which hid a page behind a city up to 300 miles away whose
 * rides were not the same.
 *
 * The inventory gates read index-eligible.json, which is stamped with the snapshot it was computed from: stale → no city
 * page is indexable. Rerun after every inventory change. Nothing is redirected or re-canonicalised.
 */
import fs from "node:fs";
import { milesBetween } from "../src/lib/catalog/operator-search";
import { CITIES, INVENTORY_GENERATED_AT, PSEO_INVENTORY, ridesNear, type City } from "../src/lib/inventory";
import { PSEO_PILOT } from "../src/lib/inventory/pilot";
import { US_STATES } from "../src/lib/taxonomy";

const PAIR_MILES = 60;
const DUP_JACCARD = 0.9;
const DUP_SHOWN = 0.9;
const BIG_CITY = 250_000;
const KNOWN = new Set<string>(PSEO_PILOT.paths);
const slug = (c: City) => `/${US_STATES.find((s) => s.code === c.state)!.slug}/${c.slug}`;

interface Page { path: string; city: City; ids: string[]; shown: string[] }
const jaccard = (a: Set<string>, b: Set<string>) => {
  let i = 0;
  for (const x of a) if (b.has(x)) i++;
  return a.size + b.size === 0 ? 1 : i / (a.size + b.size - i);
};

function analyse(family: string, pages: Page[]) {
  const sets = pages.map((p) => ({ full: new Set(p.ids), shown: new Set(p.shown) }));
  const pairs: { a: string; b: string; miles: number; full: number; shown: number; sameOrder: boolean }[] = [];
  for (let i = 0; i < pages.length; i++) {
    for (let j = i + 1; j < pages.length; j++) {
      const miles = Math.round(milesBetween(pages[i].city, pages[j].city));
      if (miles > PAIR_MILES) continue;
      const full = jaccard(sets[i].full, sets[j].full);
      const shown = jaccard(sets[i].shown, sets[j].shown);
      const sameOrder = pages[i].shown.join() === pages[j].shown.join();
      pairs.push({ a: pages[i].path, b: pages[j].path, miles, full: +full.toFixed(3), shown: +shown.toFixed(3), sameOrder });
    }
  }
  // Who is kept, and which kept page each of the others copies.
  const order = pages.map((_, i) => i).sort((a, b) => +KNOWN.has(pages[b].path) - +KNOWN.has(pages[a].path) || pages[b].city.pop - pages[a].city.pop || pages[a].path.localeCompare(pages[b].path));
  const kept: number[] = [];
  const copies = new Map<number, number[]>();
  for (const i of order) {
    const own = KNOWN.has(pages[i].path) || (family === "city" && pages[i].city.pop >= BIG_CITY);
    const like = own ? undefined : kept.find((k) => jaccard(sets[i].full, sets[k].full) >= DUP_JACCARD && jaccard(sets[i].shown, sets[k].shown) >= DUP_SHOWN);
    if (like === undefined) kept.push(i);
    else copies.set(like, [...(copies.get(like) ?? []), i]);
  }
  const dupGroups = [...copies].map(([k, l]) => [pages[k], ...l.map((i) => pages[i])]).sort((a, b) => b.length - a.length);
  const pct = (n: number) => (pairs.length ? +((100 * n) / pairs.length).toFixed(1) : 0);
  return {
    family,
    pages: pages.length,
    adjacentPairs: pairs.length,
    pairsFullOverlapAtLeast90pct: pct(pairs.filter((p) => p.full >= 0.9).length),
    pairsShownIdenticalSet: pct(pairs.filter((p) => p.shown === 1).length),
    pairsShownIdenticalOrder: pct(pairs.filter((p) => p.sameOrder).length),
    medianFullOverlap: pairs.length ? [...pairs].sort((a, b) => a.full - b.full)[Math.floor(pairs.length / 2)].full : null,
    nearDuplicateGroups: dupGroups.length,
    pagesInNearDuplicateGroups: dupGroups.reduce((n, g) => n + g.length, 0),
    distinctPagesAfterGrouping: pages.length - dupGroups.reduce((n, g) => n + g.length - 1, 0),
    largestGroups: dupGroups.slice(0, 15).map((g) => ({ head: g[0].path, size: g.length, members: g.slice(1, 12).map((p) => p.path) })),
    groupHeadOf: Object.fromEntries(dupGroups.flatMap((g) => g.map((p) => [p.path, g[0].path]))),
  };
}

const cityPages: Page[] = [];
const rideCityPages = new Map<string, Page[]>();
for (const c of CITIES) {
  const near = ridesNear(c.lat, c.lng);
  if (near.length >= PSEO_INVENTORY.cityMinRides) cityPages.push({ path: slug(c), city: c, ids: near.map((r) => r.id), shown: near.slice(0, 12).map((r) => r.id) });
  const byType = new Map<string, string[]>();
  for (const r of near) if (r.rideType) byType.set(r.rideType, [...(byType.get(r.rideType) ?? []), r.id]);
  for (const [t, ids] of byType) {
    if (ids.length < PSEO_INVENTORY.rideCityMinRides) continue;
    rideCityPages.set(t, [...(rideCityPages.get(t) ?? []), { path: `${slug(c)}/${t}`, city: c, ids, shown: ids.slice(0, 24) }]);
  }
}

const city = analyse("city", cityPages);
const rideCity = [...rideCityPages].map(([t, pages]) => analyse(`ride-city:${t}`, pages));
const sum = (k: "pages" | "distinctPagesAfterGrouping" | "pagesInNearDuplicateGroups") => rideCity.reduce((n, r) => n + r[k], 0);
const out = {
  generatedFrom: "src/lib/inventory/rides.json + src/lib/geo/cities.json",
  settings: { radiusMiles: PSEO_INVENTORY.radiusMiles, pairMiles: PAIR_MILES, dupJaccard: DUP_JACCARD, dupShown: DUP_SHOWN, bigCity: BIG_CITY },
  city: { ...city, groupHeadOf: undefined },
  rideCitySummary: { pages: sum("pages"), pagesInNearDuplicateGroups: sum("pagesInNearDuplicateGroups"), distinctPagesAfterGrouping: sum("distinctPagesAfterGrouping") },
  rideCityByType: rideCity.map((r) => ({ ...r, groupHeadOf: undefined, largestGroups: r.largestGroups.slice(0, 5) })).sort((a, b) => b.pages - a.pages),
  groupHeadOf: { ...city.groupHeadOf, ...Object.assign({}, ...rideCity.map((r) => r.groupHeadOf)) },
};
const headOf = out.groupHeadOf as Record<string, string>;
const allPages = [...cityPages, ...[...rideCityPages.values()].flat()].map((p) => p.path);
const eligible = allPages.filter((p) => (headOf[p] ?? p) === p).sort();
fs.writeFileSync("src/lib/inventory/index-eligible.json", `${JSON.stringify({ inventoryGeneratedAt: INVENTORY_GENERATED_AT, settings: out.settings, count: eligible.length, paths: eligible })}\n`);
fs.mkdirSync("reports", { recursive: true });
fs.writeFileSync("reports/pseo-duplicates.json", `${JSON.stringify(out, null, 2)}\n`);
console.log(JSON.stringify({ city: { ...city, largestGroups: city.largestGroups.slice(0, 6).map((g) => `${g.head} (+${g.size - 1})`), groupHeadOf: undefined }, rideCity: out.rideCitySummary }, null, 2));
