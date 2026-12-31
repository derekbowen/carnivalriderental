/** The photo library: every photo is on disk, free to use, credited, and shown as an example rather than the item. */
import fs from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ItemCards } from "@/components/party/PartyPages";
import picks from "../scripts/photo-picks.json";
import { photoFor, photosOf, photoTopics } from "@/lib/photos";
import { partyPhoto, typePhoto } from "@/lib/party/photos";
import { PARTY_NAMES } from "@/lib/party/names";

const all = photoTopics().flatMap((t) => photosOf(t));
/** Only these two kinds of licence let a directory like this one show a photo; "free" with a ban on business use doesn't. */
const FREE = /^(No known restrictions|Public domain|CC0( 1\.0)?|CC BY(-SA)? \d\.\d)$/;

describe("the photo library", () => {
  it("has a file and a pick for every photo, and nothing else", () => {
    const onDisk = fs.readdirSync("public/photos").map((f) => `/photos/${f}`).sort();
    expect(all.map((p) => p.src).sort()).toEqual(onDisk);
    expect(Object.values(picks).flat().length).toBe(all.length);
    for (const f of onDisk) expect(fs.statSync(`public${f}`).size, f).toBeLessThan(180_000);
  });
  it("says who took each one, where it is from and why we may use it", () => {
    for (const p of all) {
      expect(p.by && p.source && p.alt, p.src).toBeTruthy();
      expect(p.page, p.src).toMatch(/^https:\/\//);
      expect(p.license, p.src).toMatch(FREE);
      if (p.license.startsWith("CC BY")) expect(p.licenseUrl, p.src).toMatch(/^https:\/\/creativecommons\.org\//);
    }
  });
  it("gives an item the same photo every time", () => {
    expect(photoFor(["ferris-wheel"], "a")).toEqual(photoFor(["ferris-wheel"], "a"));
    expect(photoFor(["no-such-topic"], "a")).toBeNull();
  });
});

describe("photos on party rentals", () => {
  it("a photo is tagged as another one of its kind, on the card and on the page", () => {
    const cards = renderToStaticMarkup(ItemCards({ cards: [{ id: "petting-zoo/x-1", name: "Farm", line: null, state: "TX" } as never, { id: "live-animals-and-hay-rides/x-2", name: "Goats", line: null, state: "TX" } as never] }));
    expect(cards.match(/<img/g)?.length ?? 0).toBe(cards.match(/Same kind, not this one/g)?.length ?? 0);
    expect(cards).toContain("Same kind, not this one");
  });
  it("a food machine gets a photo only when its name says which", () => {
    expect(partyPhoto("food-carts-and-machines", "k", "Popcorn cart")?.src).toContain("/photos/popcorn-");
    expect(partyPhoto("food-carts-and-machines", "k", "Nacho warmer")).toBeNull();
  });
  it("a kind without a photo has none, rather than a photo of something else", () => {
    for (const t of Object.keys(PARTY_NAMES)) { const p = typePhoto(t); if (p) expect(fs.existsSync(`public${p.src}`), t).toBe(true); }
  });
});
