import { accessDb, accessStorageMode } from "@/lib/access/db";
import { scanJobs } from "@/lib/jobs/feed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** The daily look at the government's job orders (jobs/feed.ts). cloudflare/worker.ts asks every ten minutes. */
async function handle(req: Request) {
  const token = process.env.LIFECYCLE_RUN_TOKEN || process.env.CRON_SECRET;
  if (token ? req.headers.get("authorization") !== `Bearer ${token}` : (process.env.APP_ENV || "development") !== "development") return Response.json({ error: "unauthorized" }, { status: 401 });
  if (accessStorageMode().kind === "disabled") return Response.json({ ran: false, reason: "no database" }, { status: 503 });
  try {
    return Response.json(await scanJobs(await accessDb()), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[jobs] scan failed:", (e as Error).message);
    return Response.json({ ran: false, reason: "error" }, { status: 500 });
  }
}
export const GET = handle;
export const POST = handle;
