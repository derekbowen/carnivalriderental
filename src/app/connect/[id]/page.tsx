import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alternatives } from "@/components/access/Alternatives";
import { OperatorMatch } from "@/components/access/OperatorMatch";
import { ProtectedForm } from "@/components/access/ProtectedForm";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { operatorSource } from "@/lib/access/contacts";
import { accessDb } from "@/lib/access/db";
import { categoryNoun, requirementNoun, requirementPlural } from "@/lib/access/fallback";
import { accessAvailability } from "@/lib/access/runtime";
import { whatToSettle } from "@/lib/access/qualify";
import { ensureFallbacks, fallbackView, freePassFor, getEventRequest, reasonsFor, refreshMatches, type EventRequest } from "@/lib/access/service";
import { matchRadius } from "@/lib/party";
import { costFor, costText, NO_PRICES } from "@/lib/pricing/published-prices";
import { BRAND } from "@/lib/config";
import { paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `Matching operators | ${BRAND.name}`, robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  alternative_gone: "That option no longer has an operator we can reach. Pick another, or ask us to search by hand.",
  daily_limit: `You've opened a lot of searches today, so we've paused new ones for 24 hours. Need more now? Email support@${BRAND.domain}.`,
};

/** Back to the form with the same ride and place; the other answers are still in the visitor's own browser. */
const formHref = (e: EventRequest) => {
  const q = new URLSearchParams({ ...(e.listingId ? { listing: e.listingId } : e.rideType ? { type: e.rideType } : e.rideClass ? { class: e.rideClass } : {}), state: e.state, city: e.city });
  return `/connect?${q}${/^\/rentals\/[a-z0-9-]+\/[a-z0-9-]+$/.test(e.sourcePath ?? "") ? `&item=${e.sourcePath!.slice("/rentals/".length)}` : ""}`;
};

/** Contacts are free but only for people who are ready to rent (qualify.ts): what to settle first, and no operator details. */
function NotReady({ event, crumbs }: { event: EventRequest; crumbs: { name: string; path: string }[] }) {
  const cost = costFor(event.rideType, event.rideClass);
  const reasons = reasonsFor(event);
  const asked = reasons.length > 0;
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-4 text-3xl sm:mt-6 sm:text-4xl" data-testid="not-ready-heading">{asked ? "You’re not ready for this yet" : "A few questions first"}</h1>
      <p className="mt-3 text-ink-soft">
        {asked
          ? `We saved what you told us about ${event.city}, ${event.state}. The operators’ numbers go to people who can book, so settle this first:`
          : `Before we show you the operators near ${event.city}, ${event.state}, tell us about your event and check what a ride costs.`}
      </p>
      {asked && (
        <ol className="mt-6 space-y-3" data-testid="to-settle">
          {reasons.map((r, i) => {
            const w = whatToSettle(r, cost);
            return (
              <li key={r} className="card flex gap-4 p-5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent font-bold">{i + 1}</span>
                <div><h2 className="font-sans text-lg font-bold tracking-normal">{w.title}</h2><p className="mt-1 text-sm text-ink-soft">{w.text}</p></div>
              </li>
            );
          })}
        </ol>
      )}
      <div className="mt-6 rounded-2xl border border-line bg-accent-wash p-5 text-sm">
        <p className="font-semibold">What {cost.noun} costs</p>
        {cost.companies ? (
          <>
            <p className="mt-1 text-2xl font-extrabold">{costText(cost)}</p>
            <p className="mt-1 text-ink-soft">What U.S. rental companies publish for one, before delivery and extras. Operators set their own prices.</p>
          </>
        ) : <p className="mt-1 text-ink-soft">{NO_PRICES}</p>}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={formHref(event)} className="btn-primary" data-testid="update-answers">{asked ? "I’ve sorted it, update my answers" : "Answer the questions"}</Link>
        <Link href={paths.guide("how-to-rent-carnival-rides")} className="btn-ghost">How renting a ride works</Link>
      </div>
      <p className="mt-6 text-sm text-ink-soft">Stuck on something? Email <a className="font-semibold underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a>.</p>
    </div>
  );
}

/**
 * A saved search. The form normally goes straight to the contacts (free directory); this page is where a search
 * without a reachable operator lands (similar rides, a wider area, a search by hand), and where older saved and
 * emailed searches open their contacts.
 */
