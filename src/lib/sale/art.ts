/**
 * The drawing shown with a for-sale ad: what that kind of thing looks like, never the item itself (other websites'
 * photos belong to them and their sellers, founder decision 2026-12-31). Files: scripts/draw-sale-art.ts.
 */
import type { SaleListing } from "./types";
import { kindOf } from "./store";

const CATEGORY = new Set(["carousels", "ferris-wheels", "swing-rides"]);
const BY_KIND: Record<string, string> = {
  "sky-wheel": "ferris-wheels", "kiddie-ferris-wheel": "ferris-wheels", "ferris-wheel": "ferris-wheels", carousel: "carousels", "tower-swing": "swing-rides", swings: "swing-rides",
  "spinning-coaster": "coaster", coaster: "coaster", "park-coaster": "coaster", "looping-ring": "loop",
  teacups: "teacups", "berry-go-round": "teacups", tilt: "tilt", scrambler: "arms", octopus: "arms", paratrooper: "arms", orbiter: "arms", tornado: "arms", wizzer: "arms", "flying-scooters": "arms", "hang-glider": "arms",
  trabant: "disc", "round-up": "disc", "disk-coaster": "disc", enterprise: "disc", "energy-storm": "disc", gravitron: "saucer", rotor: "saucer",
  "music-express": "runner", "crazy-dance": "runner", "tip-top": "runner", "break-dance": "runner", tagada: "runner",
  "loop-o-plane": "pendulum", kamikaze: "pendulum", pendulum: "pendulum", "spin-out": "pendulum", "power-surge": "pendulum", "flying-carpet": "pendulum", "top-spin": "pendulum", skycoaster: "pendulum",
  zipper: "zipper", "sky-diver": "zipper", "drop-tower": "drop-tower", "kiddie-drop": "drop-tower", "pirate-ship": "ship", gyroscope: "gyro",
  "bumper-cars": "bumper-cars", "water-boats": "boats", "kiddie-boats": "boats", "go-karts": "kart", "giant-slide": "slide", "water-slide": "slide", flume: "flume",
  "mirror-maze": "fun-house", "fun-house": "fun-house", "haunted-house": "haunted", "park-train": "train", "trackless-train": "train",
  "kiddie-planes": "planes", "magic-bikes": "planes", "kiddie-motorcycles": "motorcycle", "kiddie-cars": "kiddie-cars", whip: "kiddie-cars", "pony-ride": "pony", "bungee-trampoline": "bungee",
  "climbing-wall": "wall", "zip-line": "zipline", "mechanical-bull": "bull", simulator: "screen", bowling: "bowling",
  "power-distribution": "cables", generator: "generator", power: "generator", bunkhouse: "housing", rv: "housing", housing: "housing",
  "funnel-cake": "food-stand", grill: "food-stand", "truss-stand": "food-stand", "roll-off": "food-stand", "food-trailer": "food-stand", "food-equipment": "food-stand", sinks: "food-stand", "popcorn-candy": "popcorn", "cold-drinks": "drinks", bakery: "donut", "food-truck": "food-truck",
  "water-race": "water-race", "shooting-game": "water-race", "roll-a-ball": "game-stand", striker: "striker", "duck-pond": "ducks", basketball: "hoops", "coin-game": "game-stand", "game-trailer": "game-stand", game: "game-stand", "axe-throwing": "game-stand",
  "dunk-tank": "dunk", inflatable: "inflatable", "inflatable-item": "inflatable", "foam-pit": "inflatable", "restroom-trailer": "restroom", "ticket-box": "ticket-box",
  motorcycle: "motorcycle", truck: "truck", trailer: "trailer", vehicle: "truck", "ride-parts": "parts", lighting: "lights", "band-organ": "organ", tent: "tent",
};

export interface SaleArt {
  src: string;
  alt: string;
}
export const artFor = (kindId: string, name: string): SaleArt => {
  const id = BY_KIND[kindId];
  // Not sure what it is, or a kind too rare for its own drawing: the midway, and it says so.
  if (!id) return { src: "/illustrations/sale/midway.svg", alt: "Drawing of a carnival midway" };
  return { src: `/illustrations/${CATEGORY.has(id) ? "categories" : "sale"}/${id}.svg`, alt: `Drawing of this kind of equipment: ${name}` };
};
export function artOf(l: Pick<SaleListing, "title" | "section">): SaleArt {
  const { kind, sure } = kindOf(l);
  return artFor(sure || kind.id in BY_KIND ? kind.id : "", kind.name);
}
