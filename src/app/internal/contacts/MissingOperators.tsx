"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useState, type FormEvent } from "react";
import type { MissingOperator } from "@/lib/access/directory";
import { paths } from "@/lib/seo/routes";

const FIELDS = [
  { name: "companyName", label: "Company name", type: "text", max: 200 },
  { name: "contactName", label: "Contact person (optional)", type: "text", max: 200 },
  { name: "phone", label: "Phone", type: "tel", max: 60 },
  { name: "email", label: "Email", type: "email", max: 200 },
  { name: "website", label: "Website", type: "text", max: 300 },
] as const;

/** Operators nobody can buy yet, most rides first, each with a form to type in a contact. */
export function MissingOperators({ rows }: { rows: MissingOperator[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: FormEvent<HTMLFormElement>, operatorKey: string) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/internal/api/contacts", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ operatorKey, ...form }) });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !body?.ok) throw new Error(body?.error ?? `Saving failed (HTTP ${res.status}).`);
      setOpen(null);
      setMessage({ ok: true, text: "Saved. This operator can be sold now." });
      router.refresh();
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const status = <p role="status" className={`text-sm ${message?.ok === false ? "text-danger" : "text-ok"}`} data-testid="contact-result">{busy ? "Saving…" : message?.text}</p>;
  return (
    <div className="card mt-4 overflow-x-auto">
      <h2 className="px-4 pt-4 text-lg">No contact yet ({rows.length})</h2>
      <p className="px-4 pt-1 text-sm text-muted">Found a number, email or website for one of these? Add it here. Company names appear once a contacts file is loaded.</p>
      {!open && <div className="px-4 pt-2">{status}</div>}
      {rows.length > 0 && (
        <table className="mt-2 w-full text-left text-sm" data-testid="contacts-missing">
          <thead className="border-b border-line bg-canvas text-xs uppercase tracking-wide text-muted">
            <tr>{["Company", "State", "Rides", "One of their rides", ""].map((h) => <th key={h} className="px-4 py-2 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((m) => (
              <Fragment key={m.operatorKey}>
                <tr data-testid="missing-operator" data-key={m.operatorKey}>
                  <td className="px-4 py-2">{m.companyId ?? "not identified"}<p className="font-mono text-xs text-muted">{m.operatorKey}</p></td>
                  <td className="px-4 py-2">{m.homeState ?? "—"}</td>
                  <td className="px-4 py-2 tabular-nums">{m.rides}</td>
                  <td className="px-4 py-2"><Link className="underline" href={paths.rideListing(m.example.id)}>{m.example.title}</Link></td>
                  <td className="px-4 py-2 text-right">
                    <button type="button" className="font-semibold underline" aria-expanded={open === m.operatorKey} onClick={() => { setMessage(null); setOpen(open === m.operatorKey ? null : m.operatorKey); }}>{open === m.operatorKey ? "Cancel" : "Add contact"}</button>
                  </td>
                </tr>
                {open === m.operatorKey && (
                  <tr>
                    <td colSpan={5} className="bg-canvas px-4 py-4">
                      <form onSubmit={(e) => void save(e, m.operatorKey)} className="grid gap-3 sm:grid-cols-2" data-testid="contact-form">
                        {FIELDS.map((f) => (
                          <div key={f.name}>
                            <label className="label" htmlFor={`c-${f.name}`}>{f.label}</label>
                            <input className="input" id={`c-${f.name}`} name={f.name} type={f.type} maxLength={f.max} autoComplete="off" />
                          </div>
                        ))}
                        <div className="flex items-end gap-3 sm:col-span-2">
                          <button type="submit" className="btn-primary" disabled={busy}>Save contact</button>
                          {status}
                        </div>
                        <p className="text-xs text-muted sm:col-span-2">Fill in at least one of phone, email and website. Anything left blank keeps what is already stored.</p>
                      </form>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
