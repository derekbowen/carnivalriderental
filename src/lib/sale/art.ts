/**
 * The photo shown with a for-sale ad: a real one of the same kind of ride or equipment, never the item itself (other
 * websites' photos belong to them and their sellers, founder decision 2026-12-31), and it says so. Photos: src/lib/photos.
 */
import type { SaleListing } from "./types";
import { photoFor, type LibraryPhoto } from "../photos";
import { kindOf } from "./store";

/** Kinds whose photos have another name than the kind, most alike first. A kind without a line uses its own name. */
const LIKE: Record<string, readonly string[]> = {
  "sky-wheel": ["ferris-wheel"], "kiddie-ferris-wheel": ["kiddie-ferris-wheel", "ferris-wheel"], "tower-swing": ["tower-swing", "swings"],
  inflatable: ["inflatables"], "park-coaster": ["coaster"], "spinning-coaster": ["coaster"],
  "kiddie-motorcycles": ["kiddie-cars"], "magic-bikes": ["kiddie-planes"], "kiddie-elephants": ["elephants"], "coin-ride": ["kiddie-cars"], whip: ["kiddie-cars"],
  "music-express": ["bobsled"], "crazy-dance": ["bobsled"], kamikaze: ["pendulum"], "power-surge": ["spin-out"],
  enterprise: ["round-up"], gravitron: ["round-up"], "disk-coaster": ["trabant"], tornado: ["octopus"], scrambler: ["octopus"], paratrooper: ["octopus"], orbiter: ["octopus"], wizzer: ["octopus"],
  "shooting-game": ["shooting-game", "game-stand"], "water-race": ["water-race", "game-stand"], "roll-a-ball": ["game-stand"], "coin-game": ["game-stand"], "game-trailer": ["game-stand"], game: ["game-stand"],
  "duck-pond": ["game-stand"], basketball: ["basketball", "game-stand"], striker: ["game-stand"], "race-track-game": ["game-stand"], "axe-throwing": ["game-stand"],
  "funnel-cake": ["funnel-cake", "food-stand"], "food-trailer": ["food-stand"], "truss-stand": ["food-stand"], "roll-off": ["food-stand"], grill: ["trailer-grill", "food-stand"], bakery: ["food-stand"], "food-equipment": ["food-stand"],
  "kiddie-drop": ["drop-tower"], "cold-drinks": ["food-stand"], "popcorn-candy": ["popcorn", "food-stand"],
  "mirror-maze": ["fun-house"], "restroom-trailer": ["trailer"], rv: ["camper"], bunkhouse: ["camper"], housing: ["camper"], vehicle: ["truck"], "zoo-animals": ["elephants"], simulator: ["arcade"],
};
/** Kinds where the photo is of a ride that works alike rather than the same model. The caption then says "similar". */
const ALIKE = new Set(["tornado", "scrambler", "paratrooper", "orbiter", "wizzer", "enterprise", "gravitron", "kiddie-drop", "disk-coaster", "spin-out", "kamikaze", "music-express", "crazy-dance", "whip", "magic-bikes", "zoo-animals", "park-coaster", "mini-golf", "inflatable", "coin-ride", "spinning-coaster", "sky-wheel", "bunkhouse", "restroom-trailer", "simulator", "mirror-maze"]);

export interface SaleArt extends LibraryPhoto {
  /** "same": the same kind of thing. "alike": something close. "midway": we have no photo of this kind yet. */
  match: "same" | "alike" | "midway";
}
/** Words in an ad's title that say which of several looks it has. The first line that fits wins; null means we have no photo like it. */
const LOOKS: Record<string, readonly [RegExp, readonly string[] | null, "same" | "alike"][]> = {
  coaster: [[/worm|wurm|dra[gd]on|gator|caterpillar|kiddie|wiggle|brucomela|apple|miner mike|orient express/i, ["family-coaster"], "same"]],
  "park-coaster": [[/toboggan|wood/i, ["wooden-coaster"], "same"]],
  "water-boats": [[/pedal|paddle/i, ["swan-boats"], "same"], [/bumper/i, ["bumper-boats"], "same"], [/./, null, "same"]],
  "kiddie-ferris-wheel": [[/balloon/i, null, "same"]],
  "kiddie-elephants": [[/bee/i, ["kiddie-planes"], "alike"]],
  "zoo-animals": [[/inflat|kidzone/i, ["inflatables"], "alike"]],
  inflatable: [[/bounce/i, ["bounce-house", "inflatables"], "alike"], [/slide/i, ["inflatable-slide"], "same"]],
  carousel: [[/swing/i, ["swings"], "alike"]],
  "cold-drinks": [[/lemon/i, ["lemonade", "food-stand"], "same"], [/stand|trailer|concession/i, ["food-stand"], "alike"], [/./, null, "same"]],
  "popcorn-candy": [[/bavarian/i, null, "same"], [/trailer|wagon|stand|waymatic/i, ["popcorn-stand"], "same"], [/pop ?corn|kettle|popper/i, ["popcorn"], "same"], [/cotton ?candy/i, ["cotton-candy"], "same"]],
};
/** Titles a photo would be wrong for (parts, machines, whole parks, games without a stand). They get the midway. */
const NOT_FOR: Record<string, RegExp> = {
  "game-stand": /quiz|game show|micro reality|race track|dozer|auction|striker|boxer|axe|scale|aluminum|joints|fishing|fish center/i,
  "food-stand": /truss|fryer|machine|top only|freezer|cooler|equipment|business/i,
  "shooting-game": /laser/i, "climbing-wall": /ropeway/i, "giant-slide": /attractions/i, "bungee-trampoline": /trampoline park/i,
};
export const artFor = (kindId: string, key: string, title = ""): SaleArt => {
  const look = LOOKS[kindId]?.find(([re]) => re.test(title));
  const topics = (look ? look[1] : (LIKE[kindId] ?? [kindId]))?.filter((t) => !NOT_FOR[t]?.test(title));
  const found = kindId && topics ? photoFor(topics, key) : null;
  if (found) return { ...found, match: look ? look[2] : ALIKE.has(kindId) ? "alike" : "same" };
  return { ...photoFor(["midway"], key)!, match: "midway" };
};
/** An ad we can't name with certainty gets the midway, not a guess. */
export function artOf(l: Pick<SaleListing, "title" | "section"> & { id?: string }): SaleArt {
  const { kind, sure } = kindOf(l);
  return artFor(sure ? kind.id : "", l.id ?? l.title, l.title);
}
