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
  "kiddie-motorcycles": ["kiddie-cars"], "magic-bikes": ["kiddie-planes"], "kiddie-elephants": ["elephants"], whip: ["kiddie-cars"],
  "music-express": ["flying-bobs", "bobsled"], "crazy-dance": ["bobsled"], kamikaze: ["kamikaze", "pendulum"], "power-surge": ["spin-out"],
  tilt: ["tilt-a-whirl"], "disk-coaster": ["trabant"], tornado: ["tornado", "octopus"], paratrooper: ["octopus"], orbiter: ["octopus"], wizzer: ["octopus"],
  "shooting-game": ["shooting-game", "game-stand"], "water-race": ["water-race", "game-stand"], "roll-a-ball": ["game-stand"], "coin-game": ["game-stand"], "game-trailer": ["game-stand"], game: ["game-stand"],
  "duck-pond": ["game-stand"], basketball: ["basketball", "game-stand"], striker: ["high-striker", "game-stand"], "race-track-game": ["game-stand"], "axe-throwing": ["axe-throwing"],
  "funnel-cake": ["funnel-cake", "food-stand"], "food-trailer": ["food-stand"], "truss-stand": ["food-stand"], "roll-off": ["food-stand"], grill: ["trailer-grill", "food-stand"], bakery: ["food-stand"], "food-equipment": ["food-stand"],
  "kiddie-drop": ["frog-hopper", "drop-tower"], "cold-drinks": ["food-stand"], "popcorn-candy": ["popcorn", "food-stand"],
  rv: ["camper"], bunkhouse: ["camper"], housing: ["camper"], vehicle: ["truck"], "zoo-animals": ["elephants"],
  teacups: ["tea-cups"], "energy-storm": ["octopus"], tagada: ["round-up"], rotor: ["round-up"], "flying-carpet": ["pirate-ship"], "break-dance": ["trabant"],
  "pony-ride": ["mechanical-pony", "carousel-horse"],
};
/** Kinds where the photo is of a ride that works alike rather than the same model. The caption then says "similar". */
const ALIKE = new Set(["tornado", "paratrooper", "orbiter", "wizzer", "disk-coaster", "spin-out", "kamikaze", "music-express", "crazy-dance", "whip", "magic-bikes", "kiddie-motorcycles", "zoo-animals", "park-coaster", "mini-golf", "inflatable", "coin-ride", "spinning-coaster", "sky-wheel", "bunkhouse", "simulator",
  "food-trailer", "energy-storm", "tagada", "rotor", "flying-carpet", "break-dance", "pony-ride", "bowling", "ropes-course", "band-organ", "roll-a-ball", "game-trailer", "basketball"]);

