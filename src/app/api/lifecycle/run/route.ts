import { accessDb } from "@/lib/access/db";
import { accessAvailability } from "@/lib/access/runtime";
import { runLifecycle } from "@/lib/lifecycle/engine";
import { lifecycleDeps } from "@/lib/lifecycle/runtime";
import { syncEntries } from "@/lib/leads/emailit-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Scheduled lifecycle pass: cloudflare/worker.ts calls it on the schedule in wrangler.jsonc (docs/EMAIL.md). It
 * only sends what the rules make due, once per logical email, and a run lock skips calls less than
 * 4 minutes apart, so an extra call can't send anything earlier or twice. LIFECYCLE_RUN_TOKEN or CRON_SECRET, when set, is required as
 * a bearer token (the worker sends CRON_SECRET).
 */
async function handle(req: Request) {
  const token = process.env.LIFECYCLE_RUN_TOKEN || process.env.CRON_SECRET;
  if (token && req.headers.get("authorization") !== `Bearer ${token}`) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!accessAvailability().enabled) return Response.json({ ran: false, reason: "access unavailable" }, { status: 503 });
  try {
    const db = await accessDb();
    const summary = await runLifecycle(db, lifecycleDeps());
    // Form entries that couldn't be added to Emailit when they came in.
    const contacts = summary.ran ? await syncEntries(db) : null;
    return Response.json({ ...summary, contacts }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[lifecycle] run failed:", (e as Error).message);
    return Response.json({ ran: false, reason: "error" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
