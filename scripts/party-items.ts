/**
 * Party rental items from the founder's sheet (handoff of 2026-12-31). docs/PARTY_RENTALS.md
 *
 *   python3 -I scripts/party-items-extract.py <workbook.xlsx>   # the sheet as JSON, private and gitignored
 *   npm run party:items                                         # check it and write the files below
 *
 * Writes, for the site (committed, no company in them):
 *   src/lib/party/types.json       the kinds: their page wording and how many items each state has
 *   src/lib/party/operators.json   which opaque operator key lists which kinds, and roughly where (a tenth of a degree)
 * and, private (gitignored, imports/party-rentals/out/):
 *   store.json       every page's data, for the Cloudflare KV store PARTY_ITEMS (npx wrangler kv bulk put)
 *   directory.json   the companies' contacts, for the private operator_directory table (console page /internal/contacts)
 *
 * Prints counts only, never a name or a contact. Uses the sheet's rows marked Ready and, when it is there, more.json
 * (scripts/party-more.py): more Ready rows, and "Short" ones, which get a page that stays out of search engines.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import { CITIES, operatorKeyFor, RIDES } from "../src/lib/inventory";
import { normalizePhone, normalizeWebsite } from "../src/lib/access/contacts";
import { PARTY_NAMES } from "../src/lib/party/names";
import { packItems, readRows, type SheetRow } from "../src/lib/party/pack";

const SRC = "imports/party-rentals/source";
const OUT = "imports/party-rentals/out";
const read = <T>(f: string): T => JSON.parse(fs.readFileSync(f, "utf8")) as T;
const digits = (p: string | null) => (p ?? "").replace(/\D/g, "").slice(-10);
const host = (u: string | null) => (u ?? "").toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, "").split("/")[0].trim();

const more = fs.existsSync(`${SRC}/more.json`) ? read<{ items: SheetRow[]; companies: SheetRow[] }>(`${SRC}/more.json`) : { items: [], companies: [] };
/** Companies added one at a time since (added.json, same columns as more.json): read from their own website on the founder's word. */
const added = fs.existsSync(`${SRC}/added.json`) ? read<{ items: SheetRow[]; companies: SheetRow[] }>(`${SRC}/added.json`) : { items: [], companies: [] };
const companies = new Map([...read<SheetRow[]>(`${SRC}/companies.json`), ...more.companies, ...added.companies].map((c) => [c.company_id!, c]));
const rows = [...read<SheetRow[]>(`${SRC}/items.json`).filter((r) => r.publish_status === "Ready"), ...more.items, ...added.items];
const sheetTypes = read<SheetRow[]>(`${SRC}/types.json`);
/** Companies we already have, from the private table: { key: [phone digits, website host] }. */
const existing = Object.entries(read<Record<string, [string, string]>>(`${SRC}/existing.json`));

// ---- companies: the same one twice is recognised by phone first, then by website
const keyOf = new Map<string, string>();
let known = 0;
for (const id of new Set(rows.map((r) => r.company_id!))) {
  const c = companies.get(id);
  if (!c) throw new Error(`company ${id} is not in the Companies tab`);
  const sites = [host(c.website), ...(c.other_sites_same_company ?? "").split("|").map((s) => host(s.trim()))].filter(Boolean);
  const same = existing.find(([, [p]]) => p && p === digits(c.phone)) ?? existing.find(([, [, s]]) => s && sites.includes(s));
  if (same) known++;
  keyOf.set(id, same?.[0] ?? crypto.createHash("sha256").update(`operator:party:${id}:${host(c.website)}`).digest("hex").slice(0, 12));
}
if (new Set(keyOf.values()).size !== keyOf.size) throw new Error("two companies share an operator key");

const items = readRows(rows, (id) => keyOf.get(id)!);

