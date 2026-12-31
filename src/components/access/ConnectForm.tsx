import { QualifyForm } from "@/components/access/QualifyForm";
import { RIDE_CLASSES } from "@/lib/catalog/operator-search";
import { RIDE_TYPES, rideTypeFor } from "@/lib/inventory";
import { partyLabel, PARTY_TYPES } from "@/lib/party";
import { rideTypeCopy } from "@/lib/inventory/ride-type-copy";
import { US_STATES } from "@/lib/taxonomy";

/** "Kiddie ride" → "kiddie ride", "Spectacular" → "spectacular ride", for "Any …" options. */
const classNoun = (label: string) => (/(ride|coaster|attraction|walk-through)$/i.test(label) ? label : `${label} ride`).toLowerCase();

export interface ConnectPrefill {
  listingId?: string | null;
  rideType?: string | null;
  rideClass?: string | null;
  state?: string | null;
  city?: string | null;
  /** City or state came from the visitor's approximate IP location, not the page: say so, so they check it. */
  locationGuess?: boolean;
  eventType?: string | null;
  sourcePath?: string | null;
}

/** The search form's data, picked on the server: the ride inventory never travels to the browser. */
export function ConnectForm({ prefill, rideLabel, today, error, errorField }: { prefill: ConnectPrefill; rideLabel?: string | null; today: string; error?: string | null; errorField?: string | null }) {
  const locked = prefill.listingId || prefill.rideType ? { listingId: prefill.listingId ?? null, rideType: prefill.rideType ?? null, rideClass: prefill.rideClass ?? null, label: rideLabel ?? "" } : null;
  return (
    <QualifyForm
      locked={locked}
      classOptions={RIDE_CLASSES.map((c) => ({ value: `class:${c.id}`, label: `Any ${classNoun(c.label)}` }))}
      typeOptions={RIDE_TYPES.map((t) => ({ value: t.id, label: rideTypeCopy(t.id, t.name).label }))}
      partyOptions={PARTY_TYPES.filter((t) => !rideTypeFor(t.id)).map((t) => ({ value: t.id, label: partyLabel(t.id) }))}
      states={US_STATES.map((s) => ({ abbr: s.abbr.toUpperCase(), name: s.name }))}
      prefill={{ ride: prefill.rideClass ? `class:${prefill.rideClass}` : "", city: prefill.city ?? "", state: prefill.state?.toUpperCase() ?? "", locationGuess: !!prefill.locationGuess, eventType: prefill.eventType ?? "", sourcePath: prefill.sourcePath ?? "" }}
      today={today}
      error={error ?? null}
      errorField={errorField ?? null}
    />
  );
}
