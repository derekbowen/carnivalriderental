/**
 * The photo shown with a for-sale ad: a real one of the same kind of ride or equipment, never the item itself (other
 * websites' photos belong to them and their sellers, founder decision 2026-12-31), and it says so. Photos: src/lib/photos.
 */
import type { SaleListing } from "./types";
import { photoAmong, photoFor, photoNamed, type LibraryPhoto } from "../photos";
import { kindOf } from "./store";
import CHOSEN from "./looks.json";

/** Kinds whose photos have another name than the kind, most alike first. A kind without a line uses its own name. */
const LIKE: Record<string, readonly string[]> = {
  "sky-wheel": ["ferris-wheel"], "kiddie-ferris-wheel": ["kiddie-ferris-wheel", "ferris-wheel"], "tower-swing": ["tower-swing", "swings"],
  inflatable: ["inflatables"], "park-coaster": ["coaster"], "spinning-coaster": ["coaster"],
  "kiddie-motorcycles": ["kiddie-cars"], "magic-bikes": ["kiddie-planes"], "kiddie-elephants": ["elephants"], "coin-ride": ["kiddie-cars"], whip: ["kiddie-cars"],
  "music-express": ["bobsled"], "crazy-dance": ["bobsled"], kamikaze: ["pendulum"], "power-surge": ["spin-out"],
  enterprise: ["round-up"], gravitron: ["round-up"], "disk-coaster": ["trabant"], tornado: ["octopus"], scrambler: ["octopus"], paratrooper: ["octopus"], orbiter: ["octopus"], wizzer: ["octopus"],
  "shooting-game": ["shooting-game", "game-stand"], "water-race": ["water-race", "game-stand"], "roll-a-ball": ["game-stand"], "coin-game": ["game-stand"], "game-trailer": ["game-stand"], game: ["game-stand"],
  "duck-pond": ["game-stand"], basketball: ["basketball", "game-stand"], striker: ["game-stand"], "race-track-game": ["game-stand"], "axe-throwing": ["axe-throwing"],
  "funnel-cake": ["funnel-cake", "food-stand"], "food-trailer": ["food-stand"], "truss-stand": ["food-stand"], "roll-off": ["food-stand"], grill: ["trailer-grill", "food-stand"], bakery: ["food-stand"], "food-equipment": ["food-stand"],
  "kiddie-drop": ["drop-tower"], "cold-drinks": ["food-stand"], "popcorn-candy": ["popcorn", "food-stand"],
  "restroom-trailer": ["trailer"], rv: ["camper"], bunkhouse: ["camper"], housing: ["camper"], vehicle: ["truck"], "zoo-animals": ["elephants"], simulator: ["arcade"],
  teacups: ["tea-cups"], "berry-go-round": ["tea-cups"], "energy-storm": ["octopus"], "flying-scooters": ["swings"], tagada: ["round-up"], rotor: ["round-up"], "flying-carpet": ["pirate-ship"], "break-dance": ["trabant"],
  "pony-ride": ["carousel-horse"],
};
/** Kinds where the photo is of a ride that works alike rather than the same model. The caption then says "similar". */
const ALIKE = new Set(["tornado", "scrambler", "paratrooper", "orbiter", "wizzer", "enterprise", "gravitron", "kiddie-drop", "disk-coaster", "spin-out", "kamikaze", "music-express", "crazy-dance", "whip", "magic-bikes", "zoo-animals", "park-coaster", "mini-golf", "inflatable", "coin-ride", "spinning-coaster", "sky-wheel", "bunkhouse", "restroom-trailer", "simulator",
  "berry-go-round", "food-trailer", "energy-storm", "flying-scooters", "tagada", "rotor", "flying-carpet", "break-dance", "pony-ride", "bowling", "ropes-course", "band-organ"]);

