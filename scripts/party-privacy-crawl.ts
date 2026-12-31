/**
 * The handoff's privacy check on real pages: no company name, phone or website from the sheet may appear in the HTML.
 * Private inputs, so it runs by hand before party rental data is released, not in the test suite.
 *
 *   node -r ./scripts/party-real-items.cjs node_modules/next/dist/bin/next start -p 3300   # after `npm run build`, APP_ENV=development
 *   npx tsx scripts/party-privacy-crawl.ts http://localhost:3300 [every Nth item, default 1]
 *
 * Prints counts and page addresses, never the private value it found.
 */
import fs from "node:fs";
import { partyRoutes } from "../src/lib/party/routes";
import library from "../src/lib/photos/library.json";
import { paths } from "../src/lib/seo/routes";

type Row = Record<string, string | null>;
const SRC = "imports/party-rentals/source";
const [base, nth = "1"] = process.argv.slice(2);
if (!base) throw new Error("usage: party-privacy-crawl.ts <base url> [every Nth item]");
/** The sheet's Ready rows and everything scripts/party-more.py added, the same rows scripts/party-items.ts reads. */
const more: { items: Row[]; companies: Row[] } = fs.existsSync(`${SRC}/more.json`) ? JSON.parse(fs.readFileSync(`${SRC}/more.json`, "utf8")) : { items: [], companies: [] };
const items = [...(JSON.parse(fs.readFileSync(`${SRC}/items.json`, "utf8")) as Row[]).filter((r) => r.publish_status === "Ready"), ...more.items];
const companies = [...(JSON.parse(fs.readFileSync(`${SRC}/companies.json`, "utf8")) as Row[]), ...more.companies];

const plain = (s: string) => ` ${s.toLowerCase().replace(/&#x27;|&rsquo;|[\u2019']/g, "").replace(/&amp;/g, "and").replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim()} `;
/** Names made only of ordinary words ("Bounce House Rental") say nothing about who it is. */
const COMMON = new Set("the and of a in for to bounce bouncy house houses party parties rental rentals event events jump jumper jumpers slide slides fun inflatable inflatables carnival amusement amusements water game games".split(" "));
const names = companies.map((c) => plain((c.company ?? "").split(" | ")[0]).replace(/ (inc|llc|co|ltd|corp) /g, " ").trim()).filter((n) => n && n.split(" ").some((w) => !COMMON.has(w)) && (n.includes(" ") || n.length > 7));
const hosts = [...new Set([...companies.map((c) => c.website), ...items.flatMap((i) => [i.company_website, i.source_domain])].map((u) => (u ?? "").toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, "").split("/")[0]).filter((h) => h.includes(".")))];
const phones = [...new Set([...companies.map((c) => c.phone), ...items.map((i) => i.business_phone)].map((p) => (p ?? "").replace(/\D/g, "").slice(-10)).filter((p) => p.length === 10))];
const addresses = [...new Set(items.map((i) => plain(i.business_address ?? "").trim()).filter((a) => /\d/.test(a) && a.length > 12))];
const keys = (JSON.parse(fs.readFileSync("src/lib/party/operators.json", "utf8")) as { key: string }[]).map((o) => o.key);
/**
 * Every piece of text of a page on its own: what is between two tags (React's comments and plain emphasis don't
 * separate), every attribute that carries words, and every string of the data in script tags. Joined together, two
 * links side by side ("... in Utah", "Inflatables") would read like a company that isn't there.
 */