// ---- the kinds
const types = [...new Set(items.map((i) => i.type))].map((id) => {
  const of = items.filter((i) => i.type === id);
  const t = sheetTypes.find((x) => x.page_url === `/rentals/${id}`);
  const row = rows.find((r) => r.type_page_url === `/rentals/${id}`)!;
  if (!PARTY_NAMES[id]) throw new Error(`no name for ${id} in names.ts`);
  const states: Record<string, number> = {};
  const short: Record<string, number> = {};
  for (const i of of) {
    states[i.state] = (states[i.state] ?? 0) + 1;
    if (i.short) short[i.state] = (short[i.state] ?? 0) + 1;
  }
  return {
    id,
    category: row.category_page_url!.split("/").pop()!,
    title: t?.seo_title ?? null,
    description: t?.meta_description ?? null,
    h1: t?.h1_heading ?? null,
    intro: t?.intro_text ?? null,
    faqs: t ? [1, 2, 3, 4].map((n) => ({ q: t[`faq_${n}_question`], a: t[`faq_${n}_answer`] })).filter((f) => f.q && f.a) : [],
    operators: new Set(of.map((i) => i.op)).size,
    items: of.length,
    states,
    short,
  };
}).sort((a, b) => b.items - a.items || a.id.localeCompare(b.id));

// ---- who lists what, and roughly where
const place = (id: string): { lat: number; lng: number } | null => {
  const r = rows.find((x) => x.company_id === id && x.latitude && x.longitude);
  if (r) return { lat: Number(r.latitude), lng: Number(r.longitude) };
  const ride = RIDES.find((x) => operatorKeyFor(x.id) === keyOf.get(id));
  if (ride) return { lat: ride.lat, lng: ride.lng };
  const c = companies.get(id)!;
  const city = CITIES.find((x) => x.state === (c.state ?? "").toLowerCase() && x.name.toLowerCase() === (c.city ?? "").toLowerCase());
  return city ? { lat: city.lat, lng: city.lng } : null;
};
const round = (n: number) => Math.round(n * 10) / 10;
const operators = [...keyOf].map(([id, key]) => {
  const at = place(id);
  const of = items.filter((i) => i.op === key);
  const counts: Record<string, number> = {};
  for (const i of of) counts[i.type] = (counts[i.type] ?? 0) + 1;
  // Null: the company names its state and nothing closer.
  return { key, state: of[0].state, lat: at ? round(at.lat) : null, lng: at ? round(at.lng) : null, types: counts };
}).sort((a, b) => a.key.localeCompare(b.key));

// ---- private: contacts of the companies we didn't have yet
const directory = [...keyOf].filter(([, key]) => !existing.some(([k]) => k === key)).map(([id, operatorKey]) => {
  const c = companies.get(id)!;
  return { operatorKey, companyId: `party-${id}`, contact: { companyName: c.company, contactName: null, phone: normalizePhone(c.phone), email: c.email ?? null, website: normalizeWebsite(c.website), hqCity: c.city, hqState: c.state, claimed: false } };
});

fs.mkdirSync(OUT, { recursive: true });
const secret = { mode: 0o600 };
const store = packItems(items);
fs.writeFileSync("src/lib/party/types.json", `${JSON.stringify(types, null, 1)}\n`);
fs.writeFileSync("src/lib/party/operators.json", `[\n${operators.map((o) => JSON.stringify(o)).join(",\n")}\n]\n`);
fs.writeFileSync(`${OUT}/store.json`, JSON.stringify(store), secret);
fs.writeFileSync(`${OUT}/directory.json`, `${JSON.stringify(directory, null, 1)}\n`, secret);
console.log(JSON.stringify({ items: items.length, short: items.filter((i) => i.short).length, types: types.length, states: new Set(items.map((i) => i.state)).size, companies: keyOf.size, alreadyKnown: known, newContacts: directory.length, withoutAnyContact: directory.filter((d) => !d.contact.phone && !d.contact.website).length, stateOnly: operators.filter((o) => o.lat === null).length, storeKeys: store.length, storeMB: Number((store.reduce((n, s) => n + s.value.length, 0) / 1e6).toFixed(1)), largestValueKB: Math.round(store.reduce((n, s) => Math.max(n, s.value.length), 0) / 1000) }));
