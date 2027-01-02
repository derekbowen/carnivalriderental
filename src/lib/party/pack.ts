/**
 * Party rental items: from the founder's sheet to what the site stores (scripts/party-items.ts). The sheet mixes public
 * wording with private columns, so this copies a short list of public columns by name and nothing else. The one private
 * value a stored item carries is the opaque operator key, which store.ts never hands to a page.
 */
export interface PartyCard {
  /** /rentals/{type}/{slug}, without the /rentals/. */
  id: string;
  name: string;
  /** Two-letter code, lower case: where the operator is based. */
  state: string;
  /** One line of facts for lists; empty when the operator gives none. */
  line: string;
}
export interface PartyItem extends PartyCard {
  type: string;
  title: string;
  description: string;
  h1: string;
  text: string;
  goodFor: string | null;
  /** Only what the operator publishes. */
  facts: [label: string, value: string][];
  /** Fewer than two facts: the page is there for visitors and stays out of search engines. */
  short: boolean;
  similar: PartyCard[];
}
export interface StoredItem extends PartyItem {
  op: string;
}

/** Sheet columns that may be read here. Everything else in the sheet is private or for planning. */
const FACTS: [column: string, label: string][] = [
  ["dimensions", "Size"],
  ["space_requirements", "Space to set it up"],
  ["power_requirements", "Power"],
  ["operator_requirements", "Staff"],
  ["age_requirements", "Ages"],
  ["maximum_capacity", "How many at once"],
  ["height_requirements", "Rider height"],
  ["indoor_outdoor", "Where"],
];
export type SheetRow = Record<string, string | null>;

const PATH = /^\/rentals\/([a-z0-9]+(?:-[a-z0-9]+)*)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const text = (v: string | null | undefined) => (v ?? "").replace(/\s+/g, " ").trim();

/**
 * The most a thing can measure in feet: [longest side, height]. Some operators type inches as feet ("Folding chair, 18 ft
 * x 17 ft x 31 ft"); such a figure is left out, not corrected. The first line whose words are in the name counts.
 */
const LARGEST: [RegExp, side: number, tall: number][] = [
  [/inflatable|slide|bounce|combo|castle|in-1|trailer|truck|human|mega|dome|swing|tent|stand\b|sleigh/i, 400, 60],
  [/popcorn|pop corn|cotton candy|sno-? ?cone|snow ?cone|slush|pretzel|warmer|fryer/i, 12, 9],
  [/movie|screen/i, 400, 60],
  [/linen|tablecloth|table cover|banner|drape/i, 60, 25],
  [/chairs?\b|throne|stool|sofa|ottoman|(banquet|picnic|cocktail|folding|kids|buffet|end|coffee) tables?\b|^table\b(?!.*(pong|tennis))|toilet|porta.?pott|heater|(drum|misting) fan|ladder ball/i, 13, 12],
  [/\bpong\b|foosball|pool table|pinball|pac.?man|photo booth/i, 55, 16],
  [/dunk tank/i, 45, 16],
  [/can smash|ball toss|tic.?tac|plinko|ring toss|bean bag|connect (four|4)/i, 75, 20],
  [/soccer|football|basketball/i, 160, 45],
];
export function tooBig(name: string, type: string, value: string): boolean {
  const parts = value.split(" x ").map((p) => ({ n: Number(/(\d+(?:\.\d+)?) ft/.exec(p)?.[1] ?? 0), tall: p.includes("tall") }));
  if (parts.length === 3 && !parts.some((p) => p.tall)) parts[2].tall = true;
  const [, side, tall] = LARGEST.find(([re]) => re.test(name)) ?? [null, 400, type === "ferris-wheel" ? 130 : 60];
  return parts.some((p) => p.n > (p.tall ? tall : side));
}

const cardOf = ({ id, name, state, line }: PartyCard): PartyCard => ({ id, name, state, line });

