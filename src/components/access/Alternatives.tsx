import { ProtectedForm } from "@/components/access/ProtectedForm";
import { categoryNoun, requirementNoun, requirementPlural, type FallbackOffer } from "@/lib/access/fallback";
import { rideTypeFor } from "@/lib/inventory";
import { rideTypeCopy } from "@/lib/inventory/ride-type-copy";

const plural = (rideType: string) => rideTypeCopy(rideType, rideTypeFor(rideType)?.name ?? rideType).many;
const ops = (n: number) => `${n} operator${n === 1 ? "" : "s"}`;

/** One sentence per offer, explicit that it is an alternative and not the ride that was asked for. */
export function offerSentence(o: FallbackOffer, requested: string, requestedPlural: string): string {
  switch (o.kind) {
    case "related":
      return `${ops(o.operators)} with ${plural(o.rideType!)} nearby, including options as close as ${o.nearestMiles} miles away. These are ${plural(o.rideType!)}, not ${requestedPlural}.`;
    case "alias":
      return `${ops(o.operators)} listing rides under another name that may be a ${requested}, as close as ${o.nearestMiles} miles away. We haven't confirmed they are ${requestedPlural}.`;
    case "category":
      return `${ops(o.operators)} with other ${categoryNoun(o.categoryId)} nearby, as close as ${o.nearestMiles} miles away. None of them is a ${requested}.`;
    case "radius":
      return `${ops(o.operators)} with a ${requested} within ${o.radiusMiles} miles, the nearest ${o.nearestMiles} miles away. That's beyond our usual search, so check travel and delivery costs with the operator.`;
  }
}

function offerButton(o: FallbackOffer, requested: string): string {
  switch (o.kind) {
    case "related":
      return `See the ${o.operators} nearby ${rideTypeCopy(o.rideType!, rideTypeFor(o.rideType!)?.name ?? o.rideType!).one} options`;
    case "alias":
      return `See ${ops(o.operators)} with similar-named rides`;
    case "category":
      return `See ${ops(o.operators)} with other ${categoryNoun(o.categoryId)}`;
    case "radius":
      return `Expand the search to ${o.radiusMiles} miles (${ops(o.operators)})`;
  }
}

/**
 * What to try when a search found nobody, or only one or two operators (src/lib/access/fallback.ts): similar
 * rides or a wider area, then the search by hand. Each button is a new free search that opens its contacts.
 * `more` is the wording for a page that already lists some operators.
 */
export function Alternatives({ eventId, city, rideType, rideClass, offers, manualRequested, more = false }: { eventId: string; city: string; rideType: string | null; rideClass: string | null; offers: FallbackOffer[]; manualRequested: boolean; more?: boolean }) {
  const requested = requirementNoun(rideType, rideClass);
  const requestedPlural = requirementPlural(rideType, rideClass);
  return (
    <div className="card p-6" data-testid="alternatives">
      <h2 className="text-xl">{more ? "Want more to call?" : offers.length ? "These come close" : "Let us look for you"}</h2>
      {!offers.length && !more && <p className="mt-2 text-ink-soft">We don&rsquo;t have a way to reach a {requested} operator near {city} yet, and nothing similar is close by either.</p>}
      <ul className="mt-4 space-y-4">
        {offers.map((o, i) => (
          <li key={`${o.kind}-${o.rideType ?? o.categoryId ?? ""}-${o.radiusMiles}`}>
            <p className="text-ink-soft">{offerSentence(o, requested, requestedPlural)}</p>
            <ProtectedForm action="/api/access/alternative" className="mt-2">
              <input type="hidden" name="event" value={eventId} />
              <input type="hidden" name="offer" value={i} />
              <button type="submit" className="btn-ghost w-full justify-between text-left" data-testid={`alternative-${o.kind}`}>
                <span>{offerButton(o, requested)}</span>
              </button>
            </ProtectedForm>
          </li>
        ))}
        <li>{manual(eventId, requested, city, manualRequested)}</li>
      </ul>
    </div>
  );
}

function manual(eventId: string, requested: string, city: string, requestedAlready: boolean) {
  if (requestedAlready) {
    return (
      <p role="status" className="rounded-lg bg-accent-wash px-4 py-3 text-sm" data-testid="manual-requested">
        We&rsquo;re on it: we&rsquo;ll look by hand for a {requested} near {city} and email you.
      </p>
    );
  }
  return (
    <>
      <ProtectedForm action="/api/access/manual-search">
        <input type="hidden" name="event" value={eventId} />
        <button type="submit" className="btn-ghost w-full text-left" data-testid="manual-search">
          Have us search by hand for a {requested}
        </button>
      </ProtectedForm>
      <p className="mt-1 text-xs text-muted">We ask around and email you what we find. Free.</p>
    </>
  );
}
