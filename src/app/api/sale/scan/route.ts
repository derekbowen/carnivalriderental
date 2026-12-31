import { accessDb, accessStorageMode } from "@/lib/access/db";
import { expireAds } from "@/lib/sale/own";
import { scanSource, SOURCES } from "@/lib/sale/scan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;
/** A new source isn't started after this long; it is due again at the next call, ten minutes later. */
const ENOUGH_MS = 60_000;

/**
 * The daily scan of the for-sale ads. cloudflare/worker.ts asks every ten minutes; each source decides whether it is
 * due (sale/scan.ts). CRON_SECRET, when set, is required as a bearer token.
 */
async function handle(req: Request) {
  const token = process.env.LIFECYCLE_RUN_TOKEN || process.env.CRON_SECRET;
  if (token ? req.headers.get("authorization") !== `Bearer ${token}` : (process.env.APP_ENV || "development") !== "development") return Response.json({ error: "unauthorized" }, { status: 401 });
  if (accessStorageMode().kind === "disabled") return Response.json({ ran: false, reason: "no database" }, { status: 503 });
  try {
    const db = await accessDb();
    const out: Record<string, unknown> = {};
    const began = Date.now();
    for (const s of SOURCES) out[s.id] = Date.now() - began > ENOUGH_MS ? { ran: false } : await scanSource(db, s);
    out.expired = await expireAds(db);
    return Response.json(out, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[sale] scan failed:", (e as Error).message);
    return Response.json({ ran: false, reason: "error" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