function pieces(html: string): string[] {
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => m[1].split(/\\*"/));
  const attributes = [...html.matchAll(/\s(?:content|alt|title|aria-label|href|src|value|placeholder)="([^"]*)"/g)].map((m) => m[1]);
  const body = html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, "<br>").replace(/<!--[\s\S]*?-->/g, "").replace(/<\/?(?:strong|em|b|i|span)(?:\s[^>]*)?>/g, " ");
  return [...body.split(/<[^>]+>/), ...attributes, ...scripts].map(plain).filter((t) => t.length > 6);
}
/** Is any of these phrases in one of the texts? Looked up word group by word group: 10,000 pages take minutes, not hours. */
function phraseFinder(phrases: string[]) {
  const set = new Set(phrases);
  const lengths = [...new Set(phrases.map((p) => p.split(" ").length))];
  return (texts: Iterable<string>) => {
    for (const t of texts) {
      const w = t.trim().split(" ");
      for (let i = 0; i < w.length; i++) for (const n of lengths) if (i + n <= w.length && set.has(w.slice(i, i + n).join(" "))) return true;
    }
    return false;
  };
}
/** The same for values without spaces: every stretch of that length inside a longer run of the same characters. */
const windowFinder = (values: string[], size: number, run: RegExp) => {
  const set = new Set(values);
  return (text: string) => [...text.matchAll(run)].some(([m]) => { for (let i = 0; i + size <= m.length; i++) if (set.has(m.slice(i, i + size))) return true; return false; });
};
const hasName = phraseFinder(names);
const hasAddress = phraseFinder(addresses);
const hasPhone = windowFinder(phones, 10, /\d{10,}/g);
const hasKey = windowFinder(keys, 12, /[0-9a-f]{12,}/g);
const hostSet = new Set(hosts);
const hasHost = (html: string) => (html.toLowerCase().match(/[a-z0-9-]+(?:\.[a-z0-9-]+)+/g) ?? []).some((h) => { for (let x = h; x.includes("."); x = x.slice(x.indexOf(".") + 1)) if (hostSet.has(x)) return true; return false; });
/** Photos from our own library (src/lib/photos) are free to use and show nobody's business; any other picture is a finding. */
const ownPhotos = new Set(Object.values(library).flat().map((p) => p.src));
/** The credit under a photo links to that photo's own page, whose address can end in .jpg. Only the pages the library names. */
const creditLinks = new Set(Object.values(library).flat().map((p) => p.page.replace(/&/g, "&amp;").replace(/'/g, "&#x27;")));
const photos = /primary_image|cdn\.|\.(?:jpe?g|png|webp)(?=[?"'])/i;

(async () => {
  const pages = [...partyRoutes().map((r) => r.path), ...items.filter((_, i) => i % Number(nth) === 0).map((i) => i.page_url!), paths.connect({ item: items[0].page_url!.slice("/rentals/".length) })];
  const found: string[] = [];
  const bad: string[] = [];
  let done = 0;
  const check = async (path: string) => {
    const r = await fetch(base + path);
    const html = await r.text();
    if (r.status !== 200) return void bad.push(`${r.status} ${path}`);
    const texts = new Set(pieces(html));
    const digits = html.replace(/[().\s-]/g, "");
    const own = (kind: string) => found.push(`${kind} on ${path}`);
    if (hasName(texts)) own("company name");
    if (hasHost(html)) own("website");
    if (hasPhone(digits)) own("phone");
    if (hasAddress(texts)) own("address");
    if (hasKey(html)) own("operator key");
    if (photos.test((/<main[\s\S]*<\/main>/.exec(html)?.[0] ?? "").replace(/\/(?:illustrations|brand|_next)\/[^"']*/g, "").replace(/href="([^"]*)"/g, (m, u) => (creditLinks.has(u) ? "" : m)).replace(/\/photos\/[a-z0-9.-]+/g, (m) => (ownPhotos.has(m) ? "" : m)))) own("photo");
    done++;
  };
  const queue = [...new Set(pages)];
  await Promise.all(Array.from({ length: 12 }, async () => { for (let p = queue.pop(); p; p = queue.pop()) await check(p); }));
  console.log(JSON.stringify({ pages: done, looked_for: { names: names.length, websites: hosts.length, phones: phones.length, addresses: addresses.length, keys: keys.length }, found: found.length, notOk: bad.length }));
  for (const f of [...found, ...bad].slice(0, 40)) console.log(f);
  process.exit(found.length || bad.length ? 1 : 0);
})();
