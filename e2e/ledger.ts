import { DatabaseSync } from "node:sqlite";
import { Client } from "pg";

/** Set for playwright.cloudflare.config.ts: the same specs against the Cloudflare build and a Postgres ledger. */
export const ON_CLOUDFLARE = Boolean(process.env.E2E_POSTGRES_URL);
/** Why some specs are Node only: the harness catalog and the old request queue are local files. */
export const NEEDS_LOCAL_FILES = "reads a local file, which a Cloudflare Worker does not have";

/** One statement on the ledger the server under test uses. `?` placeholders. */
export async function ledger<T = Record<string, unknown>>(sql: string, params: string[] = []): Promise<T[]> {
  if (!ON_CLOUDFLARE) {
    const db = new DatabaseSync("data/e2e.sqlite");
    try {
      return db.prepare(sql).all(...params).map((row) => ({ ...row })) as T[];
    } finally {
      db.close();
    }
  }
  const client = new Client({ connectionString: process.env.E2E_POSTGRES_URL });
  await client.connect();
  try {
    let i = 0;
    return (await client.query(sql.replace(/\?/g, () => `$${++i}`), params)).rows as T[];
  } finally {
    await client.end();
  }
}
