/**
 * Operator contacts for Event Access, kept in our own ledger database (`operator_directory`) since the
 * site stopped using Sharetribe (founder decision 2026-12-26). Docs: docs/PAID_ACCESS_ARCHITECTURE.md.
 *
 *   npm run operators:directory              # build the private file and print counts
 *   npm run operators:directory -- --apply   # and upsert it into ACCESS_DATABASE_URL
 *
 * Inputs, all under the gitignored imports/company-accounts/source/ (private contacts):
 * - workbook.json: the host workbook (python3 scripts/company-import-extract.py <Carnival_Host_Import.xlsx>);
 * - operator-extra.json (optional): { "<operator key>": { companyId, …contact fields } } for operators whose
 *   listings came later, or to correct a contact. Its fields win over the workbook's.
 * A listing belongs to a company through the committed import maps, and to an operator key through
 * src/lib/inventory/operators.json. Output: imports/company-accounts/source/operator-directory.json.
 * Prints counts only, never a name or a contact.
 */
import fs from "node:fs";
import { accessDb } from "../src/lib/access/db";
import { contactFromUser, isContactable, channelsOf, type OperatorContact } from "../src/lib/access/contacts";
import { upsertOperator } from "../src/lib/access/directory";

const SRC = "imports/company-accounts/source";
const read = <T>(f: string): T => JSON.parse(fs.readFileSync(f, "utf8")) as T;
const obj = (v: unknown): Record<string, unknown> => (typeof v === "string" ? (JSON.parse(v || "{}") as Record<string, unknown>) : ((v ?? {}) as Record<string, unknown>));

(async () => {
  const wb = read<{ users: { publicData: unknown; protectedData: unknown; privateData: unknown; metadata: unknown }[] }>(`${SRC}/workbook.json`);
  const listings = read<{ listings: Record<string, { listingId: string; companyId: string }> }>("imports/listings/carnivalrental-test/mapping.json").listings;
  const toLive = read<{ map: Record<string, string> }>("src/lib/inventory/test-to-live.json").map;
  const operators = read<{ byListing: Record<string, string> }>("src/lib/inventory/operators.json").byListing;
  const extra = fs.existsSync(`${SRC}/operator-extra.json`) ? read<Record<string, { companyId: string } & Partial<OperatorContact>>>(`${SRC}/operator-extra.json`) : {};

  const contacts = new Map(
    wb.users.map((u) => {
      const attributes = { profile: { publicData: obj(u.publicData), protectedData: obj(u.protectedData), privateData: obj(u.privateData), metadata: {} } };
      return [String(obj(u.metadata).companyId), contactFromUser({ attributes })];
    }),
  );
  const companyOf = new Map<string, string>();
  for (const l of Object.values(listings)) {
    const key = operators[toLive[l.listingId]];
    if (!key) continue;
    if (companyOf.has(key) && companyOf.get(key) !== l.companyId) throw new Error(`operator ${key} maps to two companies`);
    companyOf.set(key, l.companyId);
  }
  for (const [key, x] of Object.entries(extra)) companyOf.set(key, x.companyId);

  const empty: OperatorContact = { companyName: null, contactName: null, phone: null, email: null, website: null, hqCity: null, hqState: null, claimed: false };
  const rows = [...companyOf].map(([operatorKey, companyId]) => {
    const { companyId: _, ...fields } = extra[operatorKey] ?? { companyId };
    return { operatorKey, companyId, contact: { ...(contacts.get(companyId) ?? empty), ...fields } as OperatorContact };
  });
  fs.writeFileSync(`${SRC}/operator-directory.json`, `${JSON.stringify(rows, null, 1)}\n`);
  const keys = new Set(Object.values(operators));
  const sellable = rows.filter((r) => isContactable(channelsOf(r.contact)));
  const rides = Object.values(operators).filter((k) => sellable.some((r) => r.operatorKey === k)).length;
  console.log(JSON.stringify({ operatorsWithRides: keys.size, matchedToACompany: rows.length, contactable: sellable.length, phone: rows.filter((r) => r.contact.phone).length, email: rows.filter((r) => r.contact.email).length, website: rows.filter((r) => r.contact.website).length, ridesCovered: rides, ridesTotal: Object.keys(operators).length }));
  if (!process.argv.includes("--apply")) return console.log("DRY RUN — database not touched. Pass --apply to upsert.");
  if (!process.env.ACCESS_DATABASE_URL) throw new Error("ACCESS_DATABASE_URL is not set");
  const db = await accessDb();
  for (const r of rows) await upsertOperator(db, r.operatorKey, r.companyId, r.contact, "workbook");
  console.log(`Upserted ${rows.length} operators.`);
  process.exit(0);
})().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
