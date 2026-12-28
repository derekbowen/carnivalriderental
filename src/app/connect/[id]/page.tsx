import type { Metadata } from "next";
import { CheckIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alternatives } from "@/components/access/Alternatives";
import { OperatorMatch } from "@/components/access/OperatorMatch";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { activeProducts, MATCH_RADIUS_MILES } from "@/lib/access/config";
import { contactsPhrase } from "@/lib/access/copy";
import { accessDb } from "@/lib/access/db";
import { categoryNoun, requirementNoun, requirementPlural } from "@/lib/access/fallback";
import { accessAvailability } from "@/lib/access/runtime";
import { operatorSource } from "@/lib/access/contacts";
import { ensureFallbacks, fallbackView, getEventRequest, priceLabel, quoteForEvent, refreshMatches } from "@/lib/access/service";
import { BRAND } from "@/lib/config";
import { rideTypeFor } from "@/lib/inventory";
import { rideTypeCopy } from "@/lib/inventory/ride-type-copy";
import { savedSearchSent } from "@/lib/lifecycle/engine";
import { canonicalUrl, paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";
import { ProtectedForm } from "@/components/access/ProtectedForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `Matching operators | ${BRAND.name}`, robots: { index: false, follow: false } };

/**
 * Step between the event form and payment: the honest match count, then the offer. The product and
 * amount come from quoteForEvent (the stored request's resolved ride requirement → tier → product
 * row), which is exactly what checkout charges. Nothing in the URL or form can change it.
 */
export default async function MatchesPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; cancelled?: string; manual?: string; saved?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id) || !accessAvailability().enabled) notFound();
  const db = await accessDb();
  const stored = await getEventRequest(db, id);
  if (!stored) notFound();
  // A saved or emailed search may be weeks old: only operators that can still be reached are offered.
  const event = await refreshMatches(db, operatorSource(), stored);
  const { product, sellable, tier, requoted } = await quoteForEvent(db, event);
  if (!sellable && product) await ensureFallbacks(db, operatorSource(), event);
  const fb = await fallbackView(db, id);
  const products = !sellable && fb.offers.length ? await activeProducts(db) : null;
  const n = event.matchedOperators;
  // An alternative the customer picked (fallback.ts): what they originally asked for, and how this differs.
  const origin = fb.origin;
  const asked = origin ? requirementNoun(origin.requestedRideType, origin.requestedRideClass) : null;
  const radius = origin?.offer.kind === "radius" ? origin.offer.radiusMiles : MATCH_RADIUS_MILES;
  const zeroWithOffers = n === 0 && !sellable && fb.offers.length > 0;
  const saved = sellable ? await savedSearchSent(db, id) : false;
  const typeLabel = event.rideType ? rideTypeCopy(event.rideType, rideTypeFor(event.rideType)?.name ?? event.rideType).label.toLowerCase() : event.rideClass ? `${event.rideClass} ride` : "carnival ride";
  const productName = product?.name ?? (tier === "ferris" ? "Ferris Wheel Event Access" : "Event Access");
  const path = `/connect/${id}`;
  const crumbs = [{ name: "Home", path: paths.home() }, { name: "Connect with operators", path: "/connect" }, { name: "Matching operators", path }];
  const unlocks = product ? Math.min(product.unlockLimit, n) : 0;
  // Requests saved before contact kinds were recorded say nothing about phone numbers.
  const withPhone = event.operators.every((o) => o.channels) ? event.operators.filter((o) => o.channels!.includes("phone")).length : 0;
  const assurances = [
    withPhone > 0 && (withPhone === n ? `All ${n} have a phone number on file` : `${withPhone} of the ${n} have a phone number on file`),
    "Full refund within 14 days if you haven’t opened any contact",
    "If a contact turns out to be dead, we check it and give you that unlock back",
  ].filter((x): x is string => !!x);
  const offer = sellable && product
    ? [{
        "@type": "Product",
        "@id": `${canonicalUrl(path)}#product`,
        name: product.name,
        description: product.description,
        brand: { "@type": "Brand", name: BRAND.name },
        offers: { "@type": "Offer", price: (product.priceCents / 100).toFixed(2), priceCurrency: product.currency.toUpperCase(), availability: "https://schema.org/OnlineOnly", url: canonicalUrl(path), seller: { "@type": "Organization", name: BRAND.legalEntity } },
      }]
    : [];

  // min-w-0: the grid column must not grow to fit each card's scrolling thumbnail row (phones).
  const list = (
    <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
      {!sellable && product && (
        <Alternatives eventId={event.id} city={event.city} rideType={event.rideType} rideClass={event.rideClass} offers={fb.offers} products={products ?? { standard: null, ferris: null }} manualRequested={fb.manualRequested} />
      )}
      {n > 0 ? (
        <ul className="space-y-4" data-testid="match-list">
          {event.operators.map((op) => <OperatorMatch key={op.operatorId} op={op} />)}
        </ul>
      ) : !product && (
        <div className="card p-6">
          <p className="text-ink-soft">We list {typeLabel} equipment nationwide, but none of it is listed by an operator we can put you in direct contact with near {event.city} yet. Try a wider ride type, or <Link className="underline" href={paths.search()}>browse rides near you</Link>.</p>
        </div>
      )}
    </div>
  );
  // On a phone the offer is far above by the end of the list: repeat the button there.
  const payAgain = sellable && product && (
    <div className="lg:hidden">
      <ProtectedForm action="/api/access/checkout">
        <input type="hidden" name="event" value={event.id} />
        <button type="submit" className="btn-primary w-full" data-testid="pay-button-end">Get {unlocks} operator contact{unlocks === 1 ? "" : "s"} · {priceLabel(product)}</button>
      </ProtectedForm>
    </div>
  );
  const side = (
    <aside className="space-y-4 text-sm lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:self-start">
      {!product ? (
        <div className="card p-6" data-testid="tier-unavailable">
          <h2 className="text-lg">{productName} isn&rsquo;t available right now</h2>
          <p className="mt-2 text-ink-soft">We can&rsquo;t sell {tier === "ferris" ? "Ferris wheel" : "this"} operator access at the moment, and we never substitute a different product or price. Email <a className="font-semibold underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a> with your event and we&rsquo;ll look by hand, free.</p>
          <Link href="/connect" className="btn-ghost mt-4 w-full">Change the request</Link>
        </div>
      ) : sellable ? (
        <div className="card p-6" data-testid="offer" data-tier={tier}>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted" data-testid="offer-product">{product.name}</p>
          <p className="mt-1 font-display text-[34px] leading-tight" data-testid="offer-price">{priceLabel(product)}</p>
          <p className="mt-1 font-semibold" data-testid="offer-contacts">for {unlocks} matching {tier === "ferris" ? "Ferris wheel " : ""}operator contact{unlocks === 1 ? "" : "s"}</p>
          <p className="mt-1 text-xs text-muted">One-time access fee{tier === "ferris" ? "; applies to every Ferris wheel request (standard, giant or mini)" : ""}. No commission or markup on the rental price.</p>
          {requoted && (
            <p role="status" className="mt-3 rounded-lg bg-accent-wash px-3 py-2 text-xs text-ink-soft" data-testid="requoted">
              This request is now priced as {product.name} at {priceLabel(product)}. Any earlier checkout for it at a different amount is no longer valid, and nothing was charged for it.
            </p>
          )}
          <p className="mt-3 text-ink-soft">Includes contact details for <strong>{contactsPhrase(product.unlockLimit, n)}</strong> for {product.validityDays} days: company name and the phone, email or website we have. You contact them directly, compare their quotes and arrange the rental with them.</p>
          <ProtectedForm action="/api/access/checkout" className="mt-4">
            <input type="hidden" name="event" value={event.id} />
            <button type="submit" className="btn-primary w-full" data-testid="pay-button">Continue to secure payment · {priceLabel(product)}</button>
          </ProtectedForm>
          <ul className="mt-4 space-y-1.5" data-testid="offer-assurances">
            {assurances.map((a) => <li key={a} className="flex gap-2"><CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-ok" aria-hidden="true" />{a}</li>)}
          </ul>
          <p className="mt-3 text-xs text-muted">Paid to {BRAND.legalEntity} via Stripe. This fee doesn&rsquo;t cover the rental itself and doesn&rsquo;t guarantee a booking or a reply. <Link className="underline" href={paths.accessPolicy()}>Refund rules</Link>.</p>
        </div>
      ) : (
        <div className="card p-6" data-testid="not-sellable">
          <h2 className="text-lg">We won&rsquo;t charge for this one</h2>
          <p className="mt-2 text-ink-soft">{n === 0 ? "No" : `Only ${n}`} contactable operator{n === 1 ? "" : "s"} match{n === 1 ? "es" : ""} right now, and we only sell {product.name} with at least {product.minimumMatches}. {fb.offers.length ? "Pick an alternative, or ask us to search by hand, free." : "Ask us to search by hand, free."} Questions: <a className="font-semibold underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a>.</p>
          <Link href="/connect" className="btn-ghost mt-4 w-full">Change the request</Link>
        </div>
      )}
      {sellable && product && (
        <div className="card p-6" data-testid="save-search">
          {saved ? (
            <p role="status" className="text-ink-soft" data-testid="save-search-sent">We emailed these results to the address you gave us. Your search stays saved at this page&rsquo;s address.</p>
          ) : (
            <>
              <p className="font-semibold">Not ready to decide?</p>
              <ProtectedForm action="/api/access/save-search" className="mt-3">
                <input type="hidden" name="event" value={event.id} />
                <button type="submit" className="btn-ghost w-full" data-testid="save-search-button">Email me these {n} {event.city} options</button>
              </ProtectedForm>
              <p className="mt-2 text-xs text-muted">One email with your saved search, sent to the address you gave us. No account, no charge.</p>
            </>
          )}
        </div>
      )}
    </aside>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <JsonLd nodes={[...pageGraph({ path, name: "Matching operators", description: `Independent carnival operators with ${typeLabel} equipment near ${event.city}, ${event.state}.`, type: "WebPage", crumbs }), ...offer]} />
      <Breadcrumbs items={crumbs} />
      <p className="eyebrow mt-4 sm:mt-6">{productName} · step 2 of 3</p>
      <h1 className="mt-2 text-3xl sm:text-4xl" data-testid="match-heading">
        {origin
          ? origin.offer.kind === "radius"
            ? `${n} ${typeLabel} operator${n === 1 ? "" : "s"} within ${radius} miles of ${event.city}, ${event.state}`
            : origin.offer.kind === "category"
              ? `${n} operator${n === 1 ? "" : "s"} with other ${categoryNoun(origin.offer.categoryId)} near ${event.city}, ${event.state}`
              : `${n} operator${n === 1 ? "" : "s"} with ${origin.offer.kind === "alias" ? `rides that may be a ${typeLabel}` : requirementPlural(event.rideType, event.rideClass)} near ${event.city}, ${event.state}`
          : zeroWithOffers
            ? `We didn’t find a ${typeLabel} operator within ${MATCH_RADIUS_MILES} miles of ${event.city}`
            : n === 0
              ? `No direct operator matches yet near ${event.city}, ${event.state}`
              : `${n} direct operator match${n === 1 ? "" : "es"} for your ${typeLabel} request`}
      </h1>
      <p className="mt-3 max-w-2xl text-ink-soft" data-testid="match-summary">
        {event.city}, {event.state} · {event.eventDate ?? "date not set"}. Independent companies within {radius} miles with matching rides and a phone, email or website we can give you. Each counts once, however many rides it lists. We don&rsquo;t know their calendars, so this is not availability.
      </p>
      {origin && (
        <p role="status" className="mt-4 max-w-2xl rounded-lg border border-line bg-accent-wash px-4 py-3 text-sm" data-testid="alternative-notice" data-kind={origin.offer.kind}>
          <strong>Alternative to your {asked} request, not an exact match.</strong>{" "}
          {origin.offer.kind === "related"
            ? `These operators list ${requirementPlural(event.rideType, event.rideClass)}, not ${requirementPlural(origin.requestedRideType, origin.requestedRideClass)}.`
            : origin.offer.kind === "alias"
              ? `These operators list rides under another name that may be a ${asked}. We haven't confirmed it, so ask the operator before you book.`
              : origin.offer.kind === "category"
                ? `These operators have other ${categoryNoun(origin.offer.categoryId)}; none of them is a ${asked}.`
                : `No ${asked} operator we can connect you with is within ${MATCH_RADIUS_MILES} miles, so this search reaches ${radius} miles. Check travel and delivery costs with the operator.`}{" "}
          <Link className="underline" href={paths.connectMatches(origin.eventRequestId)}>Back to your original request</Link>
        </p>
      )}
      {sp.saved === "0" && <p role="alert" className="mt-4 rounded-lg border border-pop/40 bg-pop/10 px-4 py-3 text-sm">We couldn&rsquo;t email your results just now. Your search is still saved at this page&rsquo;s address.</p>}
      {sp.manual && <p role="status" className="mt-4 rounded-lg border border-line bg-surface px-4 py-3 text-sm">Thanks. We&rsquo;ll search by hand and email you. Nothing was charged.</p>}
      {sp.cancelled && <p role="status" className="mt-4 rounded-lg border border-line bg-surface px-4 py-3 text-sm">Checkout was cancelled. Nothing was charged.</p>}
      {sp.error && <p role="alert" className="mt-4 rounded-lg border border-pop/40 bg-pop/10 px-4 py-3 text-sm">{sp.error === "not_sellable" ? "There aren't enough contactable operators for this request." : sp.error === "alternative_gone" ? "That alternative no longer has enough contactable operators. Pick another, or ask us to search by hand." : sp.error === "unavailable" ? `${productName} isn't available right now. Nothing was charged.` : sp.error === "changed" ? "The list of operators for this search changed since you opened it, so the number of contacts is different. Nothing was charged. The offer below is up to date." : "Payment couldn't be started. Nothing was charged."}</p>}

      <div className="mt-6 grid gap-6 sm:mt-8 lg:gap-10 lg:grid-cols-[1fr_360px]">
        {/* A sellable offer comes first in the page, so on a phone the price is not below every operator card. */}
        {!sellable && list}
        {side}
        {sellable && list}
        {payAgain}
      </div>
    </div>
  );
}
