import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Alternatives } from "@/components/access/Alternatives";
import { OperatorMatch } from "@/components/access/OperatorMatch";
import { accessDb } from "@/lib/access/db";
import { accessAvailability, passCookieName, passIdsFromCookie } from "@/lib/access/runtime";
import { ENOUGH_CONTACTS, fallbackView, passView } from "@/lib/access/service";
import { BRAND } from "@/lib/config";
import { requirementNoun, requirementPlural } from "@/lib/access/fallback";
import { paths } from "@/lib/seo/routes";
import { ProtectedForm } from "@/components/access/ProtectedForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `Your operator contacts | ${BRAND.name}`, robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  limit: "Every contact on this list is already open.",
  expired: "This list has expired. Start a new search to get current contacts.",
  revoked: "This list is closed. Start a new search to get current contacts.",
  forbidden: "That operator isn't on this list.",
  not_found: "That operator has no working contact details right now.",
  unavailable: "Something went wrong on our side. Please try again.",
};

/**
 * The contacts a visitor opened. Rendered only for a browser whose signed cookie names this list (so contact
 * details never sit on a public page); they come from the snapshots the server saved when it opened them.
 */
export default async function PassPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; reported?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id) || !accessAvailability().enabled) notFound();
  const allowed = passIdsFromCookie((await cookies()).get(passCookieName)?.value).includes(id);
  if (!allowed) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6" data-testid="pass-locked">
        <h1 className="text-3xl">Open your contacts from your email</h1>
        <p className="mt-3 text-ink-soft">This list opens on the device that searched, or from the link we emailed you. Lost it? Enter your email and we&rsquo;ll send a fresh link, or <Link className="underline" href="/connect">search again</Link>.</p>
        <ProtectedForm action="/api/pass/recover" className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input className="input flex-1" type="email" name="email" required placeholder="you@example.com" aria-label="Email" />
          <button className="btn-primary" type="submit">Email me the link</button>
        </ProtectedForm>
      </div>
    );
  }
  const db = await accessDb();
  const view = await passView(db, id);
  if (!view) notFound();
  const { pass, event, unlocks, remaining, usable } = view;
  const byOp = new Map(unlocks.map((u) => [u.operatorId, u]));
  const n = event.operators.length;
  const more = n < ENOUGH_CONTACTS ? await fallbackView(db, event.id) : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl">{n} {requirementNoun(event.rideType, event.rideClass)} operator{n === 1 ? "" : "s"} near {event.city}, {event.state}</h1>
      <p className="mt-3 max-w-2xl text-ink-soft" data-testid="pass-status">
        {event.eventDate ? `For ${event.eventDate}. ` : ""}Call them directly; nobody is in the middle. We emailed you a link to this list so you can open it again on any device.
      </p>
      {sp.error && <p role="alert" className="mt-4 rounded-lg border border-pop/40 bg-pop/10 px-4 py-3 text-sm" data-testid="pass-error">{ERRORS[sp.error] ?? ERRORS.unavailable}</p>}
      {sp.reported && <p role="status" className="mt-4 rounded-lg border border-line bg-surface px-4 py-3 text-sm">Thanks. We&rsquo;ll check that contact.</p>}

      <ul className="mt-8 space-y-4" data-testid="pass-operators">
        {event.operators.map((op) => <OperatorMatch key={op.operatorId} op={op} unlock={byOp.get(op.operatorId) ?? null} passId={pass.id} usable={usable} remaining={remaining} reported={!!sp.reported} />)}
      </ul>

      {more && <div className="mt-8"><Alternatives eventId={event.id} city={event.city} rideType={event.rideType} rideClass={event.rideClass} offers={more.offers} manualRequested={more.manualRequested} more /></div>}

      <div className="mt-10 card p-5 text-sm text-ink-soft" data-testid="pass-advice">
        <h2 className="text-xl text-ink">What to say when you call</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>Your date, hours, address and how many people you expect.</li>
          <li>The space you have, the surface (grass, pavement, slope) and whether there is power.</li>
          <li>Ask what the price includes: delivery, setup, crew, power, insurance and permits.</li>
          <li>Ask whether they own the ride, who runs it on the day, and for proof of insurance and the latest inspection.</li>
          <li>Get the price, the times and the cancellation terms in writing before you pay a deposit.</li>
        </ul>
        <p className="mt-3">These are independent companies. {BRAND.name} isn&rsquo;t part of the rental, and we don&rsquo;t know who is free on your date. More help: <Link className="underline" href={paths.guide("how-to-rent-carnival-rides")}>how to rent {requirementPlural(null, null)}</Link>.</p>
        <p className="mt-3"><Link className="font-semibold underline" href="/connect">Search for another ride</Link></p>
      </div>
    </div>
  );
}
