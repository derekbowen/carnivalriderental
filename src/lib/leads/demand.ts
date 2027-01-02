/**
 * What people are looking for and where: the reason the directory is free (founder decision 2026-12-31). Read by
 * /internal/demand and its downloads. Our own test entries are left out. Never operator data.
 */
import type { Row, Sql } from "../access/db";
import { requirementNoun } from "../access/fallback";
import type { Answers } from "../access/qualify";
import { answerRows } from "../access/qualify";
import { eventTypeNoun } from "../access/event-types";
import { isTeamAddress } from "../lifecycle/leads";
import { BUY_BUDGETS, BUY_EXPERIENCE, BUY_PAYING, BUY_TIMINGS, labelOf } from "../sale/inquiry";
import { sectionById } from "../sale/sections";
import { SIGNUP_KINDS } from "./signup-kinds";

const MAX_ROWS = 5000;
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const since = (days: number, now = new Date()) => new Date(now.getTime() - days * 864e5).toISOString();

const renters = async (db: Sql, days: number) =>
  (await db.query(
    `SELECT e.*, a.source AS a_source, a.campaign AS a_campaign, (SELECT COUNT(*) FROM access_passes p WHERE p.event_request_id = e.id) AS passes
     FROM access_event_requests e LEFT JOIN access_attribution a ON a.event_request_id = e.id WHERE e.created_at >= ? ORDER BY e.created_at DESC LIMIT ?`,
    [since(days), MAX_ROWS],
  )).filter((r) => !isTeamAddress(String(r.email)));
const buyers = async (db: Sql, days: number) => (await db.query(`SELECT * FROM sale_inquiries WHERE created_at >= ? ORDER BY created_at DESC LIMIT ?`, [since(days), MAX_ROWS])).filter((r) => !isTeamAddress(String(r.email)));

const sellers = async (db: Sql, days: number) => (await db.query(`SELECT * FROM sale_own_ads WHERE created_at >= ? OR status IN ('waiting', 'up') ORDER BY created_at DESC LIMIT ?`, [since(days), MAX_ROWS])).filter((r) => !isTeamAddress(String(r.email)));

const signups = async (db: Sql, days: number) => (await db.query(`SELECT * FROM email_signups WHERE created_at >= ? ORDER BY created_at DESC LIMIT ?`, [since(days), MAX_ROWS])).filter((r) => !isTeamAddress(String(r.email)));

const rideOf = (r: Row) => requirementNoun(r.ride_type ? String(r.ride_type) : null, r.ride_class ? String(r.ride_class) : null);

const signupLabel = (r: Row) => SIGNUP_KINDS.find((k) => k.id === str(r.kind))?.label ?? str(r.kind);

export interface DemandRow {
  label: string;
  searches: number;
  people: number;
  ready: number;
  /** Searches for which no reachable operator was near. */
  unmet: number;
  /** Where they are, most first: "TX 12, OH 4". */
  places: string;
}

function group(rows: Row[], key: (r: Row) => string, other: (r: Row) => string): DemandRow[] {
  const groups = new Map<string, Row[]>();
  for (const r of rows) groups.set(key(r), [...(groups.get(key(r)) ?? []), r]);
  return [...groups.entries()]
    .map(([label, rs]) => {
      const places = new Map<string, number>();
      for (const r of rs) places.set(other(r), (places.get(other(r)) ?? 0) + 1);
      return {
        label, searches: rs.length, people: new Set(rs.map((r) => String(r.email))).size,
        ready: rs.filter((r) => Number(r.ready) === 1).length, unmet: rs.filter((r) => String(r.status) !== "matched").length,
        places: [...places.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([p, n]) => `${p} ${n}`).join(", "),
      };
    })
    .sort((a, b) => b.searches - a.searches || a.label.localeCompare(b.label));
}

export interface BuyerRow {
  id: string;
  at: string;
  name: string;
  phone: string;
  email: string;
  wants: string;
  state: string;
  budget: string;
  timing: string;
  paying: string;
}

/** An ad placed with us. */
export interface SellerRow {
  id: string;
  at: string;
  status: string;
  title: string;
  place: string;
  name: string;
  phone: string;
  email: string;
}

export interface Demand {
  searches: number;
  people: number;
  ready: number;
  notReady: number;
  gotContacts: number;
  byRide: DemandRow[];
  byState: DemandRow[];
  buyers: { total: number; bySection: { label: string; n: number }[]; latest: BuyerRow[] };
  sellers: SellerRow[];
  /** The sign-up box: how many per reason, and the newest. */
  signups: { byKind: { label: string; n: number }[]; latest: { id: string; at: string; email: string; name: string; phone: string; kind: string; state: string; page: string }[] };
  /** Jobs: open ones, and the ads employers placed with us, with how many people applied. */
  jobs: { open: number; own: (SellerRow & { applied: number })[] };
  clicks: { total: number; top: { id: string; title: string; n: number }[] };
}

