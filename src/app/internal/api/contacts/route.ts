import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { accessDb } from "@/lib/access/db";
import { loadDirectory } from "@/lib/access/directory";
import { checkInternalAuth } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Load an operator directory file (locked data) from the console. Never echoes or logs a contact. */
export async function POST(req: Request) {
  // Defence in depth: middleware already enforces this.
  if (checkInternalAuth(req.headers.get("authorization")) !== "ok") return json({ ok: false, error: "unauthorized" }, 401);
  // A JSON body from another site needs a CORS preflight, which this route never grants.
  if (!(req.headers.get("content-type") ?? "").startsWith("application/json")) return json({ ok: false, error: "Send the file as JSON." }, 415);
  try {
    const { saved } = await loadDirectory(await accessDb(), await req.json(), "console upload");
    return json({ ok: true, saved });
  } catch (e) {
    if (e instanceof ZodError || e instanceof SyntaxError) return json({ ok: false, error: "This isn't an operator contacts file, or a row in it is not valid. Nothing was saved." }, 400);
    console.error("[access] operator directory load failed:", (e as Error).message);
    return json({ ok: false, error: "The contacts could not be saved. Nothing was changed." }, 500);
  }
}
