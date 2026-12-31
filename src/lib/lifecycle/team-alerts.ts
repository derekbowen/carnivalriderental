/**
 * "Someone just searched" email to the team, so a lead can be answered while it is fresh. The
 * customer's own request details only (what /internal/leads shows), never operator data. Sent after
 * the response, best effort: a search never waits for it or fails with it.
 *
 * Kept quiet on purpose: our own test addresses never alert, one customer alerts at most once a day
 * however many rides they try (and once more when their answers change from not ready to ready), and past MAX_PER_DAY searches the leads page is the place to look.
 */
import { searchAlertEmail, sendNow, teamAddress } from "../access/email";
import type { AccessDb } from "../access/db";
import { requirementNoun } from "../access/fallback";
import { freeDirectory } from "../access/mode";
import { answerRows } from "../access/qualify";
import { getEventRequest, priceLabel, quoteForEvent } from "../access/service";
import { siteUrl } from "../config";
import { CONCIERGE_SOURCE_PATH } from "./events";
import { isTeamAddress } from "./leads";

const MAX_PER_DAY = 100;

export async function alertTeamOfSearch(db: AccessDb, eventRequestId: string, opts: { send?: typeof sendNow; now?: Date } = {}): Promise<{ sent: boolean; reason?: string }> {
  const event = await getEventRequest(db, eventRequestId);
  if (!event) return { sent: false, reason: "unknown request" };
  if (isTeamAddress(event.email)) return { sent: false, reason: "team address" };
  const since = new Date((opts.now ?? new Date()).getTime() - 864e5).toISOString();
  const recent = await db.query(`SELECT email, ready FROM access_event_requests WHERE created_at >= ? AND id <> ?`, [since, event.id]);
  if (recent.some((r) => String(r.email) === event.email && (event.ready !== true || Number(r.ready) === 1))) return { sent: false, reason: "already alerted today" };
  if (recent.length >= MAX_PER_DAY) return { sent: false, reason: "daily limit" };
  const quote = await quoteForEvent(db, event);
  const content = searchAlertEmail({
    ride: requirementNoun(event.rideType, event.rideClass),
    city: event.city,
    state: event.state,
    eventDate: event.eventDate,
    customerEmail: event.email,
    matched: event.matchedOperators,
    person: event.person,
    answers: event.answers ? answerRows(event.answers) : [],
    ready: event.ready,
    offer: freeDirectory() && event.ready !== true ? "No contacts: they have questions to settle first." : quote.sellable && quote.product ? (freeDirectory() ? `The contact details of ${event.matchedOperators === 1 ? "that operator" : `all ${event.matchedOperators} operators`}` : `${quote.product.name}, ${priceLabel(quote.product)}`) : null,
    via: event.sourcePath === CONCIERGE_SOURCE_PATH ? "chat" : "web",
    leadsUrl: `${siteUrl()}/internal/leads`,
  });
  return { sent: (await (opts.send ?? sendNow)(teamAddress(), content, `team-search:${event.id}`)).sent };
}
