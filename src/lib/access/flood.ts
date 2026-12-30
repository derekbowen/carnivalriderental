import { cloudflare } from "../cloudflare";
import { clientIp, rateLimitsOff } from "./runtime";

/**
 * Too many posts from one visitor in a minute, counted by Cloudflare for all copies of the site in one
 * location (wrangler.jsonc, FORM_LIMITER). rateLimited() counts inside one copy only, so it alone would let a
 * script through. Fails open with a log: a limiter outage never blocks a paying customer.
 */
export async function isFlood(req: Request): Promise<boolean> {
  const limiter = cloudflare()?.env.FORM_LIMITER;
  if (!limiter || rateLimitsOff()) return false;
  try {
    return !(await limiter.limit({ key: `${new URL(req.url).pathname}:${clientIp(req) ?? "anon"}` })).success;
  } catch (e) {
    console.error("[access] form limiter failed, request allowed:", (e as Error).message);
    return false;
  }
}
