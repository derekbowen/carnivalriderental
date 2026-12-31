/**
 * The photo shown with a for-sale ad: a real one of the same kind of ride or equipment, never the item itself (other
 * websites' photos belong to them and their sellers, founder decision 2026-12-31), and it says so. Photos: src/lib/photos.
 */
import type { SaleListing } from "./types";
import { photoFor, type LibraryPhoto } from "../photos";
import { kindOf } from "./store";

/** Kinds whose photos have another name than the kind, most alike first. A kind without a line uses its own name. */
const LIKE: Record<string, readonly string[]> = {
  "sky-wheel": ["ferris-wheel"], "kiddie-ferris-wheel": ["kiddie-ferris-wheel", "ferris-wheel"], "tower-swing": ["swings"],
  coaster: ["family-coaster", "coaster"], "park-coaster": ["wooden-coaster", "coaster"], "spinning-coaster": ["coaster"],
  "kiddie-motorcycles": ["kiddie-cars"], "magic-bikes": ["kiddie-planes"], "kiddie-elephants": ["kiddie-planes"], "coin-ride": ["kiddie-cars"], whip: ["kiddie-cars"],
  "music-express": ["bobsled"], "crazy-dance": ["bobsled"], "spin-out": ["pendulum"], kamikaze: ["pendulum"], "loop-o-plane": ["pendulum"], "power-surge": ["pendulum"],
  enterprise: ["trabant"], "round-up": ["trabant"], "disk-coaster": ["trabant"], tornado: ["octopus"], scrambler: ["octopus"], paratrooper: ["octopus"], orbiter: ["octopus"], wizzer: ["octopus"],
  "shooting-game": ["shooting-game", "game-stand"], "water-race": ["water-race", "game-stand"], "roll-a-ball": ["game-stand"], "coin-game": ["game-stand"], "game-trailer": ["game-stand"], game: ["game-stand"],
  "duck-pond": ["game-stand"], basketball: ["basketball", "game-stand"], striker: ["game-stand"], "race-track-game": ["game-stand"], "axe-throwing": ["game-stand"],
  "funnel-cake": ["funnel-cake", "food-stand"], "food-trailer": ["food-stand"], "truss-stand": ["food-stand"], "roll-off": ["food-stand"], grill: ["food-stand"], bakery: ["food-stand"], "food-equipment": ["food-stand"],
  "cold-drinks": ["lemonade", "food-stand"], "popcorn-candy": ["popcorn", "food-stand"],
  "mirror-maze": ["fun-house"], "restroom-trailer": ["trailer"], rv: ["camper"], bunkhouse: ["camper"], housing: ["camper"], vehicle: ["truck"], "zoo-animals": ["petting-zoo"], simulator: ["arcade"],
};
/** Kinds where the photo is of a ride that works alike rather than the same model. The caption then says "similar". */
const ALIKE = new Set(["tornado", "scrambler", "paratrooper", "orbiter", "wizzer", "enterprise", "round-up", "disk-coaster", "spin-out", "kamikaze", "loop-o-plane", "power-surge", "music-express", "crazy-dance", "whip", "magic-bikes", "kiddie-elephants", "coin-ride", "spinning-coaster", "bunkhouse", "restroom-trailer", "simulator", "mirror-maze"]);

export interface SaleArt extends LibraryPhoto {
  /** "same": the same kind of thing. "alike": something close. "midway": we have no photo of this kind yet. */
  match: "same" | "alike" | "midway";
}
export const artFor = (kindId: string, key: string): SaleArt => {
  const found = kindId ? photoFor(LIKE[kindId] ?? [kindId], key) : null;
  if (found) return { ...found, match: ALIKE.has(kindId) ? "alike" : "same" };
  return { ...photoFor(["midway"], key)!, match: "midway" };
};
/** An ad we can't name with certainty gets the midway, not a guess. */
export function artOf(l: Pick<SaleListing, "title" | "section"> & { id?: string }): SaleArt {
  const { kind, sure } = kindOf(l);
  return artFor(sure ? kind.id : "", l.id ?? l.title);
}
