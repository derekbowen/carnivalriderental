import { isFlood } from "@/lib/access/flood";
import { accessRuntime, clientIp, rateLimited, refuse, respond } from "@/lib/access/runtime";
import { openContacts } from "@/lib/access/show-contacts";
import { paths } from "@/lib/seo/routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** "Show the contacts" on a saved search (free directory): opens every matching operator. */
export async function POST(req: Request) {
  if (await isFlood(req)) return refuse(req, 429, "Too many requests");
  if (rateLimited(`contacts:${clientIp(req) ?? "anon"}`, 20, 10 * 60e3)) return refuse(req, 429, "Too many requests");
  const eventRequestId = String((await req.formData()).get("event") ?? "");
  if (!/^[0-9a-f-]{36}$/.test(eventRequestId)) return refuse(req, 400, "Bad request");
  try {
    return await openContacts(req, await accessRuntime(), eventRequestId);
  } catch (e) {
    console.error("[access] contacts failed:", (e as Error).message);
    return respond(req, `${paths.connectMatches(eventRequestId)}?error=unavailable`);
  }
}
