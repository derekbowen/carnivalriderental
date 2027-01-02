import { AccessError, startEventRequest } from "@/lib/access/service";
import { isFlood } from "@/lib/access/flood";
import { freeDirectory } from "@/lib/access/mode";
import { openContacts } from "@/lib/access/show-contacts";
import { accessRuntime, clientIp, inBackground, parseCookie, rateLimited, refuse, respond, wantsJson } from "@/lib/access/runtime";
import { ATTRIBUTION_COOKIE, decodeAttribution, recordAttribution } from "@/lib/attribution";
import { syncEntries } from "@/lib/leads/emailit-sync";
import { knownCookie } from "@/lib/leads/gate";
import { emailTrouble } from "@/lib/leads/real-contact";
import { alertTeamOfSearch } from "@/lib/lifecycle/team-alerts";
import { paths } from "@/lib/seo/routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Fields the form can point at when an answer is refused. */
const FIELDS = "email|eventDate|city|state|zip|name|phone|stage|crowd|duration|site|permission|budget|role|timing|ready";

/**
 * The search form: save who is asking, for what and when, tell the team, add them to the Emailit audience, and open the
 * matching operators' contacts if the answers say they're ready (qualify.ts). Otherwise the search's page says what's missing.
 */
export async function POST(req: Request) {
  if (await isFlood(req)) return refuse(req, 429, "Too many requests");
  if (rateLimited(`start:${clientIp(req) ?? "anon"}`, 20, 10 * 60e3)) return refuse(req, 429, "Too many requests");
  const form = await req.formData();
  const raw = Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]));
  // The Connect form's single "What ride?" select: a ride type id, or "class:<id>" for a whole category.
  const ride = raw.ride ?? "";
  delete raw.ride;
  if (ride.startsWith("class:")) raw.rideClass ||= ride.slice("class:".length);
  else if (ride) raw.rideType ||= ride;
  try {
    // A made-up address gets no phone numbers. Said in words on the form; without JavaScript the page names the field.
    const trouble = await emailTrouble(raw.email);
    if (trouble && wantsJson(req)) return refuse(req, 422, trouble);
    if (trouble) throw new AccessError("invalid", "email: not one that takes mail");
    const rt = await accessRuntime();
    const { event, sellable } = await startEventRequest(rt.db, rt.source, raw);
    await recordAttribution(rt.db, event.id, decodeAttribution(parseCookie(req.headers.get("cookie"), ATTRIBUTION_COOKIE)));
    inBackground(() => alertTeamOfSearch(rt.db, event.id));
    inBackground(() => syncEntries(rt.db, { limit: 5 }));
    const res = sellable && event.ready && freeDirectory() ? await openContacts(req, rt, event.id) : respond(req, paths.connectMatches(event.id));
    res.headers.append("Set-Cookie", knownCookie());
    return res;
  } catch (e) {
    if (e instanceof AccessError) {
      const back = new URLSearchParams();
      for (const k of ["listing", "type", "class", "state", "city"]) if (raw[k === "type" ? "rideType" : k === "class" ? "rideClass" : k === "listing" ? "listingId" : k]) back.set(k, raw[k === "type" ? "rideType" : k === "class" ? "rideClass" : k === "listing" ? "listingId" : k]);
      const item = /^\/rentals\/([a-z0-9-]+\/[a-z0-9-]+)$/.exec(raw.sourcePath ?? "")?.[1];
      if (item) back.set("item", item);
      back.set("error", e.code);
      // Which field to fix, never what was typed in it (validation messages start with the field name).
      const field = e.code === "invalid" ? new RegExp(`^(${FIELDS})\\b`).exec(e.message)?.[1] : undefined;
      if (field) back.set("field", field);
      return respond(req, `/connect?${back}`);
    }
    console.error("[access] start failed:", (e as Error).message);
    return respond(req, "/connect?error=unavailable");
  }
}
