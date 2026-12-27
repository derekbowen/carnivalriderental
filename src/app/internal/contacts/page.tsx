import { accessDb } from "@/lib/access/db";
import { directoryReport, type DirectoryReport } from "@/lib/access/directory";
import { ContactsUpload } from "./ContactsUpload";

export const dynamic = "force-dynamic";

/**
 * The contacts Event Access sells: how many operators can be sold, which can't yet, and loading a
 * contacts file. Shows counts and internal company ids, never a contact.
 */
export default async function ContactsPage() {
  let r: DirectoryReport | null = null;
  try { r = await directoryReport(await accessDb()); } catch { /* no ledger on this environment */ }
  const n = (x: number) => x.toLocaleString("en-US");
  return (
    <section>
      <h1 className="text-2xl">Operator contacts</h1>
      <p className="mt-1 text-sm text-muted">The phone numbers, emails and websites customers get with Event Access. An operator with none of the three is never counted or sold.</p>
      {!r && <p className="card mt-4 p-4 text-sm">The database is not available on this environment.</p>}
      {r && (
        <p className="card mt-4 p-4" data-testid="contacts-summary">
          <strong>{n(r.reachable)}</strong> of {n(r.operators)} operators can be sold, covering {n(r.ridesCovered)} of {n(r.ridesTotal)} rides.
        </p>
      )}
      <ContactsUpload />
      {r && r.missing.length > 0 && (
        <div className="card mt-4 overflow-x-auto">
          <h2 className="px-4 pt-4 text-lg">No contact yet ({r.missing.length})</h2>
          <table className="mt-2 w-full text-left text-sm" data-testid="contacts-missing">
            <thead className="border-b border-line bg-canvas text-xs uppercase tracking-wide text-muted">
              <tr>{["Operator key", "Company", "State", "Rides"].map((h) => <th key={h} className="px-4 py-2 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {r.missing.map((m) => (
                <tr key={m.operatorKey}>
                  <td className="px-4 py-2 font-mono text-xs">{m.operatorKey}</td>
                  <td className="px-4 py-2">{m.companyId ?? "not identified"}</td>
                  <td className="px-4 py-2">{m.homeState ?? "—"}</td>
                  <td className="px-4 py-2 tabular-nums">{m.rides}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
