import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { homeAddress } from "../cloudflare/home-address";
import { CITIES, countNear, PSEO_INVENTORY, ridesNear } from "@/lib/inventory";

/** What keeps the site inside a Cloudflare Worker's 128 MB and its processor time (docs/CLOUDFLARE.md). */
const wrangler = ts.parseConfigFileTextToJson("wrangler.jsonc", fs.readFileSync("wrangler.jsonc", "utf8")).config;

describe("Cloudflare limits", () => {
  it("counting nearby rides gives the same number as listing them", () => {
    for (const c of CITIES.filter((_, i) => i % 50 === 0)) {
      const near = ridesNear(c.lat, c.lng);
      expect(countNear(c), c.slug).toBe(near.length);
      expect(countNear(c, "carousel"), c.slug).toBe(near.filter((r) => r.rideType === "carousel").length);
      expect(near.every((r, i) => r.miles <= PSEO_INVENTORY.radiusMiles && (!i || r.miles >= near[i - 1].miles))).toBe(true);
    }
  });

  it("asking about many places keeps nothing in memory between calls", () => {
    const [a, b] = [ridesNear(CITIES[0].lat, CITIES[0].lng), ridesNear(CITIES[0].lat, CITIES[0].lng)];
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
  });

  it("no regular expression holds a character that doubles the program's size in memory: write it as \\uXXXX", () => {
    const wide: string[] = [];
    for (const f of fs.readdirSync("src", { recursive: true }) as string[]) {
      if (!/\.tsx?$/.test(f)) continue;
      const file = path.join("src", f);
      const walk = (n: ts.Node) => {
        if (n.kind === ts.SyntaxKind.RegularExpressionLiteral && /[^\u0000-\u00ff]/.test((n as ts.RegularExpressionLiteral).text)) wide.push(file);
        ts.forEachChild(n, walk);
      };
      walk(ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, false, f.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS));
    }
    expect(wide).toEqual([]);
    expect(wrangler.minify).toBe(true);
  });

  it("the live site's database login covers every table of the ledger, and cannot change prices", () => {
    const sql = (f: string) => fs.readFileSync(`src/lib/access/${f}.sql`, "utf8");
    const tables = [...(sql("schema") + sql("schema-concierge")).matchAll(/CREATE TABLE IF NOT EXISTS (\w+)/g)].map((m) => m[1]).sort();
    const login = sql("site-login");
    const granted = [...login.slice(login.indexOf("ARRAY["), login.indexOf("] LOOP")).matchAll(/'(\w+)'/g)].map((m) => m[1]).sort();
    expect(granted).toEqual(tables);
    expect(login).toMatch(/IF t <> 'access_products' THEN\s+EXECUTE format\('GRANT UPDATE/);
    expect(login).not.toMatch(/PASSWORD '[^…]/);
  });

  it("the database is reached through Hyperdrive, and the release step has the stand-in address wrangler asks for", () => {
    expect(wrangler.hyperdrive).toEqual([{ binding: "HYPERDRIVE", id: expect.stringMatching(/^[0-9a-f]{32}$/) }]);
    expect(fs.readFileSync("scripts/cloudflare.ts", "utf8")).toContain("CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE");
  });

  it("rendered pages have a store, and the one in the settings is the one the build uses", () => {
    const id = expect.stringMatching(/^[0-9a-f]{32}$/);
    // Sellers' photos have a store of their own: emptying the page cache must never touch them.
    expect(wrangler.kv_namespaces).toEqual([{ binding: "NEXT_INC_CACHE_KV", id }, { binding: "AD_PHOTOS", id }, { binding: "PARTY_ITEMS", id }]);
    expect(new Set(wrangler.kv_namespaces.map((n: { id: string }) => n.id)).size).toBe(3);
    expect(fs.readFileSync("open-next.config.ts", "utf8")).toContain("withRegionalCache(kvIncrementalCache");
  });

  it("a site search engines may list, or on the real domain, never runs on test payments", () => {
    const { APP_ENV, PUBLIC_INDEXING, SITE_URL } = wrangler.vars;
    if (PUBLIC_INDEXING === "true" || SITE_URL === "https://carnivalriderental.us") expect(APP_ENV).toBe("production");
    expect(["preview", "production"]).toContain(APP_ENV);
  });

  it("www and plain http go to the main address, with path and query; nothing else is moved", () => {
    const home = "https://carnivalriderental.us";
    expect(homeAddress("https://www.carnivalriderental.us/rides/carousel?a=1&b=%20", home)).toBe(`${home}/rides/carousel?a=1&b=%20`);
    expect(homeAddress("http://carnivalriderental.us/", home)).toBe(`${home}/`);
    expect(homeAddress("http://www.carnivalriderental.us//evil.example/x", home)).toBe(`${home}//evil.example/x`);
    for (const url of [`${home}/connect`, "https://carnivalriderental.derekbowencorp.workers.dev/", "https://www.example.com/"]) expect(homeAddress(url, home), url).toBeNull();
    expect(homeAddress("http://localhost:3000/", "http://localhost:3000")).toBeNull();
    expect(wrangler.routes.map((r: { pattern: string }) => r.pattern)).toEqual(["carnivalriderental.us", "www.carnivalriderental.us"]);
  });

  it("pages with a refresh time are stored, not rebuilt on every visit", () => {
    for (const f of fs.readdirSync("src/app", { recursive: true }) as string[]) {
      if (!/\[\w+\]\/page\.tsx$/.test(f)) continue;
      const source = fs.readFileSync(path.join("src/app", f), "utf8");
      if (/export const revalidate/.test(source)) expect(source, f).toMatch(/export function generateStaticParams/);
    }
  });
});
