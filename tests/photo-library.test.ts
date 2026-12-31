/** The photo library: every photo is on disk, free to use, credited, and shown as an example rather than the item. */
import fs from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ItemCards } from "@/components/party/PartyPages";
import picks from "../scripts/photo-picks.json";
import { apart, photoFor, photoNamed, photosOf, photoTopics } from "@/lib/photos";
import looks from "@/lib/sale/looks.json";
import { artOf } from "@/lib/sale/art";
import { PARTY_CAPTION, partyPhoto, typePhoto } from "@/lib/party/photos";
import { PARTY_NAMES } from "@/lib/party/names";

const all = photoTopics().flatMap((t) => photosOf(t));
/** Only these two kinds of licence let a directory like this one show a photo; "free" with a ban on business use doesn't. */
const FREE = /^(No known restrictions|Public domain|CC0( 1\.0)?|CC BY(-SA)? \d\.\d( [a-z]{2})?)$/;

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
  it("no rule names a photo we don't have", () => {
    const known = new Set([...photoTopics(), ...all.map((p) => p.src.slice(8, -5))]);
    for (const f of ["src/lib/party/photos.ts", "src/lib/sale/art.ts"]) {
      const named = [...fs.readFileSync(f, "utf8").matchAll(/\/i?, \[((?:"[a-z0-9-]+"(?:, )?)+)\]/g)].flatMap((m) => m[1].match(/[a-z0-9-]{2,}/g)!);
      expect(named.length, f).toBeGreaterThan(30);
      expect(named.filter((t) => !known.has(t)), f).toEqual([]);
    }
  });
  it("gives an item the same photo every time", () => {
    expect(photoFor(["ferris-wheel"], "a")).toEqual(photoFor(["ferris-wheel"], "a"));
    expect(photoFor(["no-such-topic"], "a")).toBeNull();
  });
});

