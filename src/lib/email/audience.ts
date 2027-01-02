/**
 * Everyone who fills in one of our forms becomes a contact in the founder's Emailit dashboard (founder decision
 * 2026-12-31), on the list for what they came for (founder, 2027-01-02: "make sure we know which ones are which").
 *
 * The Emailit account is shared with another business. So this only ever touches the lists named below and the one
 * person who just wrote to us: it adds our tags and our own `crr_` fields and never changes anything else a contact
 * already has, never signs somebody up again who unsubscribed, and never lists or reads other contacts.
 *
 * Contacts need an API key with full access; the sending key alone is refused (401/403), which `EmailitRefused` reports.
 */
export type ListId = "rent" | "equipment" | "work" | "info";
/** One audience per reason to be here; the public name is what a person sees on Emailit's "manage subscriptions" page. */
export const LISTS: Record<ListId, { name: string; public_name: string }> = {
  rent: { name: "Carnival: wants to rent rides", public_name: "Carnival rides you can rent" },
  equipment: { name: "Carnival: buying or selling equipment", public_name: "Carnival equipment for sale" },
  work: { name: "Carnival: wants to work at a carnival", public_name: "Carnival jobs" },
  info: { name: "Carnival: just looking", public_name: "Carnival Ride Rental news" },
};
const API = "https://api.emailit.com/v2";

export interface AudienceContact {
  email: string;
  name: string | null;
  /** Lowercase, at most 64 characters each. */
  tags: string[];
  removeTags?: string[];
  /** Keys without the `crr_` prefix; empty values are left out. */
  fields: Record<string, string | null | undefined>;
}

/** Nothing can be added until a person changes something in Emailit (the key's access, or the plan's limit). */
export class EmailitRefused extends Error {}

type Json = Record<string, unknown>;
type Fetch = typeof fetch;

/** "Ada Mary Lovelace" → first "Ada", last "Mary Lovelace". */
const names = (name: string | null) => {
  const [first, ...rest] = (name ?? "").trim().split(/\s+/);
  return { ...(first ? { first_name: first } : {}), ...(rest.length ? { last_name: rest.join(" ") } : {}) };
};

async function call(key: string, method: string, path: string, body: Json | null, f: Fetch): Promise<{ status: number; json: Json }> {
  const res = await f(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(15000),
  });
  const json = ((await res.json().catch(() => null)) ?? {}) as Json;
  if (res.status === 401 || res.status === 403) throw new EmailitRefused(`the API key may not manage contacts (HTTP ${res.status})`);
  if (res.status === 429 || res.status >= 500) throw new Error(`Emailit HTTP ${res.status}`);
  return { status: res.status, json };
}

const reason = (r: { status: number; json: Json }) => `HTTP ${r.status}${typeof r.json.error === "string" ? ` (${r.json.error.slice(0, 80)})` : ""}`;

/** The list's id; created the first time. */
export async function ourList(key: string, list: ListId, f: Fetch = fetch): Promise<string> {
  const found = await call(key, "GET", `/audiences/${encodeURIComponent(LISTS[list].name)}`, null, f);
  if (found.status === 200 && typeof found.json.id === "string") return found.json.id;
  const made = await call(key, "POST", "/audiences", { ...LISTS[list], visibility: "private" }, f);
  if (typeof made.json.id === "string") return made.json.id;
  throw new EmailitRefused(`the audience couldn't be created: ${reason(made)}`);
}

/** Adds one person, or adds our tags and fields to the contact they already are. */
export async function addToAudience(key: string, audienceId: string, c: AudienceContact, f: Fetch = fetch): Promise<void> {
  const fields = Object.fromEntries(Object.entries(c.fields).filter(([, v]) => v).map(([k, v]) => [`crr_${k}`, String(v).slice(0, 500)]));
  const made = await call(key, "POST", "/contacts", { email: c.email, ...names(c.name), custom_fields: fields, tags: c.tags, audiences: [audienceId] }, f);
  if (made.status === 200 || made.status === 201) return;
  if (made.status === 422) throw new EmailitRefused(`the audience is full: ${reason(made)}`);
  if (made.status !== 409) throw new Error(`contact not added: ${reason(made)}`);

  // Already a contact. Sending custom_fields replaces all of them, so what is there goes back in with ours.
  let existing = (made.json.existing ?? {}) as Json;
  const id = encodeURIComponent(typeof existing.id === "string" ? existing.id : c.email);
  if (!("custom_fields" in existing)) existing = (await call(key, "GET", `/contacts/${id}`, null, f)).json;
  const had = existing.custom_fields && typeof existing.custom_fields === "object" && !Array.isArray(existing.custom_fields) ? (existing.custom_fields as Json) : null;
  const changed = await call(key, "POST", `/contacts/${id}`, {
    ...(existing.first_name || existing.last_name ? {} : names(c.name)),
    ...(had ? { custom_fields: { ...had, ...fields } } : {}),
    add_tags: c.tags,
    ...(c.removeTags?.length ? { remove_tags: c.removeTags } : {}),
  }, f);
  if (changed.status >= 400) throw new Error(`contact not updated: ${reason(changed)}`);
  // Only someone who never was in our audience joins it: an unsubscribe there stands.
  const member = await call(key, "GET", `/audiences/${audienceId}/subscribers/${encodeURIComponent(c.email)}`, null, f);
  if (member.status !== 404) return;
  const joined = await call(key, "POST", `/audiences/${audienceId}/subscribers`, { email: c.email }, f);
  if (joined.status === 422) throw new EmailitRefused(`the audience is full: ${reason(joined)}`);
  if (joined.status >= 400 && joined.status !== 409) throw new Error(`contact not in the audience: ${reason(joined)}`);
}
