"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { mustAnswer, remember } from "@/lib/leads/gate";
import { SIGNUP_KINDS } from "@/lib/leads/signup-kinds";
import { paths } from "@/lib/seo/routes";

/**
 * The form everybody fills in, over the second page they open (founder, 2027-01-02; the rules are in gate.ts). It can't
 * be closed, only answered; the links under it lead to pages that never ask. The page below stays in the HTML.
 */
export function VisitorForm() {
  const pathname = usePathname();
  const box = useRef<HTMLDialogElement>(null);
  const [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  useEffect(() => setAsking(mustAnswer(pathname)), [pathname]);
  useEffect(() => {
    const d = box.current;
    if (!asking || !d) return;
    d.showModal();
    document.documentElement.style.overflow = "hidden";
    // Some browsers close a dialog at the second Escape whatever the page says.
    const again = () => d.showModal();
    d.addEventListener("close", again);
    return () => { d.removeEventListener("close", again); document.documentElement.style.overflow = ""; if (d.open) d.close(); };
  }, [asking]);

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const said = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/signup", { method: "POST", body: said, headers: { Accept: "application/json" } });
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      if (res.ok) { remember(said); setAsking(false); return; }
      setError(res.status === 422 && body?.error ? body.error : res.status === 429 ? "Too many tries. Please wait a few minutes and try again." : "We couldn’t save that. Please try again in a minute.");
    } catch {
      setError("We couldn’t reach the server. Check your connection and try again.");
    } finally { setBusy(false); }
  }

  if (!asking) return null;
  return (
    <dialog ref={box} aria-labelledby="visitor-heading" onCancel={(e) => e.preventDefault()} data-testid="visitor-form" data-chat-clear=""
      className="m-auto max-h-[100dvh] w-full max-w-md overflow-y-auto overscroll-contain bg-surface p-5 text-ink backdrop:bg-ink/80 max-sm:mb-0 max-sm:max-w-none max-sm:rounded-t-2xl sm:rounded-2xl sm:p-8">
      <form onSubmit={send} aria-busy={busy}>
        <h2 id="visitor-heading" className="text-balance text-2xl sm:text-[27px]">It&rsquo;s free. Tell us who you are.</h2>
        <p className="mt-2 text-ink-soft">Once, and the whole directory is open.</p>
        <input type="hidden" name="form" value="everybody" />
        <input type="hidden" name="sourcePath" value={pathname} />
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <fieldset className="mt-5">
          <legend className="font-semibold">I&rsquo;m here to</legend>
          <div className="mt-2 grid gap-2">
            {SIGNUP_KINDS.map((k) => (
              <label key={k.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line-strong px-3.5 font-semibold hover:border-ink has-[:checked]:border-ink has-[:checked]:bg-accent-wash has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-pop">
                <input type="radio" name="kind" value={k.id} required className="h-4 w-4 accent-ink" />{k.id === "info" ? "Just look around" : k.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {([["name", "Your name", "text", "name", undefined], ["phone", "Phone", "tel", "tel", "tel"], ["email", "Email", "email", "email", "email"]] as const).map(([name, label, type, auto, mode]) => (
            <label key={name} className={`block min-w-0 text-sm font-semibold ${name === "email" ? "col-span-2" : ""}`}>{label}
              <input className="input mt-1 font-normal" name={name} type={type} required maxLength={name === "email" ? 200 : 80} autoComplete={auto} inputMode={mode} {...(name === "email" ? { autoCapitalize: "none", autoCorrect: "off", spellCheck: false } : {})} />
            </label>
          ))}
        </div>
        <p className="mt-4 text-sm text-ink-soft">We may call or email you about what you&rsquo;re here for. No texts, and you can stop it any time. <Link href={paths.privacy()} className="underline">Privacy</Link></p>
        {error && <p role="alert" className="mt-3 rounded-lg border border-pop/40 bg-pop/10 px-4 py-3 text-sm">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary mt-4 w-full">{busy ? "One moment…" : "Open the directory"}</button>
        <p className="mt-3 text-sm text-muted">Do you rent out rides yourself? <Link href={paths.operators()} className="font-semibold text-ink underline">List them free</Link></p>
      </form>
    </dialog>
  );
}
