import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { accessDb } from "@/lib/access/db";
import { ContactInputError, loadDirectory, saveContactByHand } from "@/lib/access/directory";
import { checkInternalAuth } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The refusal for a request that may not write contacts, else null. */
function refused(req: Request) {
  // Defence in depth: middleware already enforces this.
  if (checkInternalAuth(req.headers.get("authorization")) !== "ok") return json({ ok: false, error: "unauthorized" }, 401);
  // A JSON body from another site needs a CORS preflight, which this route never grants.
  if (!(req.headers.get("content-type") ?? "").startsWith("application/json")) return json({ ok: false, error: "Send the contacts as JSON." }, 415);
  return null;
}

/** Add or complete one operator typed in on the console (locked data). Never echoes or logs a contact. */
export async function PUT(req: Request) {
  const no = refused(req);
  if (no) return no;
  try {
    await saveContactByHand(await accessDb(), await req.json());
    return json({ ok: true });
  } catch (e) {
    if (e instanceof ContactInputError) return json({ ok: false, error: e.message }, 400);
    if (e instanceof SyntaxError) return json({ ok: false, error: "The form could not be read. Nothing was saved." }, 400);
    console.error("[access] operator contact save failed:", (e as Error).message);
    return json({ ok: false, error: "The contact could not be saved. Nothing was changed." }, 500);
  }
}

/** Load an operator directory file (locked data) from the console. Never echoes or logs a contact. */
export async function POST(req: Request) {
  const no = refused(req);
  if (no) return no;
  try {
    const { saved } = await loadDirectory(await accessDb(), await req.json(), "console upload");
    return json({ ok: true, saved });
  } catch (e) {
    if (e instanceof ZodError || e instanceof SyntaxError) return json({ ok: false, error: "This isn't an operator contacts file, or a row in it is not valid. Nothing was saved." }, 400);
    console.error("[access] operator directory load failed:", (e as Error).message);
    return json({ ok: false, error: "The contacts could not be saved. Nothing was changed." }, 500);
  }
}
