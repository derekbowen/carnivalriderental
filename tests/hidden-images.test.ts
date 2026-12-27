/**
 * Ride photos (hosted on this site since 2026-12-26): every photo the snapshot names exists, nothing
 * else is published, and images we must not show (placeholder graphics, and images that identify the
 * operator) are not in public/ at all.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { HIDDEN_IMAGES, isPlaceholderImage } from "@/lib/catalog/hidden-images";
import { RIDES } from "@/lib/inventory";

const DIR = "public/ride-photos";
const files = new Set(fs.readdirSync(DIR));

describe("ride photos", () => {
  it("every photo is one of our own files, and every file belongs to a ride", () => {
    const used = new Set<string>();
    for (const r of RIDES) {
      expect(!!r.photo, r.id).toBe(!!r.thumb);
      for (const url of [r.photo, r.thumb]) {
        if (!url) continue;
        expect(url).toMatch(/^\/ride-photos\/[0-9a-f-]{36}\.webp$/);
        used.add(path.basename(url));
      }
    }
    expect([...used].filter((f) => !files.has(f))).toEqual([]);
    expect([...files].filter((f) => !used.has(f))).toEqual([]);
    expect(used.size).toBeGreaterThan(3500);
  });

  it("hidden images are not published", () => {
    expect([...HIDDEN_IMAGES.keys()].filter((id) => files.has(`${id}.webp`))).toEqual([]);
    const [identifying] = [...HIDDEN_IMAGES].find(([, why]) => why !== "placeholder graphic")!;
    expect(isPlaceholderImage(identifying)).toBe(false); // hidden, but not a placeholder to replace
  });
});
