/**
 * Form entries and sign-ups → the founder's Emailit lists (email/audience.ts), each on the list for what they want. Runs right after an entry is saved and again on
 * the ten-minute schedule, so an entry that couldn't be added (a refused key, an outage) is added as soon as it can be.
 * Only entries that saw the notice on the current forms; never our own test addresses.
 */
import { nowIso, type AccessDb, type Row } from "../access/db";
import { eventTypeNoun } from "../access/event-types";
import { requirementNoun } from "../access/fallback";
import { budgetLabel, CROWDS, type Answers } from "../access/qualify";
import { emailConfig, type EmailConfig } from "../email/config";
import { addToAudience, EmailitRefused, ourList, type AudienceContact, type ListId } from "../email/audience";
import { isTeamAddress } from "../lifecycle/leads";
import { BUY_BUDGETS, BUY_EXPERIENCE, BUY_PAYING, BUY_TIMINGS, labelOf } from "../sale/inquiry";
import { sectionById } from "../sale/sections";
import { SIGNUP_KINDS } from "./signup-kinds";

export const JOB = "emailit-contacts";
const MAX_AGE_DAYS = 90;

export interface SyncResult {
  added: number;
  failed: number;
  waiting: number;
  /** Why nothing can be added until someone changes it in Emailit; null when it works. */
  refused: string | null;
}

interface Entry {
  table: "access_event_requests" | "sale_inquiries" | "sale_own_ads" | "email_signups";
  list: ListId;
  id: string;
  email: string;
  contact: AudienceContact;
}

const str = (v: unknown) => (v === null || v === undefined || v === "" ? null : String(v));

function renter(r: Row): Entry {
  const a = r.answers_json ? (JSON.parse(String(r.answers_json)) as Answers) : null;
  const ready = Number(r.ready) === 1;
  const state = String(r.state);
  return {
    table: "access_event_requests", list: "rent", id: String(r.id), email: String(r.email),
    contact: {
      email: String(r.email), name: str(r.contact_name),
      tags: ["carnival-ride-rental", "wants-to-rent", ready ? "ready" : "not-ready", `state-${state.toLowerCase()}`, ...(r.ride_type ? [`ride-${String(r.ride_type)}`] : [])],
      removeTags: [ready ? "not-ready" : "ready", "just-looking"],
      fields: {
        wants: requirementNoun(str(r.ride_type), str(r.ride_class)), city: str(r.city), state, zip: str(r.zip), event_date: str(r.event_date), event_type: eventTypeNoun(str(r.event_type)),
        crowd: CROWDS.find((c) => c.id === a?.crowd)?.label, budget: budgetLabel(a?.budget), ready: ready ? "yes" : "no", phone: str(r.phone), organization: str(r.organization), details: a?.details, asked_on: String(r.created_at).slice(0, 10),
      },
    },
  };
}

function buyer(r: Row): Entry {
  const section = sectionById(str(r.section) ?? "");
  return {
    table: "sale_inquiries", list: "equipment", id: String(r.id), email: String(r.email),
    contact: {
      email: String(r.email), name: str(r.name),
      tags: ["carnival-ride-rental", "wants-to-buy", ...(r.paying === "finance" || r.paying === "part" ? ["needs-financing"] : []), ...(r.state ? [`state-${String(r.state).toLowerCase()}`] : []), ...(section ? [`buy-${section.id}`] : [])],
      fields: { buying: str(r.wants), buying_ad: str(r.listing_id), state: str(r.state), buying_budget: labelOf(BUY_BUDGETS, String(r.budget)), buying_when: labelOf(BUY_TIMINGS, String(r.timing)), paying: r.paying ? labelOf(BUY_PAYING, String(r.paying)) : null, experience: labelOf(BUY_EXPERIENCE, String(r.experience)), phone: str(r.phone), organization: str(r.organization), asked_on: String(r.created_at).slice(0, 10) },
    },
  };
}

function seller(r: Row): Entry {
  return {
    table: "sale_own_ads", list: "equipment", id: String(r.id), email: String(r.email),
    contact: {
      email: String(r.email), name: str(r.name),
      tags: ["carnival-ride-rental", "wants-to-sell", `state-${String(r.state).toLowerCase()}`, `sell-${String(r.section)}`],
      fields: { selling: str(r.title), selling_ad: String(r.id), city: str(r.city), state: str(r.state), phone: str(r.phone), organization: str(r.organization), asked_on: String(r.created_at).slice(0, 10) },
    },
  };
}

