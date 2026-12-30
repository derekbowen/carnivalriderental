/**
 * The browser tests against the Cloudflare build, in Cloudflare's own runtime, with a Postgres ledger
 * (docs/CLOUDFLARE.md): `npm run test:e2e:cloudflare`, with E2E_POSTGRES_URL naming a throwaway database
 * that `npm run access:migrate -- --concierge` has prepared.
 */
import fs from "node:fs";
import { defineConfig } from "@playwright/test";
import ts from "typescript";
import base, { E2E_ENV } from "./playwright.config";

const database = process.env.E2E_POSTGRES_URL;
if (!database || !/@(localhost|127\.0\.0\.1)[:/]/.test(database)) throw new Error("Set E2E_POSTGRES_URL to a throwaway Postgres on this machine.");

// The live settings with the test values on top, so the bindings under test are the real ones. Without the domain:
// a preview would otherwise pretend to be on it.
const live = ts.parseConfigFileTextToJson("wrangler.jsonc", fs.readFileSync("wrangler.jsonc", "utf8")).config;
const vars = { ...live.vars, SITE_URL: "http://localhost:3000", EMAIL_MODE: "test", CRON_SECRET: "e2e-cron-secret", ...E2E_ENV };
const hyperdrive = [{ binding: "HYPERDRIVE", id: "0".repeat(32), localConnectionString: database }];
fs.writeFileSync("wrangler.e2e.jsonc", JSON.stringify({ ...live, vars, hyperdrive, routes: undefined }, null, 2));

export default defineConfig({
  ...base,
  webServer: {
    command: "npx opennextjs-cloudflare preview --config wrangler.e2e.jsonc -- --port 3100",
    url: "http://localhost:3100/robots.txt",
    reuseExistingServer: false,
    timeout: 120_000,
    stdout: "pipe",
  },
});