export async function demandReport(db: Sql, days: number): Promise<Demand> {
  const [rent, buy, sell, signed, clicks, open, posted] = await Promise.all([
    renters(db, days),
    buyers(db, days),
    sellers(db, days),
    signups(db, days),
    db.query(`SELECT c.listing_id, l.title, COUNT(*) AS n FROM sale_clicks c LEFT JOIN sale_listings l ON l.id = c.listing_id WHERE c.created_at >= ? GROUP BY c.listing_id, l.title ORDER BY COUNT(*) DESC LIMIT 500`, [since(days)]),
    db.query(`SELECT COUNT(*) AS n FROM jobs WHERE status = 'up' AND apply_by >= ?`, [new Date().toISOString().slice(0, 10)]),
    db.query(`SELECT j.id, j.status, j.title, j.city, j.state, p.name, p.phone, p.email, p.created_at, (SELECT COUNT(*) FROM job_applications a WHERE a.job_id = j.id) AS applied FROM jobs j JOIN job_posters p ON p.job_id = j.id WHERE p.created_at >= ? ORDER BY p.created_at DESC LIMIT 100`, [since(days)]),
  ]);
  const sections = new Map<string, number>();
  for (const b of buy) {
    const name = sectionById(str(b.section))?.name ?? "Not said";
    sections.set(name, (sections.get(name) ?? 0) + 1);
  }
  return {
    searches: rent.length, people: new Set(rent.map((r) => String(r.email))).size,
    ready: rent.filter((r) => Number(r.ready) === 1).length, notReady: rent.filter((r) => r.ready !== null && Number(r.ready) === 0).length, gotContacts: rent.filter((r) => Number(r.passes) > 0).length,
    byRide: group(rent, rideOf, (r) => String(r.state)), byState: group(rent, (r) => String(r.state), rideOf),
    buyers: { total: buy.length, bySection: [...sections.entries()].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n), latest: buy.slice(0, 50).map((r) => ({ id: str(r.id), at: str(r.created_at), name: str(r.name), phone: str(r.phone), email: str(r.email), wants: str(r.wants), state: str(r.state), budget: str(labelOf(BUY_BUDGETS, str(r.budget))), timing: str(labelOf(BUY_TIMINGS, str(r.timing))), paying: r.paying ? str(labelOf(BUY_PAYING, str(r.paying))) : "" })) },
    sellers: sell.slice(0, 100).map((r) => ({ id: str(r.id), at: str(r.created_at), status: str(r.status), title: str(r.title), place: `${str(r.city)}, ${str(r.state)}`, name: str(r.name), phone: str(r.phone), email: str(r.email) })),
    signups: {
      byKind: SIGNUP_KINDS.map((k) => ({ label: k.label, n: signed.filter((r) => r.kind === k.id).length })),
      latest: signed.slice(0, 50).map((r) => ({ id: str(r.id), at: str(r.created_at), email: str(r.email), name: str(r.name), phone: str(r.phone), kind: signupLabel(r), state: str(r.state), page: str(r.source_path) })),
    },
    jobs: { open: Number(open[0]?.n ?? 0), own: posted.map((r) => ({ id: str(r.id), at: str(r.created_at), status: str(r.status), title: str(r.title), place: `${str(r.city)}, ${str(r.state)}`, name: str(r.name), phone: str(r.phone), email: str(r.email), applied: Number(r.applied) })) },
    clicks: { total: clicks.reduce((s, c) => s + Number(c.n), 0), top: clicks.slice(0, 15).map((c) => ({ id: String(c.listing_id), title: str(c.title) || String(c.listing_id), n: Number(c.n) })) },
  };
}

/** A cell that a spreadsheet can't mistake for a formula (visitors typed these). */
const cell = (v: unknown): string => {
  const s = str(v);
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
const csv = (head: string[], rows: unknown[][]) => `\uFEFF${[head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;

export async function rentersCsv(db: Sql, days: number): Promise<string> {
  const rows = await renters(db, days);
  const questions = ["Event", "Crowd", "How long", "Surface", "Allowed to use the place", "Budget for the ride", "Role", "Wants to book", "Says they’re ready", "In their words"];
  return csv(
    ["Received", "Ready", "Got contacts", "Name", "Phone", "Email", "Organization", "Ride", "City", "State", "ZIP", "Event date", "Event type", ...questions, "Operators near", "Page", "Campaign"],
    rows.map((r) => {
      const answers = new Map(r.answers_json ? answerRows(JSON.parse(String(r.answers_json)) as Answers) : []);
      return [r.created_at, r.ready === null || r.ready === undefined ? "" : Number(r.ready) === 1 ? "yes" : "no", Number(r.passes) > 0 ? "yes" : "no", r.contact_name, r.phone, r.email, r.organization, rideOf(r), r.city, r.state, r.zip, r.event_date, eventTypeNoun(r.event_type ? String(r.event_type) : null) ?? "", ...questions.map((q) => answers.get(q) ?? ""), r.matched_operators, r.source_path, [r.a_source, r.a_campaign].filter(Boolean).join(" / ")];
    }),
  );
}

export async function signupsCsv(db: Sql, days: number): Promise<string> {
  return csv(["Received", "Name", "Phone", "Email", "Here to", "State", "Page"], (await signups(db, days)).map((r) => [r.created_at, r.name, r.phone, r.email, signupLabel(r), r.state, r.source_path]));
}

export async function buyersCsv(db: Sql, days: number): Promise<string> {
  return csv(
    ["Received", "Name", "Phone", "Email", "Company", "Wants", "Ad", "Section", "State", "Budget", "Wants to buy", "Paying", "Experience", "Details", "Page"],
    (await buyers(db, days)).map((r) => [r.created_at, r.name, r.phone, r.email, r.organization, r.wants, r.listing_id, sectionById(str(r.section))?.name ?? "", r.state, labelOf(BUY_BUDGETS, str(r.budget)), labelOf(BUY_TIMINGS, str(r.timing)), r.paying ? labelOf(BUY_PAYING, str(r.paying)) : "", labelOf(BUY_EXPERIENCE, str(r.experience)), r.details, r.source_path]),
  );
}
