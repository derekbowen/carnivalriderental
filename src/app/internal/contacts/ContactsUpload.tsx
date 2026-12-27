"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** Pick the operator contacts file and save it. */
export function ContactsUpload() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function send(file: File) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/internal/api/contacts", { method: "POST", headers: { "Content-Type": "application/json" }, body: await file.text() });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; saved?: number; error?: string } | null;
      if (!res.ok || !body?.ok) throw new Error(body?.error ?? `Upload failed (HTTP ${res.status}).`);
      setMessage({ ok: true, text: `Saved ${body.saved} operators.` });
      router.refresh();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card mt-4 p-5">
      <label htmlFor="contacts-file" className="font-semibold">Load a contacts file</label>
      <p className="mt-1 text-sm text-muted">Choose operator-directory.json. Operators in the file are added or replaced; the others stay as they are.</p>
      <input id="contacts-file" type="file" accept="application/json,.json" disabled={busy} className="mt-3 block text-sm" onChange={(e) => { const f = e.target.files?.[0]; if (f) void send(f); e.target.value = ""; }} />
      <p role="status" className={`mt-3 text-sm ${message?.ok === false ? "text-danger" : "text-ok"}`} data-testid="contacts-result">{busy ? "Saving…" : message?.text}</p>
    </div>
  );
}