export interface SaleArt extends LibraryPhoto {
  /** "same": the same kind of thing. "alike": something close. "midway": we have no photo of this kind yet, so its section's or the fair's. */
  match: "same" | "alike" | "midway";
}
/** Words in an ad's title that say which of several looks it has. The first line that fits wins; null means we have no photo like it. */
const LOOKS: Record<string, readonly [RegExp, readonly string[] | null, "same" | "alike"][]> = {
  coaster: [[/worm|wurm|dra[gd]on|gator|caterpillar|kiddie|wiggle|brucomela|apple|miner mike|orient express/i, ["family-coaster"], "same"]],
  "park-coaster": [[/toboggan|wood/i, ["wooden-coaster"], "same"]],
  "water-boats": [[/pedal|paddle/i, ["swan-boats"], "same"], [/bumper/i, ["bumper-boats"], "same"], [/./, null, "same"]],
  truck: [[/kenworth|peterbilt|freightliner|\bsemi\b|western star|\bmack\b/i, ["semi-truck"], "same"], [/international|stock truck/i, ["semi-truck"], "alike"], [/./, null, "same"]],
  motorcycle: [[/./, ["motorcycle"], "alike"]], "tip-top": [[/tip ?top/i, ["tea-cups"], "alike"]], lighting: [[/christmas/i, ["christmas-lights"], "same"]], "ride-parts": [[/^carousel horses?$/i, ["carousel-horse"], "same"]],
  "kiddie-ferris-wheel": [[/balloon/i, null, "same"]],
  "kiddie-elephants": [[/bee/i, ["kiddie-planes"], "alike"]],
  "zoo-animals": [[/inflat|kidzone/i, ["inflatables"], "alike"]],
  inflatable: [[/bounce/i, ["bounce-house", "inflatables"], "alike"], [/slide/i, ["inflatable-slide"], "same"]],
  carousel: [[/swing/i, ["swings"], "alike"]],
  "cold-drinks": [[/lemon/i, ["lemonade", "food-stand"], "same"], [/beer/i, ["drink-stand"], "same"], [/slush|italian ice/i, ["popcorn-stand"], "alike"], [/smoothie|soda|coke/i, ["lemonade-2018700387"], "alike"], [/stand|trailer|concession/i, ["food-stand"], "alike"], [/./, null, "same"]],
  "popcorn-candy": [[/bavarian/i, null, "same"], [/kettle/i, ["kettle-corn"], "same"], [/trailer|wagon|stand|waymatic/i, ["popcorn-stand"], "same"], [/pop ?corn|kettle|popper/i, ["popcorn"], "same"], [/cotton ?candy/i, ["cotton-candy"], "same"]],
};
/** Titles a photo would be wrong for (parts, machines, whole parks, games without a stand). They get the midway. */
const NOT_FOR: Record<string, RegExp> = {
  "game-stand": /quiz|game show|micro reality|race track|dozer|auction|striker|boxer|axe|scale|aluminum|joints|fishing|fish center/i,
  "food-stand": /truss|fryer|machine|top only|freezer|cooler|equipment|business/i,
  "shooting-game": /laser/i, "climbing-wall": /ropeway/i, "giant-slide": /attractions/i, "bungee-trampoline": /trampoline park/i, "bumper-boats": /\bsub\b|twist/i, "tea-cups": /barrel/i,
};
/** Without a photo of its own kind, an ad shows its section: a food machine a food stand, not a Ferris wheel. The rest show the midway. */
const SECTION: Record<string, readonly string[]> = {
  "food-stands": ["food-stand"], games: ["game-stand"], "trucks-and-trailers": ["semi-truck"], "bunkhouses-and-rvs": ["camper"], inflatables: ["inflatables"],
  "kiddie-rides": ["kiddie-cars", "kiddie-planes", "kiddie-ferris-wheel", "elephants"],
};
export const artFor = (kindId: string, key: string, title = "", section = ""): SaleArt => {
  const look = LOOKS[kindId]?.find(([re]) => re.test(title));
  const topics = (look ? look[1] : (LIKE[kindId] ?? [kindId]))?.filter((t) => !NOT_FOR[t]?.test(title));
  const found = kindId && topics ? photoFor(topics, key) : null;
  if (found) return { ...found, match: look ? look[2] : ALIKE.has(kindId) ? "alike" : "same" };
  return { ...photoAmong(SECTION[section] ?? ["midway"], key), match: "midway" };
};
/** Ads whose own picture someone looked at: the photo of ours that looks most like it (looks.json, by ad id), or null when none does. */
const LOOKED_AT = CHOSEN as unknown as Record<string, readonly [string, "same" | "alike"] | null>;
/** An ad nobody looked at yet goes by its title; one we can't name with certainty gets the midway, not a guess. */
export function artOf(l: Pick<SaleListing, "title" | "section"> & { id?: string }): SaleArt {
  const chosen = l.id ? LOOKED_AT[l.id] : undefined;
  if (chosen === null) return artFor("", l.id!, "", l.section);
  const photo = chosen ? photoNamed(chosen[0]) : null;
  if (chosen && photo) return { ...photo, match: chosen[1] };
  const { kind, sure } = kindOf(l);
  return artFor(sure ? kind.id : "", l.id ?? l.title, l.title, l.section);
}