describe("photos on party rentals", () => {
  it("cards with the same photo are moved apart, and none is lost", () => {
    const cards = [..."aaabbcdefa"].map((src, id) => ({ id, photo: { src } }));
    const out = apart(cards);
    expect(out.map((c) => c.id).sort()).toEqual(cards.map((c) => c.id));
    out.slice(1).forEach((c, i) => expect(c.photo.src, out.map((o) => o.photo.src).join("")).not.toBe(out[i].photo.src));
    expect(apart(["x", "x"].map((src) => ({ photo: { src } })))).toHaveLength(2);
  });
  it("a photo is tagged as another one of its kind, on the card and on the page", () => {
    const cards = renderToStaticMarkup(ItemCards({ cards: [{ id: "petting-zoo/x-1", name: "Farm", line: null, state: "TX" } as never, { id: "live-animals-and-hay-rides/x-2", name: "Goats", line: null, state: "TX" } as never] }));
    expect(cards.match(/<img/g)?.length ?? 0).toBe(cards.match(/Same kind, not this one/g)?.length ?? 0);
    expect(cards).toContain("Same kind, not this one");
  });
  it("a food machine gets a photo only when its name says which", () => {
    expect(partyPhoto("food-carts-and-machines", "k", "Popcorn cart")?.src).toContain("/photos/popcorn-");
    expect(partyPhoto("food-carts-and-machines", "k", "Nacho warmer")).toMatchObject({ match: "alike", src: expect.stringContaining("/photos/nachos-") });
    expect(partyPhoto("food-carts-and-machines", "k", "Omelet Bar/Crepe Bar").match).toBe("scene");
  });
  it("the item's name decides where one photo can't stand for a whole kind", () => {
    const src = (t: string, n: string) => { const p = partyPhoto(t, "k", n); return p.match === "scene" ? null : p.src; };
    expect(src("giant-games", "Giant Jenga")).toContain("tumble-tower");
    expect(src("giant-games", "Giant Checkers")).toBeNull();
    expect(src("furniture-and-lounge", "White Folding Chair")).toContain("folding-chairs");
    expect(src("furniture-and-lounge", "Red Table Runner")).toMatch(/linen-tables|tablecloth/);
    for (const n of ["Tufted Loveseat", "Santa Throne Chair", "Satin Red Cherry"]) expect(src("furniture-and-lounge", n), n).toBeNull();
    expect(src("furniture-and-lounge", "Round Tables 60 inch")).toContain("round-tables");
    expect(src("tents-barriers-and-support", "20x40 Frame Tent")).toContain("/photos/tent-");
    expect(src("ferris-wheel", "Kiddie Ferris Wheel")).toContain("kiddie-ferris-wheel");
    expect(partyPhoto("golf", "k", "9 Hole Mini Golf")?.match).toBe("alike");
    expect(src("golf", "Custom Golf Balls 50")).toBeNull();
    expect(src("tents-barriers-and-support", "Generator 04")).toContain("generator");
    for (const n of ["Tent Fans", "Tent Sidewalls-Windows"]) expect(src("tents-barriers-and-support", n), n).toBeNull();
    for (const n of ["100 Popcorn Bags 1 oz", "Hot Dog Roller Grill", "Funnel Tunnel Dry Slide"]) expect(src("food-carts-and-machines", n), n).toBeNull();
  });
  it("keeps what the photo review of 2026-12-31 found", () => {
    const at = (t: string, n: string) => { const p = partyPhoto(t, "k", n); return p.match !== "scene" ? `${p.match} ${p.src.replace(/-(army-|wm-)?[0-9a-f]+\.webp$/, "").slice(8)}` : null; };
    expect(at("bungee-and-spin", "Gyros / Shish Kabobs")).toBeNull();
    expect(at("tents-barriers-and-support", "Tent Permit")).toBeNull();
    expect(at("tents-barriers-and-support", "10x10 Pop Up Tent")).toBe("same canopy");
    expect(at("bounce-houses", "Attendant Per Hour")).toBeNull();
    expect(at("bounce-houses", "Jack O Lantern Bounce House")).toBe("same bounce-house");
    expect(at("bounce-houses", "Zoo Playland")).toBe("alike bounce-house");
    expect(at("bounce-houses", "Castle Combo with Slide")).toBe("same bounce-combo");
    expect(at("water-slides", "Tropical Combo Water Slide")).toBe("alike bounce-combo");
    expect(at("water-slides", "Slip n Slide Double")).toBe("same slip-and-slide");
    expect(at("climbing-walls", "18 ft Inflatable Rock Wall")).toBe("alike climbing-wall");
    expect(at("mechanical-bulls", "Mechanical bull - SHARK")).toBe("alike mechanical-bull");
    expect(at("dance-floors-podiums-and-cages", "Chekered Dance Floor")).toBe("alike dance-floor");
    expect(at("dance-floors-podiums-and-cages", "Sub Floor for 15x15 Dance Floor")).toBeNull();
    for (const [type, name, want] of [["bar-and-table-games", "Balloon Darts", "alike game-stand"], ["tents-barriers-and-support", "Portable Restroom", "same portable-toilets"], ["tents-barriers-and-support", "Large Generator 28000 Watt", "same generator"],
      ["more-kiddie-rides", "Kiddie Helicopter Ride", "same kiddie-helicopters"], ["food-carts-and-machines", "Snow Cone Booth", "alike popcorn-stand"], ["dry-slides", "Fun Slide (Giant Slide)", "same giant-slide"], ["bounce-houses", "4 Station Bungee Jump", "alike bungee-trampoline"],
      ["water-slides", "38x10 - 2 Lane Slip and Slide with Pool", "same slip-and-slide"], ["giant-games", "LED Connect Four", "alike giant-games"], ["mazes-and-walk-throughs", "Fun House Maze", "alike fun-house"]] as const) expect(at(type, name), name).toBe(want);
    for (const [type, name] of [["baseball", "Baseball Theme Slide"], ["football", "Quarterback Toss"], ["soccer", "Soccer Kick Game"], ["bounce-houses", "3 in 1 Fair Games"], ["bounce-houses", "Multicade 60-in-1 Millipede"], ["special-effects", "Bubble Entertainers"], ["more-kiddie-rides", "Alligator Ride"], ["entertainers-and-characters", "Clowns Panel"]] as const) expect(at(type, name), name).toBeNull();
    // Big kinds share a wider set of photos: their own are "same", the closest kind's only "alike".
    const slides = Array.from({ length: 200 }, (_, i) => partyPhoto("water-slides", `k${i}`, "Purple Monster Water Slide"));
    for (const p of slides) expect(p.match, p.src).toBe(p.src.startsWith("/photos/water-slide-inflatable-") ? "same" : "alike");
    expect(new Set(slides.map((p) => p.src)).size).toBeGreaterThan(12);
    expect(typePhoto("golf")?.match).toBe("alike");
  });
  it("an inflatable without a photo of its own kind shows inflatables at an event, and the tag doesn't call it the same kind", () => {
    const p = partyPhoto("interactive-inflatables", "k", "Human Foosball");
    expect(p.match).toBe("scene");
    const card = renderToStaticMarkup(ItemCards({ cards: [{ id: "interactive-inflatables/x", name: "Human Foosball", line: null, state: "TX" } as never] }));
    expect(card).toContain(">Not this one<");
    expect(card).not.toContain("Same kind");
  });
  it("every kind and every item has a real photo, and one from an event says so (founder, 2026-12-31: no drawings)", () => {
    for (const t of Object.keys(PARTY_NAMES)) for (const p of [typePhoto(t), partyPhoto(t, "k", "Something nobody has heard of")]) expect(fs.existsSync(`public${p.src}`), t).toBe(true);
    expect(PARTY_CAPTION.scene).toContain("not this item");
    for (const f of ["src/components/party/PartyPages.tsx", "src/components/sale/SalePages.tsx"]) expect(fs.readFileSync(f, "utf8"), f).not.toContain("/illustrations/");
  });
  it("the photo chosen for an ad after looking at the ad exists, and wins over the rules", () => {
    const seen = Object.entries(looks as Record<string, string[] | null>);
    for (const [id, look] of seen) if (look) { expect(photoNamed(look[0]), id).toBeTruthy(); expect(["same", "alike"], id).toContain(look[1]); }
    const [id, look] = seen.find(([, l]) => l)!;
    expect(artOf({ id, title: "Something else", section: "food" }).src).toBe(`/photos/${look![0]}.webp`);
    // Nothing of ours looks like it: the fair, and never the guess from the title.
    expect(artOf({ id: seen.find(([, l]) => !l)![0], title: "Tilt-A-Whirl", section: "rides" }).match).toBe("midway");
    // The rides that got a photo of their own with the Wikimedia photos (2026-12-31).
    for (const [title, topic] of [["Tilt-A-Whirl", "tilt-a-whirl"], ["Gravitron", "gravitron"], ["Enterprise", "enterprise"], ["Majestic Flying Scooters", "flying-scooters"], ["Scrambler", "scrambler"], ["240 KW Generator", "generator"],
      ["Tornado", "tornado"], ["YoYo", "yo-yo"], ["Kamakaze", "kamikaze"], ["Berry Go Round", "berry-go-round"], ["Bear Affair", "bear-affair"], ["Dizzy Dragons", "dizzy-dragons"], ["Frog Hopper", "frog-hopper"], ["Skycoaster", "skycoaster"], ["Bumble Bee Ride", "kiddie-bees"]])
      expect(artOf({ title, section: "rides" }), title).toMatchObject({ match: "same", src: expect.stringContaining(`/photos/${topic}-`) });
  });
});