function signup(r: Row): Entry {
  const kind = SIGNUP_KINDS.find((k) => k.id === String(r.kind)) ?? SIGNUP_KINDS.find((k) => k.id === "info")!;
  return {
    table: "email_signups", list: kind.id, id: String(r.id), email: String(r.email),
    contact: {
      email: String(r.email), name: str(r.name),
      tags: ["carnival-ride-rental", r.phone ? "visitor-form" : "email-signup", kind.tag, ...(r.state ? [`state-${String(r.state).toLowerCase()}`] : [])],
      removeTags: kind.id === "info" ? [] : ["just-looking"],
      fields: { state: str(r.state), phone: str(r.phone), signed_up_on: str(r.source_path), asked_on: String(r.created_at).slice(0, 10) },
    },
  };
}

async function waiting(db: AccessDb, since: string, limit: number): Promise<Entry[]> {
  const [renters, buyers, sellers, signups] = await Promise.all([
    db.query(`SELECT * FROM access_event_requests WHERE ready IS NOT NULL AND crm_synced_at IS NULL AND created_at >= ? ORDER BY created_at LIMIT ?`, [since, limit]),
    db.query(`SELECT * FROM sale_inquiries WHERE crm_synced_at IS NULL AND created_at >= ? ORDER BY created_at LIMIT ?`, [since, limit]),
    db.query(`SELECT * FROM sale_own_ads WHERE crm_synced_at IS NULL AND status <> 'declined' AND created_at >= ? ORDER BY created_at LIMIT ?`, [since, limit]),
    db.query(`SELECT * FROM email_signups WHERE crm_synced_at IS NULL AND created_at >= ? ORDER BY created_at LIMIT ?`, [since, limit]),
  ]);
  return [...renters.map(renter), ...buyers.map(buyer), ...sellers.map(seller), ...signups.map(signup)];
}

const canSync = (cfg: EmailConfig) => cfg.mode === "live" && cfg.provider === "emailit" && !!cfg.apiKey;

export async function syncEntries(db: AccessDb, opts: { config?: EmailConfig; fetch?: typeof fetch; limit?: number; now?: Date } = {}): Promise<SyncResult> {
  const cfg = opts.config ?? emailConfig();
  const result: SyncResult = { added: 0, failed: 0, waiting: 0, refused: null };
  if (!canSync(cfg)) return result;
  const now = opts.now ?? new Date();
  const entries = await waiting(db, new Date(now.getTime() - MAX_AGE_DAYS * 864e5).toISOString(), opts.limit ?? 25);
  if (!entries.length) return result;
  const mark = (e: Entry, value: string) => db.query(`UPDATE ${e.table} SET crm_synced_at = ? WHERE id = ?`, [value, e.id]);
  const started = now.toISOString();
  const lists: Partial<Record<ListId, string>> = {};
  for (const e of entries) {
    if (isTeamAddress(e.email)) {
      await mark(e, "skipped");
      continue;
    }
    if (result.refused) {
      result.waiting++;
      continue;
    }
    try {
      const list = (lists[e.list] ??= await ourList(cfg.apiKey!, e.list, opts.fetch));
      await addToAudience(cfg.apiKey!, list, e.contact, opts.fetch);
      await mark(e, nowIso());
      result.added++;
    } catch (err) {
      const message = (err as Error).message;
      if (err instanceof EmailitRefused) {
        result.refused = message;
        result.waiting++;
      } else result.failed++;
      console.error("[emailit] entry not added to the audience:", message);
    }
  }
  await db.query(`INSERT INTO access_job_runs (name, started_at, finished_at, result) VALUES (?, ?, ?, ?) ON CONFLICT (name) DO UPDATE SET started_at = excluded.started_at, finished_at = excluded.finished_at, result = excluded.result`, [JOB, started, nowIso(), JSON.stringify(result)]);
  return result;
}

/** For the console: how the last run went, or null before the first. */
export async function lastSync(db: AccessDb): Promise<(SyncResult & { at: string }) | null> {
  const r = (await db.query(`SELECT finished_at, result FROM access_job_runs WHERE name = ?`, [JOB]))[0];
  return r?.result ? { ...(JSON.parse(String(r.result)) as SyncResult), at: String(r.finished_at) } : null;
}
