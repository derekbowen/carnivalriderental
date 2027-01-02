"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { fillIn, remember as markKnown } from "@/lib/leads/gate";

/** The long forms: find operators, want to buy, place an ad, post a job, apply for one. They ask who it is, so nobody is asked twice (gate.ts). */
const LONG = /^\/api\/(access\/start|sale\/(inquiry|ads)|jobs\/(post|apply))$/;
/** The sign-up box takes only an email, the same route with a phone number is a whole introduction. */
const tellsWho = (action: string, said: FormData) => LONG.test(action) || (action === "/api/signup" && !!said.get("phone"));

/**
 * A form that posts with fetch, so a refusal shows here instead of on a blank page,
 * then follows the route's answer: the routes reply `{ location }` to `Accept: application/json`
 * requests and keep their 303 redirects for everything else. Without JavaScript the form still posts
 * natively to the same action.
 */
export function ProtectedForm({ action, className, children, testId, onSend }: { action: string; className?: string; children: ReactNode; testId?: string; onSend?: (form: HTMLFormElement) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const root = useRef<HTMLFormElement>(null);
  useEffect(() => { if (root.current && (LONG.test(action) || action === "/api/signup")) fillIn(root.current); }, [action]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    onSend?.(e.currentTarget);
    const said = new FormData(e.currentTarget);
    try {
      const res = await fetch(action, { method: "POST", body: said, headers: { Accept: "application/json" } });
      const body = (await res.json().catch(() => null)) as { location?: string; error?: string } | null;
      if (body?.location) {
        if (tellsWho(action, said) && !/[?&]error=/.test(body.location)) markKnown(said);
        window.location.assign(body.location);
        return;
      }
      // 422: the server says which answer is wrong, in words for the visitor.
      setError(res.status === 422 && body?.error ? body.error : res.status === 429 ? "Too many attempts. Please wait a few minutes and try again." : "Something went wrong. Please try again, or email support@carnivalriderental.us.");
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <form ref={root} method="post" action={action} className={className} onSubmit={onSubmit} aria-busy={busy} data-testid={testId}>
      {children}
      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-pop/40 bg-pop/10 px-4 py-3 text-sm">
          {error}
        </p>
      )}
    </form>
  );
}
