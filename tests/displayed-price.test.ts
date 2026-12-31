import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

/** 2026-12-30: with checkout closed, public pages kept showing the built-in price after it changed in the database. */
describe("the price on public pages", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("follows the database also while checkout is closed", async () => {
    vi.resetModules();
    vi.stubEnv("APP_ENV", "development");
    vi.stubEnv("DATABASE_PATH", path.join(fs.mkdtempSync(path.join(os.tmpdir(), "price-")), "ledger.sqlite"));
    vi.stubEnv("STRIPE_SECRET_KEY", "not-a-key"); // checkout closed
    const { accessDb } = await import("@/lib/access/db");
    const { activeProducts } = await import("@/lib/access/config");
    const { accessAvailability, accessProductsForDisplay } = await import("@/lib/access/runtime");
    const db = await accessDb();
    await activeProducts(db);
    await db.query(`UPDATE access_products SET price_cents = 2550 WHERE slug = 'event-access'`);
    expect(accessAvailability().enabled).toBe(false);
    expect((await accessProductsForDisplay()).standard?.priceCents).toBe(2550);
  });

  it("no page that reads it is stored forever", () => {
    for (const f of fs.readdirSync("src/app", { recursive: true }) as string[]) {
      if (!f.endsWith("page.tsx")) continue;
      const source = fs.readFileSync(path.join("src/app", f), "utf8");
      if (/accessProductsForDisplay|PricingNotice/.test(source)) expect(source, f).toMatch(/export const (revalidate|dynamic)|searchParams/);
    }
  });
});
