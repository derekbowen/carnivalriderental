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

const cardOf = ({ id, name, state, line }: PartyCard): PartyCard => ({ id, name, state, line });

/** Rows of the sheet as items, in a steady order. `opOf` gives the opaque key for the sheet's company id. */
export function readRows(rows: SheetRow[], opOf: (companyId: string) => string): StoredItem[] {
  const items = rows.map((r): StoredItem => {
    const m = PATH.exec(text(r.page_url));
    const state = text(r.state).toLowerCase();
    if (!m || !/^[a-z]{2}$/.test(state) || !text(r.product_name) || !text(r.directory_description)) throw new Error(`unusable row: ${text(r.page_url)}`);
    const facts = FACTS.map(([c, label]): [string, string] => [label, text(r[c])]).filter(([, v]) => v);
    const short = facts.filter(([l]) => l === "Size" || l === "Ages" || l === "Power");
    return {
      id: `${m[1]}/${m[2]}`,
      type: m[1],
      name: text(r.product_name),
      state,
      line: short.map(([l, v]) => (l === "Ages" ? v : `${l}: ${v}`)).slice(0, 2).join(" · "),
      title: text(r.seo_title),
      description: text(r.meta_description),
      h1: text(r.h1_heading),
      text: text(r.directory_description),
      goodFor: text(r.party_rental_use_cases) || null,
      facts,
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
  const put = (key: string, value: unknown) => out.push({ key: `v1/${key}`, value: JSON.stringify(value) });
  for (const i of items) put(`item/${i.id}`, i);
  for (const type of new Set(items.map((i) => i.type))) {
    const of = items.filter((i) => i.type === type);
    put(`type/${type}`, mixed(of, 24));
    for (const s of new Set(of.map((i) => i.state))) put(`list/${type}/${s}`, of.filter((i) => i.state === s).map(cardOf));
  }
  put("ids", items.map((i) => i.id));
  return out;
}
