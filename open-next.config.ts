import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";

// Rendered pages are kept in Workers KV (and in each Cloudflare location) and refreshed in the background after their
// `revalidate` time, one refresh per page at a time. KV can serve the old copy for about a minute after a refresh,
// which is fine for public pages; nothing private is ever stored. No tag cache: the site never revalidates on demand.
export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(kvIncrementalCache, { mode: "long-lived" }),
  queue: doQueue,
  enableCacheInterception: true,
});
