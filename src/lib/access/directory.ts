/**
 * The operator directory: company, contact person, phone, email and website per operator, in our own
 * ledger database (founder decision 2026-12-26, replacing Sharetribe). This is the locked data that
 * Event Access sells: read server-side only, through contacts.ts, inside an entitlement check.
 *
 * Keyed by the opaque operator key the public snapshot already uses (src/lib/inventory/operators.json,
 * holds.ts). On Postgres the table has row-level security with no policies and no anon grants.
 * Built by `npm run operators:directory` and loaded there or on the console's Operator contacts page.
 */
import { z } from "zod";
import { operatorKeyFor, RIDES } from "../inventory";
import { isPartyOperator } from "../party";
import { EMAIL_RE, normalizePhone, normalizeWebsite, type OperatorContact } from "./contacts";
import { nowIso, type AccessDb, type Row, type Sql } from "./db";

export const OPERATOR_KEY_RE = /^[0-9a-f]{12}$/;

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export const rowToContact = (r: Row): OperatorContact => ({
  companyName: str(r.company_name),
  contactName: str(r.contact_name),
  phone: str(r.phone),
  email: str(r.email),
  website: str(r.website),
  hqCity: str(r.hq_city),
  hqState: str(r.hq_state)?.toUpperCase() ?? null,
  claimed: !!Number(r.claimed),
});

export async function readOperator(db: Sql, operatorKey: string): Promise<OperatorContact | null> {
  if (!OPERATOR_KEY_RE.test(operatorKey)) return null;
  const [row] = await db.query("SELECT company_name, contact_name, phone, email, website, hq_city, hq_state, claimed FROM operator_directory WHERE operator_key = ?", [operatorKey]);
  return row ? rowToContact(row) : null;
}

/** Several contacts in one read, by operator key; unknown keys are left out. */
export async function readOperators(db: Sql, operatorKeys: string[]): Promise<Map<string, OperatorContact>> {
  const keys = operatorKeys.filter((k) => OPERATOR_KEY_RE.test(k));
  if (!keys.length) return new Map();
  const rows = await db.query(`SELECT operator_key, company_name, contact_name, phone, email, website, hq_city, hq_state, claimed FROM operator_directory WHERE operator_key IN (${keys.map(() => "?").join(",")})`, keys);
  return new Map(rows.map((r) => [String(r.operator_key), rowToContact(r)]));
}

export async function upsertOperator(db: Sql, operatorKey: string, companyId: string, c: OperatorContact, source: string): Promise<void> {
  if (!OPERATOR_KEY_RE.test(operatorKey)) throw new Error("invalid operator key");
  await db.query(
    `INSERT INTO operator_directory (operator_key, company_id, company_name, contact_name, phone, email, website, hq_city, hq_state, claimed, source, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (operator_key) DO UPDATE SET company_id = excluded.company_id, company_name = excluded.company_name, contact_name = excluded.contact_name, phone = excluded.phone,
       email = excluded.email, website = excluded.website, hq_city = excluded.hq_city, hq_state = excluded.hq_state, claimed = excluded.claimed, source = excluded.source, updated_at = excluded.updated_at`,
    [operatorKey, companyId, c.companyName, c.contactName, c.phone, c.email, c.website, c.hqCity, c.hqState, c.claimed ? 1 : 0, source, nowIso()],
  );
  // The cached contact flags may describe the previous contact.
  await db.query("DELETE FROM operator_contact_status WHERE sharetribe_operator_id = ?", [operatorKey]);
}

const text = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || null);
/** The file `npm run operators:directory` writes; also the shape for adding or correcting a few operators by hand. */
export const directoryFileSchema = z
  .array(
    z.object({
      operatorKey: z.string().regex(OPERATOR_KEY_RE),
      companyId: z.string().trim().min(1).max(120),
      contact: z.object({ companyName: text(200), contactName: text(200), phone: text(60), email: text(200), website: text(300), hqCity: text(100), hqState: text(2), claimed: z.boolean().default(false) }),
    }),
  )
  .min(1)
  .max(1000);

/** Add or replace the operators in a directory file; operators it doesn't name are left alone. */
export async function loadDirectory(db: AccessDb, input: unknown, source: string): Promise<{ saved: number }> {
  const rows = directoryFileSchema.parse(input);
  await db.transaction(async (tx) => {
    for (const r of rows) {
      // Same checks as everywhere else: an unusable phone, email or website is no contact channel.
      const { phone, email, website } = r.contact;
      await upsertOperator(tx, r.operatorKey, r.companyId, { ...r.contact, phone: normalizePhone(phone), email: email && EMAIL_RE.test(email) ? email : null, website: normalizeWebsite(website) }, source);
    }
  });
  return { saved: rows.length };
}

