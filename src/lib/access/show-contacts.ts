/**
 * The one step that opens contacts in the free directory, shared by the form, the alternatives, the saved-search
 * page and the chat: open them, remember the browser, email the link, go to the contacts page.
 */
import { paths } from "../seo/routes";
import { AccessError, sendContactsEmail, showContacts } from "./service";
import { clientIp, grantPassCookie, inBackground, parseCookie, passCookieName, rateLimitsOff, respond, type AccessRuntime } from "./runtime";
import { ipHash, sessionSecret } from "./session";

export async function openContacts(req: Request, rt: Pick<AccessRuntime, "db" | "source" | "siteUrl">, eventRequestId: string): Promise<Response> {
  try {
    const { pass, created } = await showContacts(rt.db, rt.source, eventRequestId, { ipHash: ipHash(clientIp(req), sessionSecret()), userAgent: req.headers.get("user-agent") }, rateLimitsOff() ? { limits: null } : {});
    if (created) inBackground(() => sendContactsEmail(rt.db, pass.id, rt.siteUrl));
    return respond(req, paths.pass(pass.id), { "Set-Cookie": grantPassCookie(parseCookie(req.headers.get("cookie"), passCookieName), pass.id) });
  } catch (e) {
    // Not ready, nobody to show, or too many today: the saved search's own page explains it and offers the next step.
    if (e instanceof AccessError) return respond(req, `${paths.connectMatches(eventRequestId)}${e.code === "not_sellable" || e.code === "not_ready" ? "" : `?error=${e.code}`}`);
    throw e;
  }
}
