import { accessDb } from "@/lib/access/db";
import { buyersCsv, rentersCsv } from "@/lib/leads/demand";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Downloads for the demand page: everyone who filled in a form, as a spreadsheet. Behind the console login (middleware). */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const days = Math.min(3650, Math.max(1, Number(q.get("days")) || 90));
  const what = q.get("what") === "buyers" ? "buyers" : "renters";
  const body = what === "buyers" ? await buyersCsv(await accessDb(), days) : await rentersCsv(await accessDb(), days);
  return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${what}-last-${days}-days.csv"`, "Cache-Control": "private, no-store" } });
}
