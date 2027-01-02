import { NextResponse } from "next/server";
import { accessDb } from "@/lib/access/db";
import { isFlood } from "@/lib/access/flood";
import { knownCookie } from "@/lib/leads/gate";
import { OperatorApplications, submitOperatorApplication } from "@/lib/operators/applications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (await isFlood(req)) return NextResponse.json({ ok: false, error: "too_many_requests" }, { status: 429 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }
  try {
    const r = await submitOperatorApplication(body, new OperatorApplications(await accessDb()));
    return NextResponse.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store", ...(r.status === 201 ? { "Set-Cookie": knownCookie() } : {}) } });
  } catch (e) {
    // e.g. the ledger could not be reached. Never report success.
    console.error("[operators] application not saved:", (e as Error).message);
    return NextResponse.json({ ok: false, error: "unavailable" }, { status: 503 });
  }
}