/** A contact the console can't save, with a message for the person typing it. */
export class ContactInputError extends Error {}

const byHandSchema = z.object({ operatorKey: z.string().regex(OPERATOR_KEY_RE), companyName: text(200), contactName: text(200), phone: text(60), email: text(200), website: text(300) });

/**
 * One operator typed in on the console. Blank fields keep what is stored, so a phone number can be
 * added without retyping the rest; a field that is filled in but unusable is refused, not dropped.
 */
export async function saveContactByHand(db: AccessDb, input: unknown): Promise<void> {
  const parsed = byHandSchema.safeParse(input);
  if (!parsed.success) throw new ContactInputError("Check the form: a field is missing or too long.");
  const { operatorKey, ...typed } = parsed.data;
  if (!isPartyOperator(operatorKey) && !RIDES.some((r) => operatorKeyFor(r.id) === operatorKey)) throw new ContactInputError("No ride on the site belongs to that operator.");
  const phone = normalizePhone(typed.phone);
  const website = normalizeWebsite(typed.website);
  if (typed.phone && !phone) throw new ContactInputError("That phone number is too short. Include the area code.");
  if (typed.email && !EMAIL_RE.test(typed.email)) throw new ContactInputError("That email address doesn't look right.");
  if (typed.website && !website) throw new ContactInputError("That website address doesn't look right.");
  if (!phone && !typed.email && !website) throw new ContactInputError("Add a phone number, an email or a website.");
  const [row] = await db.query("SELECT * FROM operator_directory WHERE operator_key = ?", [operatorKey]);
  const old = row ? rowToContact(row) : null;
  const companyName = typed.companyName ?? old?.companyName ?? null;
  if (!companyName) throw new ContactInputError("Add the company name. Customers see it when they unlock this operator.");
  const contact: OperatorContact = {
    companyName,
    contactName: typed.contactName ?? old?.contactName ?? null,
    phone: phone ?? old?.phone ?? null,
    email: typed.email ?? old?.email ?? null,
    website: website ?? old?.website ?? null,
    hqCity: old?.hqCity ?? null,
    hqState: old?.hqState ?? null,
    claimed: old?.claimed ?? false,
  };
  const companyId = row ? String(row.company_id) : companyName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120) || operatorKey;
  await upsertOperator(db, operatorKey, companyId, contact, "typed in the console");
}

export interface DirectoryReport {
  operators: number;
  reachable: number;
  ridesCovered: number;
  ridesTotal: number;
  /** Operators with rides on the site that can't be sold yet, most rides first. */
  missing: MissingOperator[];
}

export interface MissingOperator {
  operatorKey: string;
  companyId: string | null;
  homeState: string | null;
  rides: number;
  /** One of their rides on the site, to recognise the operator by. */
  example: { id: string; title: string };
}

/** Which operators on the site can be sold. For the password-protected console only. */
export async function directoryReport(db: Sql): Promise<DirectoryReport> {
  const rows = await db.query("SELECT operator_key, company_id, phone, email, website FROM operator_directory");
  const known = new Map(rows.map((r) => [String(r.operator_key), { companyId: String(r.company_id), ok: !!(str(r.phone) || str(r.email) || str(r.website)) }]));
  const byOperator = new Map<string, { rides: number; homeState: string | null; example: { id: string; title: string } }>();
  for (const r of RIDES) {
    const key = operatorKeyFor(r.id);
    if (!key) continue;
    const o = byOperator.get(key) ?? { rides: 0, homeState: r.homeState?.toUpperCase() ?? null, example: { id: r.id, title: r.title } };
    byOperator.set(key, { ...o, rides: o.rides + 1 });
  }
  const all = [...byOperator].map(([operatorKey, o]) => ({ operatorKey, companyId: known.get(operatorKey)?.companyId ?? null, ...o, ok: !!known.get(operatorKey)?.ok }));
  const missing = all.filter((o) => !o.ok).map(({ operatorKey, companyId, homeState, rides, example }) => ({ operatorKey, companyId, homeState, rides, example })).sort((a, b) => b.rides - a.rides || a.operatorKey.localeCompare(b.operatorKey));
  const covered = all.filter((o) => o.ok);
  return { operators: all.length, reachable: covered.length, ridesCovered: covered.reduce((n, o) => n + o.rides, 0), ridesTotal: RIDES.length, missing };
}