export interface SaleArt extends LibraryPhoto {
  /** "same": the same kind of thing. "alike": something close. "midway": we have no photo of this kind yet, so its section's or the fair's. */
  match: "same" | "alike" | "midway";
}
/** Words in an ad's title that say which of several looks it has. The first line that fits wins; null means we have no photo like it. */
const LOOKS: Record<string, readonly [RegExp, readonly string[] | null, "same" | "alike"][]> = {
  coaster: [[/worm|wurm|dra[gd]on|gator|caterpillar|kiddie|wiggle|brucomela|apple|miner mike|orient express/i, ["family-coaster"], "same"], [/spin|cyclon|twist|suspend|bowl|\bmine\b|runaway/i, ["coaster"], "alike"]],
  "park-coaster": [[/toboggan|wood/i, ["wooden-coaster"], "same"]],
  "water-boats": [[/pedal|paddle/i, ["swan-boats"], "same"], [/bumper/i, ["bumper-boats"], "same"], [/./, null, "same"]],
  scrambler: [[/scorpion/i, ["scrambler"], "alike"]], enterprise: [[/mini/i, ["enterprise"], "alike"]], "fun-house": [[/raiders|castle mania/i, null, "same"]],
  truck: [[/kenworth|peterbilt|freightliner|\bsemi\b|western star|\bmack\b/i, ["semi-truck"], "same"], [/international|stock truck/i, ["semi-truck"], "alike"], [/./, null, "same"]],
  motorcycle: [[/./, ["motorcycle"], "alike"]], "tip-top": [[/tip ?top/i, ["tea-cups"], "alike"]], lighting: [[/christmas/i, ["christmas-lights"], "same"]], "ride-parts": [[/^carousel horses?$/i, ["carousel-horse"], "same"]],
  "kiddie-ferris-wheel": [[/balloon/i, null, "same"]],
  "kiddie-elephants": [[/bee/i, ["kiddie-bees"], "same"]], "kiddie-planes": [[/heli/i, ["kiddie-helicopters"], "same"], [/jet ?ski/i, null, "same"]], "kiddie-boats": [[/canoe|\bsub\b|twist/i, null, "same"]],
  teacups: [[/bear/i, ["bear-affair"], "same"], [/dragon/i, ["dizzy-dragons"], "same"], [/tubs|barrel/i, ["berry-go-round"], "alike"]], "berry-go-round": [[/dragon/i, ["dizzy-dragons"], "same"], [/bear/i, ["bear-affair"], "same"], [/berry|apple/i, ["berry-go-round"], "same"], [/./, ["berry-go-round"], "alike"]], "coin-ride": [[/mangels/i, ["kiddie-cars"], "alike"], [/coin/i, ["coin-ride"], "same"]], "pony-ride": [[/champion|mechanical/i, ["mechanical-pony"], "same"]],
  simulator: [[/\bvr\b|virtual/i, ["vr-headset"], "alike"], [/./, null, "same"]], "shooting-game": [[/laser/i, null, "same"]], "game-trailer": [[/balloon/i, ["game-stand-2013632984"], "alike"]],
  "kiddie-cars": [[/truck|convoy|tractor|\bfire\b/i, ["kiddie-cars"], "alike"]], "drop-tower": [[/mini|family/i, ["drop-tower"], "alike"]], pendulum: [[/mini/i, ["pendulum"], "alike"]], "climbing-wall": [[/walltopia|clip ?n ?climb/i, ["climbing-wall"], "alike"]],
  "park-train": [[/\bsbf\b/i, ["park-train"], "alike"]], "trackless-train": [[/kiddie|fire/i, ["trackless-train"], "alike"]], "water-slide": [[/play|park/i, ["water-slide"], "alike"]], rv: [[/office|house|\bbus\b/i, ["camper"], "alike"]],
  basketball: [[/mole/i, ["whac-a-mole"], "same"]], striker: [[/boxer/i, null, "same"]],
  tornado: [[/\btornado$/i, ["tornado"], "same"]], kamikaze: [[/kam[ai]kaze/i, ["kamikaze"], "same"]], swings: [[/yo-?yo/i, ["yo-yo"], "same"]],
  "music-express": [[/bobs\b/i, ["flying-bobs"], "same"]],
  "zoo-animals": [[/inflat|kidzone/i, ["inflatables"], "alike"], [/\bbugs?\b|beetle/i, ["kiddie-bees"], "alike"], [/./, null, "same"]], generator: [[/\brv\b|portable|inverter/i, ["generator-small"], "alike"]],
  inflatable: [[/bounce/i, ["bounce-house", "inflatables"], "alike"], [/slide/i, ["inflatable-slide"], "same"]],
  carousel: [[/swing/i, ["swings"], "alike"]],
  "cold-drinks": [[/lemon/i, ["lemonade", "food-stand"], "same"], [/beer/i, ["drink-stand"], "same"], [/slush|italian ice/i, ["popcorn-stand"], "alike"], [/smoothie|soda|coke/i, ["lemonade-2018700387"], "alike"], [/stand|trailer|concession/i, ["food-stand"], "alike"], [/./, null, "same"]],
  "popcorn-candy": [[/bavarian/i, null, "same"], [/kettle/i, ["kettle-corn"], "same"], [/trailer|wagon|stand|waymatic/i, ["popcorn-stand"], "same"], [/pop ?corn|kettle|popper/i, ["popcorn"], "same"], [/cotton ?candy/i, ["cotton-candy"], "same"]],
};
/** Titles a photo would be wrong for (parts, machines, whole parks, games without a stand). They get the midway. */
const NOT_FOR: Record<string, RegExp> = {
  "game-stand": /quiz|game show|micro reality|race track|dozer|auction|striker|boxer|axe|scale|aluminum|joints|fishing|fish center/i,
  "food-stand": /truss|fryer|machine|top only|freezer|cooler|equipment|business/i,
  "climbing-wall": /ropeway/i, "giant-slide": /attractions/i, "bungee-trampoline": /trampoline park/i, "bumper-boats": /\bsub\b|twist/i,
};
/** Without a photo of its own kind, an ad shows its section: a food machine a food stand, not a Ferris wheel. The rest show the midway. */
const SECTION: Record<string, readonly string[]> = {
  "food-stands": ["food-stand"], games: ["game-stand"], "trucks-and-trailers": ["semi-truck"], "bunkhouses-and-rvs": ["camper"], inflatables: ["inflatables"],
  "kiddie-rides": ["kiddie-cars", "kiddie-planes", "kiddie-ferris-wheel"],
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
