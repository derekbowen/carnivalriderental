/**
 * Cloudflare builds and releases (docs/CLOUDFLARE.md).
 *   npm run cf:build     build the site for Cloudflare
 *   npm run cf:preview   run that build here, in Cloudflare's own runtime
 *   npm run cf:deploy    release that build
 * Pages rendered at build time must use the settings the live site runs with, so the build takes them from
 * `vars` in wrangler.jsonc. A variable already set in the shell wins.
 */
import { spawnSync } from "node:child_process";
import { unstable_readConfig } from "wrangler";

const command = process.argv[2];
if (!["build", "preview", "deploy"].includes(command)) throw new Error("usage: tsx scripts/cloudflare.ts build|preview|deploy");
const vars = unstable_readConfig({ config: "wrangler.jsonc" }).vars as Record<string, string>;
const env = {
  ...vars,
  WRANGLER_SEND_METRICS: "false",
  // Wrangler refuses to start next to a Hyperdrive binding without a local database. Nothing listens here: releases
  // never use it, and a local preview then shows the pages with checkout off. Set the variable to use a real one.
  CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: "postgres://none:none@127.0.0.1:1/none",
  ...process.env,
};
process.exit(spawnSync("npx", ["opennextjs-cloudflare", command, ...process.argv.slice(3)], { stdio: "inherit", env: env as NodeJS.ProcessEnv }).status ?? 1);
