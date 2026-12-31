import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  esbuild: { jsx: "automatic" }, // as Next.js compiles it, so a test can render a page
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  // The free directory is the default (src/lib/access/mode.ts). The paid ledger stays in the code and stays tested, so
  // the suite runs in paid mode; tests of the free directory switch it off themselves (tests/free-directory.test.ts).
  test: { include: ["tests/**/*.test.ts"], environment: "node", env: { DIRECTORY_MODE: "paid" } },
});
