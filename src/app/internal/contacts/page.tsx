import { accessDb } from "@/lib/access/db";
import { directoryReport, type DirectoryReport } from "@/lib/access/directory";
import { ContactsUpload } from "./ContactsUpload";
import { MissingOperators } from "./MissingOperators";

export const dynamic = "force-dynamic";

/**
 * The operators' contacts: how many can be shown, which can't yet, loading a
 * contacts file and typing one in by hand. Shows counts and internal company ids, never a contact.
 */
export default async function ContactsPage() {
  let r: DirectoryReport | null = null;
  try { r = await directoryReport(await accessDb()); } catch { /* no ledger on this environment */ }
  const n = (x: number) => x.toLocaleString("en-US");
  return (
    <section>
      <h1 className="text-2xl">Operator contacts</h1>
      <p className="mt-1 text-sm text-muted">The phone numbers, emails and websites people get when they pass the questions on the form. An operator with none of the three is never counted or shown.</p>
      {!r && <p className="card mt-4 p-4 text-sm">The database is not available on this environment.</p>}
      {r && (
        <p className="card mt-4 p-4" data-testid="contacts-summary">
          <strong>{n(r.reachable)}</strong> of {n(r.operators)} operators can be sold, covering {n(r.ridesCovered)} of {n(r.ridesTotal)} rides.
        </p>
      )}
      <ContactsUpload />
      {r && <MissingOperators rows={r.missing} />}
    </section>
  );
}