/** Rows of the sheet as items, in a steady order. `opOf` gives the opaque key for the sheet's company id. */
export function readRows(rows: SheetRow[], opOf: (companyId: string) => string): StoredItem[] {
  const items = rows.map((r): StoredItem => {
    const m = PATH.exec(text(r.page_url));
    const state = text(r.state).toLowerCase();
    if (!m || !/^[a-z]{2}$/.test(state) || !text(r.product_name) || !text(r.directory_description)) throw new Error(`unusable row: ${text(r.page_url)}`);
    const all = FACTS.map(([c, label]): [string, string] => [label, text(r[c])]).filter(([, v]) => v);
    const wrong = all.filter(([l, v]) => (l === "Size" || l === "Setup space") && tooBig(text(r.product_name), m[1], v)).map(([, v]) => v);
    const facts = all.filter(([, v]) => !wrong.includes(v));
    const without = (t: string) => (wrong.length ? t.split(/(?<=[.!?]) (?=[A-Z])/).filter((x) => !wrong.some((v) => x.includes(v))).join(" ") : t);
    const short = facts.filter(([l]) => l === "Size" || l === "Ages" || l === "Power");
    return {
      id: `${m[1]}/${m[2]}`,
      type: m[1],
      name: text(r.product_name),
      state,
      line: short.map(([l, v]) => (l === "Ages" ? v : `${l}: ${v}`)).slice(0, 2).join(" · "),
      title: text(r.seo_title),
      description: without(text(r.meta_description)),
      h1: text(r.h1_heading),
      text: without(text(r.directory_description)),
      goodFor: text(r.party_rental_use_cases) || null,
      facts,
      short: facts.length < 2,
      similar: [],
      op: opOf(text(r.company_id)),
    };
  });
  items.sort((a, b) => a.type.localeCompare(b.type) || a.state.localeCompare(b.state) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  if (new Set(items.map((i) => i.id)).size !== items.length) throw new Error("two items share a page address");
  return withSimilar(items);
}

/** The next six of the same kind, same state first: each item is linked from others, so none is a dead end. */
function withSimilar(items: StoredItem[]): StoredItem[] {
  const groups = new Map<string, StoredItem[]>();
  for (const i of items) for (const k of [i.type, `${i.type}/${i.state}`]) groups.set(k, [...(groups.get(k) ?? []), i]);
  const after = (list: StoredItem[], i: StoredItem) => {
    const at = list.indexOf(i);
    return [...list.slice(at + 1), ...list.slice(0, at)];
  };
  return items.map((i) => {
    const here = after(groups.get(`${i.type}/${i.state}`)!, i).slice(0, 6);
    const more = here.length < 6 ? after(groups.get(i.type)!, i).filter((x) => !here.includes(x)).slice(0, 6 - here.length) : [];
    return { ...i, similar: [...here, ...more].map(cardOf) };
  });
}

/** Up to `max` cards that show the range: one per state in turn. */
function mixed(items: StoredItem[], max: number): PartyCard[] {
  const byState = [...new Set(items.map((i) => i.state))].map((s) => items.filter((i) => i.state === s));
  const out: PartyCard[] = [];
  for (let n = 0; out.length < max && byState.some((l) => l.length > n); n++) for (const l of byState) if (l[n] && out.length < max) out.push(cardOf(l[n]));
  return out;
}

/** Everything the pages read, as key and value (Cloudflare KV, store.ts). */
export function packItems(items: StoredItem[]): { key: string; value: string }[] {
  const out: { key: string; value: string }[] = [];
  const put = (key: string, value: unknown) => out.push({ key: `v2/${key}`, value: JSON.stringify(value) });
  for (const i of items) put(`item/${i.id}`, i);
  for (const type of new Set(items.map((i) => i.type))) {
    const of = items.filter((i) => i.type === type);
    put(`type/${type}`, mixed([...of.filter((i) => !i.short), ...of.filter((i) => i.short)], 24));
    for (const s of new Set(of.map((i) => i.state))) put(`list/${type}/${s}`, of.filter((i) => i.state === s).sort((a, b) => Number(a.short) - Number(b.short)).map(cardOf));
  }
  // For the sitemap. Apart, so the short ones can be left out of it again (inventory/pilot.ts, TRIM_THIN_PAGES).
  put("ids", items.filter((i) => !i.short).map((i) => i.id));
  put("ids-short", items.filter((i) => i.short).map((i) => i.id));
  return out;
}
