/**
 * What Cloudflare Workers gives a request (docs/CLOUDFLARE.md): its bindings and its execution context.
 * Null everywhere else (local Node, tests, `next build`), so callers keep a plain path.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface CloudflareBindings {
  /** Pooled connection to the ledger database; the password lives in Cloudflare, not in the site. */
  HYPERDRIVE?: { connectionString: string };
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
