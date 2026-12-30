import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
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

  it("pages with a refresh time are stored, not rebuilt on every visit", () => {
    for (const f of fs.readdirSync("src/app", { recursive: true }) as string[]) {
      if (!/\[\w+\]\/page\.tsx$/.test(f)) continue;
      const source = fs.readFileSync(path.join("src/app", f), "utf8");
      if (/export const revalidate/.test(source)) expect(source, f).toMatch(/export function generateStaticParams/);
    }
  });
});
