import { AccessError, startEventRequest } from "@/lib/access/service";
import { isBotRequest } from "@/lib/access/bot";
import { accessRuntime, clientIp, inBackground, parseCookie, rateLimited, refuse, respond } from "@/lib/access/runtime";
import { ATTRIBUTION_COOKIE, decodeAttribution, recordAttribution } from "@/lib/attribution";
import { alertTeamOfSearch } from "@/lib/lifecycle/team-alerts";
import { paths } from "@/lib/seo/routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Step 1: save the event, count contactable operators, show the result before any payment. */
export async function POST(req: Request) {
  if (await isBotRequest()) return refuse(req, 403, "Request blocked");
  if (rateLimited(`start:${clientIp(req) ?? "anon"}`, 20, 10 * 60e3)) return refuse(req, 429, "Too many requests");
  const form = await req.formData();
  const raw = Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]));
  // The Connect form's single "What ride?" select: a ride type id, or "class:<id>" for a whole category.
  const ride = raw.ride ?? "";
  delete raw.ride;
  if (ride.startsWith("class:")) raw.rideClass ||= ride.slice("class:".length);
  else if (ride) raw.rideType ||= ride;
  try {
    const rt = await accessRuntime();
    const { event } = await startEventRequest(rt.db, rt.source, raw);
    await recordAttribution(rt.db, event.id, decodeAttribution(parseCookie(req.headers.get("cookie"), ATTRIBUTION_COOKIE)));
    inBackground(() => alertTeamOfSearch(rt.db, event.id));
    return respond(req, paths.connectMatches(event.id));
  } catch (e) {
    if (e instanceof AccessError) {
      const back = new URLSearchParams();
      for (const k of ["listing", "type", "class", "state", "city"]) if (raw[k === "type" ? "rideType" : k === "class" ? "rideClass" : k === "listing" ? "listingId" : k]) back.set(k, raw[k === "type" ? "rideType" : k === "class" ? "rideClass" : k === "listing" ? "listingId" : k]);
      back.set("error", e.code);
      // Which field to fix, never what was typed in it (validation messages start with the field name).
      const field = e.code === "invalid" ? /^(email|eventDate|city|state)\b/.exec(e.message)?.[1] : undefined;
      if (field) back.set("field", field);
      return respond(req, `/connect?${back}`);
    }
    console.error("[access] start failed:", (e as Error).message);
    return respond(req, "/connect?error=unavailable");
  }
}
