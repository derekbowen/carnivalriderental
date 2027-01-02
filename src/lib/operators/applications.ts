import { randomUUID } from "node:crypto";
import { z } from "zod";
import { US_STATE_CODES } from "../contract";
import type { Sql } from "../access/db";
import { cleanPhone } from "../leads/phone";

/**
 * Early-access applications from ride operators. Internal only (shown in the team console);
 * nothing here creates a marketplace account or a listing, and nobody is contacted automatically.
 */
const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const stateCode = z.string().trim().toLowerCase().refine((c) => US_STATE_CODES.includes(c), "unknown state");

/** "TX, ok;LA" → ["tx","ok","la"]; anything that is not a state code fails validation. */
const stateList = z
  .string()
  .trim()
  .max(300)
  .transform((s) => [...new Set(s.split(/[^A-Za-z]+/).filter(Boolean).map((c) => c.toLowerCase()))])
  .pipe(z.array(stateCode));

export const operatorApplicationSchema = z
  .object({
    companyName: text(2, 120),
    contactName: text(2, 120),
    email: z.string().trim().toLowerCase().email().max(200),
    phone: z.string().trim().max(40).refine((p) => cleanPhone(p) !== null, "enter a real phone number, with the area code"),
    homeState: stateCode,
    statesServed: stateList.prefault(""),
    rides: text(3, 2000),
    website: z.string().trim().max(200).optional().default(""),
    consent: z.literal(true, { error: "consent is required" }),
    /** Honeypot: hidden from people, filled by bots. */
    fax: z.string().max(200).optional().default(""),
  })
  .strict();

export type OperatorApplicationInput = z.input<typeof operatorApplicationSchema>;
export type OperatorApplication = Omit<z.output<typeof operatorApplicationSchema>, "fax" | "consent">;

export interface StoredApplication {
  id: string;
  application: OperatorApplication;
  status: "new";
  submissions: number;
  createdAt: string;
  updatedAt: string;
}

export class OperatorApplications {
  constructor(private db: Sql) {}

  /** Upsert by email: a resubmission updates the same row instead of duplicating it. */
  async save(app: OperatorApplication): Promise<StoredApplication> {
    const now = new Date().toISOString();
    const [row] = await this.db.query<Row>(
      `INSERT INTO operator_applications (id, email, payload_json, status, submissions, created_at, updated_at)
       VALUES (?, ?, ?, 'new', 1, ?, ?)
       ON CONFLICT (email) DO UPDATE SET payload_json = excluded.payload_json, submissions = operator_applications.submissions + 1, updated_at = excluded.updated_at
       RETURNING *`,
      [randomUUID(), app.email, JSON.stringify(app), now, now],
    );
    return toStored(row);
  }

  async list(): Promise<StoredApplication[]> {
    return (await this.db.query<Row>(`SELECT * FROM operator_applications ORDER BY created_at DESC`)).map(toStored);
  }
}

type Row = {
  id: string;
  payload_json: string;
  status: "new";
  submissions: number;
  created_at: string;
  updated_at: string;
};

const toStored = (r: Row): StoredApplication => ({
  id: r.id,
  application: JSON.parse(r.payload_json),
  status: r.status,
  submissions: r.submissions,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export type SubmitResult =
  | { status: 201; body: { ok: true } }
  | { status: 400; body: { ok: false; error: "validation"; fields: Record<string, string> } };

/** HTTP-shaped handler (kept framework-free for unit tests). */
export async function submitOperatorApplication(body: unknown, store: OperatorApplications): Promise<SubmitResult> {
  const parsed = operatorApplicationSchema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0] ?? "form")] ??= i.message;
    return { status: 400, body: { ok: false, error: "validation", fields } };
  }
  const { fax, consent: _consent, ...app } = parsed.data;
  // Bots get the same success response, and nothing is stored.
  if (!fax) await store.save(app);
  return { status: 201, body: { ok: true } };
}
