import { MapPinIcon, ImageOffIcon, PhoneIcon, MailIcon, GlobeIcon } from "lucide-react";
import Link from "next/link";
import type { MatchedOperator } from "@/lib/access/matching";
import type { Unlock } from "@/lib/access/service";
import { rideTypeCopy } from "@/lib/inventory/ride-type-copy";
import { paths } from "@/lib/seo/routes";

/** One matched operator: anonymous until the search's contacts are opened. Contact fields render only from the saved snapshot. */
const websiteHost = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Website";
  }
};

const listOf = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

export function OperatorMatch({ op, unlock, passId, usable, remaining, reported }: { op: MatchedOperator; unlock?: Unlock | null; passId?: string; usable?: boolean; remaining?: number; reported?: boolean }) {
  const c = unlock?.contact ?? null;
  return (
    <li id={`op-${op.operatorId}`} data-testid="operator-match" data-unlocked={c ? "1" : "0"} className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">{op.label}</p>
          <h3 className="mt-1 text-xl">{c ? c.companyName ?? "Operator" : `${op.listings.some((l) => l.id.includes("/")) ? "Rental company" : "Carnival operator"}${op.homeState ? ` based in ${op.homeState}` : ""}`}</h3>
          <p className="mt-1 flex items-center gap-1 text-sm text-ink-soft"><MapPinIcon className="h-4 w-4" aria-hidden="true" />{op.stateOnly ? `Somewhere in ${op.homeState}, ask how far they travel` : `~${op.miles.toLocaleString("en-US")} mi from your event`}{op.servesState ? " · serves your state" : ""}{c?.hqCity ? ` · ${c.hqCity}${c.hqState ? `, ${c.hqState}` : ""}` : ""}</p>
          {op.asked && <p className="mt-1 text-sm font-semibold" data-testid="asked-item">Lists the one you picked: {op.asked}</p>}
          {!c && !!op.channels?.length && <p className="mt-1 flex items-center gap-1 text-sm text-ink-soft" data-testid="contact-kinds"><PhoneIcon className="h-4 w-4" aria-hidden="true" />We have their {listOf(op.channels)}</p>}
        </div>
      </div>

      <ul className="mt-4 flex gap-3 overflow-x-auto">
        {op.listings.filter((l) => l.id.includes("/")).map((l) => (
          <li key={l.id}><Link href={paths.rental(l.id)} className="inline-block rounded-full border border-line-strong px-3 py-1.5 text-sm font-medium hover:border-ink">Lists {l.title}</Link></li>
        ))}
        {op.listings.filter((l) => !l.id.includes("/")).map((l) => (
          <li key={l.id} className="w-36 shrink-0">
            <Link href={paths.rideListing(l.id)} className="block">
              {l.thumb || l.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={l.thumb ?? l.photo!} alt={l.title} className="aspect-[4/3] w-full rounded-lg object-cover" loading="lazy" />
              ) : (
                <div className="flex aspect-[4/3] w-full items-center justify-center rounded-lg bg-placeholder text-muted"><ImageOffIcon className="h-5 w-5" aria-hidden="true" /></div>
              )}
              <p className="mt-1 truncate text-xs font-medium">{l.title}</p>
              {l.rideType && <p className="truncate text-[11px] text-muted">{rideTypeCopy(l.rideType, l.rideType).label}</p>}
            </Link>
          </li>
        ))}
      </ul>

      {c ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-3" data-testid="revealed-contact">
          {c.phone && <a className="btn-dark justify-center" href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}><PhoneIcon className="h-4 w-4" aria-hidden="true" /> {c.phone}</a>}
          {/* The address itself is the purchased contact: show it (a bare "Email" button is useless without a mail client). */}
          {c.email && <a className="btn-dark justify-center break-all" href={`mailto:${c.email}`}><MailIcon className="h-4 w-4 shrink-0" aria-hidden="true" /> {c.email}</a>}
          {c.website && <a className="btn-dark justify-center break-all" href={c.website} target="_blank" rel="noopener noreferrer"><GlobeIcon className="h-4 w-4 shrink-0" aria-hidden="true" /> {websiteHost(c.website)}</a>}
          {c.contactName && <p className="text-sm text-ink-soft sm:col-span-3">Ask for {c.contactName}.</p>}
          <p className="text-xs text-muted sm:col-span-3">Agree price, date, delivery, crew, insurance and payment directly with this operator.</p>
          {passId && (
            reported || unlock?.reportedDeadAt ? (
              <p className="text-xs text-muted sm:col-span-3">Thanks for telling us. We&rsquo;ll check this contact.</p>
            ) : (
              <form method="post" action={`/api/pass/${passId}/report`} className="sm:col-span-3">
                <input type="hidden" name="operator" value={op.operatorId} />
                <button type="submit" className="text-xs text-muted underline">This contact didn&rsquo;t work</button>
              </form>
            )
          )}
        </div>
      ) : passId ? (
        <form method="post" action={`/api/pass/${passId}/unlock`} className="mt-4">
          <input type="hidden" name="operator" value={op.operatorId} />
          <button type="submit" className="btn-primary" disabled={!usable || (remaining ?? 0) <= 0}>Show contact</button>
        </form>
      ) : null}
    </li>
  );
}