export default async function MatchesPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; manual?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id) || !accessAvailability().enabled) notFound();
  const db = await accessDb();
  const stored = await getEventRequest(db, id);
  if (!stored) notFound();
  const path = paths.connectMatches(id);
  const crumbs = [{ name: "Home", path: paths.home() }, { name: "Find ride operators", path: "/connect" }, { name: "Your event", path }];
  const opened = await freePassFor(db, id);
  if (!opened && stored.ready !== true) return <NotReady event={stored} crumbs={crumbs} />;
  // A saved search may be weeks old: only operators that can still be reached are shown. Once opened, its list stays.
  const event = opened ? stored : await refreshMatches(db, operatorSource(), stored);
  const n = event.operators.length;
  if (n === 0) await ensureFallbacks(db, operatorSource(), event);
  const fb = await fallbackView(db, id);
  const origin = fb.origin;
  const asked = origin ? requirementNoun(origin.requestedRideType, origin.requestedRideClass) : null;
  const radius = origin?.offer.kind === "radius" ? origin.offer.radiusMiles : matchRadius(event.rideType);
  const noun = requirementNoun(event.rideType, event.rideClass);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <JsonLd nodes={pageGraph({ path, name: "Matching operators", description: `Independent operators with ${requirementPlural(event.rideType, event.rideClass)} near ${event.city}, ${event.state}.`, type: "WebPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-4 text-3xl sm:mt-6 sm:text-4xl" data-testid="match-heading">
        {n > 0
          ? `${n} ${noun} operator${n === 1 ? "" : "s"} near ${event.city}, ${event.state}`
          : `We didn’t find a ${noun} operator within ${radius} miles of ${event.city}`}
      </h1>
      <p className="mt-3 max-w-2xl text-ink-soft" data-testid="match-summary">
        {event.city}, {event.state} · {event.eventDate ?? "date not set"}. {n > 0 ? "Independent companies with matching rides and a phone, email or website we can give you, free. We don’t know their calendars, so ask each one about your date." : "Your search is saved. Try something close to it, or let us look by hand."}
      </p>
      {origin && (
        <p role="status" className="mt-4 max-w-2xl rounded-lg border border-line bg-accent-wash px-4 py-3 text-sm" data-testid="alternative-notice" data-kind={origin.offer.kind}>
          <strong>Similar to your {asked} search, not the same.</strong>{" "}
          {origin.offer.kind === "category" ? `These operators have other ${categoryNoun(origin.offer.categoryId)}.` : origin.offer.kind === "radius" ? `This search reaches ${radius} miles, so ask about travel and delivery costs.` : "Ask the operator exactly which ride it is."}{" "}
          <Link className="underline" href={paths.connectMatches(origin.eventRequestId)}>Back to your original search</Link>
        </p>
      )}
      {sp.manual && <p role="status" className="mt-4 rounded-lg border border-line bg-surface px-4 py-3 text-sm">Thanks. We&rsquo;ll search by hand and email you.</p>}
      {sp.error && <p role="alert" className="mt-4 rounded-lg border border-pop/40 bg-pop/10 px-4 py-3 text-sm" data-testid="match-error">{ERRORS[sp.error] ?? "Something went wrong on our side. Please try again in a minute."}</p>}

      <div className="mt-6 max-w-3xl space-y-6 sm:mt-8">
        {n > 0 ? (
          <>
            <ProtectedForm action="/api/access/contacts">
              <input type="hidden" name="event" value={event.id} />
              <button type="submit" className="btn-primary w-full sm:w-auto" data-testid="show-contacts">Show {n === 1 ? "the contact" : `all ${n} contacts`}, free</button>
            </ProtectedForm>
            <ul className="space-y-4" data-testid="match-list">
              {event.operators.map((op) => <OperatorMatch key={op.operatorId} op={op} />)}
            </ul>
          </>
        ) : (
          <Alternatives eventId={event.id} city={event.city} rideType={event.rideType} rideClass={event.rideClass} offers={fb.offers} manualRequested={fb.manualRequested} />
        )}
        <p className="text-sm"><Link href="/connect" className="font-semibold underline">Start a new search</Link></p>
      </div>
    </div>
  );
}
