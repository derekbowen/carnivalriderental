/**
 * What Cloudflare Workers gives a request (docs/CLOUDFLARE.md): its bindings and its execution context.
 * Null everywhere else (local Node, tests, `next build`), so callers keep a plain path.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface CloudflareBindings {
  /** Pooled connection to the ledger database; the password lives in Cloudflare, not in the site. */
  HYPERDRIVE?: { connectionString: string };
  /** Photos of the ads people place with us (lib/sale/photos.ts). */
  AD_PHOTOS?: { get(key: string, type: "arrayBuffer"): Promise<ArrayBuffer | null>; put(key: string, value: ArrayBuffer | Uint8Array): Promise<void>; delete(key: string): Promise<void> };
  /** Party rental items (lib/party/store.ts); written by scripts/party-items.ts, only read here. */
  PARTY_ITEMS?: { get(key: string, opts: { type: "json"; cacheTtl?: number }): Promise<unknown> };
  /** Form posts per visitor per minute (wrangler.jsonc). */
  FORM_LIMITER?: { limit(input: { key: string }): Promise<{ success: boolean }> };
}

export function cloudflare(): { env: CloudflareBindings; ctx: object } | null {
  try {
    const { env, ctx } = getCloudflareContext();
    return { env: env as unknown as CloudflareBindings, ctx };
  } catch {
    return null;
  }
}
