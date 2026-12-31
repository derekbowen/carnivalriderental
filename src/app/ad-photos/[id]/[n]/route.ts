import { accessDb } from "@/lib/access/db";
import { isAdId, ownAd, whoIs } from "@/lib/sale/own";
import { readPhoto } from "@/lib/sale/photos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const no = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

/** A photo of an ad placed with us: for everyone while the ad is up, before that only with the ad's key. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  if (!isAdId(id) || !/^[1-9]$/.test(n)) return no();
  const key = new URL(req.url).searchParams.get("key");
  try {
    const ad = await ownAd(await accessDb(), id);
    const open = ad?.status === "up";
    if (!ad || Number(n) > ad.photos || (!open && !(key && whoIs(id, key)))) return no();
    const jpeg = await readPhoto(id, Number(n));
    if (!jpeg) return no();
    return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": open && !key ? "public, max-age=3600" : "private, no-store" } });
  } catch (e) {
    console.error("[sale] ad photo failed:", (e as Error).message);
    return no();
  }
}
