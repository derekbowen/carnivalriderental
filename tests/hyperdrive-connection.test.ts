import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Hyperdrive refuses TLS and everything else must use it. On the first Cloudflare release the site guessed from the
 * host name, guessed wrong, and could not reach the ledger ("The server does not support SSL connections").
 */
const state = vi.hoisted(() => ({ pools: [] as { connectionString: string; ssl?: unknown }[], context: null as unknown }));
vi.mock("pg", () => ({
  Pool: class {
    constructor(o: { connectionString: string; ssl?: unknown }) { state.pools.push(o); }
    on() {}
    async connect() { return { query: async () => ({ rows: [] }), release() {} }; }
    async query() { return { rows: [] }; }
  },
}));
vi.mock("@/lib/cloudflare", () => ({ cloudflare: () => state.context }));

describe("database connection", () => {
  beforeEach(() => { state.pools = []; state.context = null; vi.resetModules(); });
  afterEach(() => vi.unstubAllEnvs());
  const open = async () => { await (await import("@/lib/access/db")).accessDb(); return state.pools.at(-1)!; };

  it.each(["abc123.hyperdrive.local", "10.1.2.3", "some-name-cloudflare-picks.example"])("Hyperdrive at %s: no TLS", async (host) => {
    vi.stubEnv("ACCESS_DATABASE_URL", "");
    state.context = { env: { HYPERDRIVE: { connectionString: `postgresql://u:p@${host}:5432/db` } }, ctx: {} };
    expect((await open()).ssl).toBeUndefined();
  });

  it("a database addressed directly over the internet: TLS, also on Cloudflare", async () => {
    vi.stubEnv("ACCESS_DATABASE_URL", "postgresql://u:p@db.example.com:5432/db");
    expect((await open()).ssl).toBeTruthy();
    state.context = { env: { HYPERDRIVE: { connectionString: "postgresql://u:p@x.hyperdrive.local:5432/db" } }, ctx: {} };
    vi.resetModules();
    expect((await open()).ssl).toBeTruthy();
  });
});
