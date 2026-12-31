/**
 * A real photo of the same kind of thing for a party rental item (src/lib/photos). The companies' own photos belong to
 * them and stay out, so the page says the photo is not the item itself. Null while the library has nothing that fits:
 * the page then keeps our drawing.
 */
import { photoFor, type LibraryPhoto } from "../photos";

export interface PartyPhoto extends LibraryPhoto {
  /** "same": the same kind of thing. "alike": something close. "scene": inflatables at an event, for inflatables without a photo of their own kind. */
  match: "same" | "alike" | "scene";
}

/** Kinds whose photos have another name than the kind. A kind without a line uses its own name. */
const BY_TYPE: Record<string, readonly string[]> = {
  "midway-and-booth-games": ["game-stand"], "swinging-pirate-ship": ["pirate-ship"], "zipper-style-ride": ["zipper"],
  "trackless-train": ["trackless-train", "park-train"], "tilt-ride": ["tilt-a-whirl"],
  "obstacle-courses": ["obstacle-course"], "dry-slides": ["inflatable-slide"], "water-slides": ["inflatable-water-slide"],
  "laser-tag-and-laser-mazes": ["laser-tag"],
};
/** Kinds whose photo is something close, not the same thing: one stand for 1,600 booth games. */
const ALIKE = new Set(["midway-and-booth-games"]);

type Rule = readonly [RegExp, readonly string[] | null, "alike"?];
/** Kinds where one photo can't stand for all: the item's name decides. The first line that fits wins; null means none fits. */
const BY_NAME: Record<string, readonly Rule[]> = {
  "food-carts-and-machines": [
    [/\b(bags?|cups?|syrups?|flavou?rs?|mix|straws?|servings?|seeds?|packs?|pre-?packaged|kernels|portions?|refills?|suppl(y|ies)|attachment|cones?|slide|side ?wall|floss|sugar|covers?|lid|pail|holders?|castle|bounce|club|jumper|boxes|blocks?|arch|big top|\d+ ?x ?\d+)\b|\d-?in-?1/i, null],
    [/(pop ?corn|kettle corn|cotton ?candy|sno)(?!.*machine).*(booth|stand|stall|trailer)/i, ["popcorn-stand"]], [/pop ?corn|kettle corn/i, ["popcorn"]], [/cotton ?candy/i, ["cotton-candy"]],
    [/funnel ?cake.*(booth|stand|trailer)/i, ["funnel-cake"]], [/\bgrill\b(?!.*(roller|machine))(?<!(roller|flat-?top|hot ?dog).*)/i, ["trailer-grill"], "alike"], [/food truck/i, ["food-truck"]],
    [/(concession|food|churro|nacho|pretzel|lemonade|funnel|corn ?dog).*(trailer|stand|booth)/i, ["food-stand"]],
  ],
  "arcade-games": [
    [/inflatable|shipping|instructional|punching|boxer|basketball|hockey|whack|mole|gator/i, null], [/skee/i, ["skee-ball"]], [/arcade|racing|daytona|multicade|centipede|pac-?man|galaga|cabinet/i, ["arcade"]], [/pinball|machine/i, ["arcade"], "alike"],
  ],
  golf: [[/mini.?(golf|putt)|putt.?putt|miniature/i, ["mini-golf"], "alike"]],
  "climbing-walls": [[/inflatable|slide|three-?piece|dual|element|obstacle/i, ["climbing-wall"], "alike"], [/wall|climb|tower/i, ["climbing-wall"]]],
  "bounce-houses": [[/ball pit|festival$/i, null], [/playland|play ?ground|toddler|sports?\b|arena/i, ["bounce-house"], "alike"], [/./, ["bounce-house"]]],
  "chair-swing-ride": [[/pirate|sleigh|rock$/i, null], [/./, ["swings"]]],
  "zip-lines": [[/inflatable|amazon|avalanche|tidal|wacky/i, ["zip-line"], "alike"], [/./, ["zip-line"]]],
  "dunk-tanks": [[/heater|chair|fund/i, null], [/./, ["dunk-tank"]]],
  "mechanical-bulls": [[/shark|dog|football|corn|surf|ball\b|dino|reindeer|pumpkin/i, ["mechanical-bull"], "alike"], [/./, ["mechanical-bull"]]],
  "bumper-cars": [[/boat/i, ["bumper-boats"]], [/inflatable|led\b|winter|ice\b|kaboom|wow|little|kid/i, ["bumper-cars"], "alike"], [/./, ["bumper-cars"]]],
  "ferris-wheel": [[/kid|mini|\bjr|junior|\b1[0-9] ?(ft|'|\u2019)/i, ["kiddie-ferris-wheel", "ferris-wheel"]], [/./, ["ferris-wheel"]]],
  "live-animals-and-hay-rides": [[/petting|goat|chicken/i, ["petting-zoo"]]],
  "booths-and-midway-equipment": [[/side ?wall|inflatable|drum|dispenser|arch\b|combo/i, null], [/ticket/i, ["ticket-box"]], [/(carnival|game|midway).*(booth|tent)/i, ["game-stand"], "alike"]],
  "more-kiddie-rides": [
    [/mechanical|rodeo|cowboy|multi-?ride|parachute|kite/i, null], [/swing/i, ["swings"]], [/pirate/i, ["pirate-ship"]], [/plane|helicopter|\bjets?\b|sky ?fighter/i, ["kiddie-planes"]], [/fire ?truck|\bcars?\b|jeep|wheel racers/i, ["kiddie-cars"], "alike"], [/elephant|penguin|alligator/i, ["elephants"], "alike"],
  ],
  "giant-inflatable-displays": [[/dancer|tube ?m[ae]n|waving/i, ["air-dancer"]]],
  "bungee-and-spin": [[/gyro(?!s)|space ?ball|orbitron/i, ["gyroscope"]], [/bungee|bungy|trampoline/i, ["bungee-trampoline"]]],
  "dance-floors-podiums-and-cages": [[/led\b|light|mirror|pixel|glow|podium|cage|che[ckq]|underneath|black|white|slate|vinyl|wrap|outdoor|grass|turf|infinity|liquid|starli|hockey|sub ?floor/i, null], [/dance ?floor/i, ["dance-floor"]]],
  "axe-archery-and-target-games": [[/inflatable|hover|velcro|tag\b|axe|gun|shooting/i, null], [/safe|gravity|knock|arcade|tag/i, ["archery"], "alike"], [/archery/i, ["archery"]]],
  "foam-parties": [[/sign|goggles|solution|gel|powder|resources|fluid|liquid|concentrate|board|cups?\b|mat\b|sumo|slide|slip/i, null], [/part(y|ies)|pit/i, ["foam"]], [/machine|cannon|blaster/i, ["foam"], "alike"]],
  "bar-and-table-games": [[/human|giant|inflatable|felt|cover/i, null], [/pool table|billiard/i, ["pool-table"]]],
  "interactive-inflatables": [[/sumo/i, ["sumo-suits"]], [/axe|human/i, null], [/\bdarts?\b/i, ["inflatable-darts"]]],
  soccer: [[/human/i, null], [/\bdarts?\b/i, ["inflatable-darts"]]],
  "giant-games": [[/inflatable|basket|hoop|shoot/i, null], [/connect ?-?(4|four)|(four|4) in a row/i, ["giant-games"]], [/jenga|tumbl|tower|timber/i, ["tumble-tower"]], [/bean ?bag/i, ["cornhole"], "alike"], [/corn ?hole|baggo/i, ["cornhole"]]],
  "furniture-and-lounge": [
    [/cloth|linen|runner|skirt|cover|drape|topper|sash|overlay|spandex|throne|chiavari|cocktail|cabaret|side table|coffee|glass|acrylic|lounge|sofa|cake|buffet|picnic|kid|child|toddler|led\b|bar\b|poker|high ?boy|set ?up|centerpiece|napkin|plate|serpentine|farm/i, null],
    [/hi(gh)? ?-?top.*round|round.*hi(gh)? ?-?top/i, ["round-tables"], "alike"], [/round.*table|table.*round/i, ["round-tables"]], [/round/i, null],
    [/folding|banquet|rectang|standard|resin|plastic|(6|8|six|eight) ?-?(ft|foot|feet|'|\u2019|\u2032).*table|tables? (&|and|with|w\/).*chairs?/i, ["tent-tables-chairs"]],
  ],
  "tents-barriers-and-support": [
    [/fan\b|fans\b|wall|anchor|pole cover|light|door|accessor|side\b|mist|heat|air|inflat|leg\b|weight|gutter|generator|floor|stake|stanchion|fence|barric|clear|install|liner|drape|booth|bounce|barrel|chart/i, null],
    [/pop ?-?up|e-?z ?up|\b10 ?'? ?x ?(10|15|20)\b/i, ["canopy"]], [/tents?\b|canop(y|ies)/i, ["tent"]],
  ],
  "staging-and-trussing": [[/show\b|magic|mentalis|illusion|skirt|stair|step|rail|panel|podium|lectern|lattice|cake|mirror|monitor|booth|bleacher|poker|tower|post|ramp|pool/i, null], [/concert|mobile stage/i, ["stage"]], [/stage|staging|truss/i, ["stage"], "alike"]],
  "sound-lighting-and-screens": [[/karaoke|string|globe|edison|bistro|yard/i, null], [/stage light|line array|concert|moving head|light show|truss|led wall/i, ["stage"], "alike"]],
  elephants: [[/./, ["elephants"], "alike"]],
};
/** Inflatables without a photo of their own kind show inflatables at an event, and the page says that is what it is. */
const INFLATABLE = new Set(["bounce-houses", "water-slides", "dry-slides", "obstacle-courses", "interactive-inflatables", "giant-inflatable-displays"]);

/** Names that aren't the thing itself: parts, fees, services and papers. No photo for them. */
const NOT_THE_THING = /\b(permit|calculator|tent jacks?|ballasts?|chandelier|forklift|fees?|attendant per|per hour|throne|backdrops?|banners?$|buy or rent|where to|heater)\b/i;

export function partyPhoto(type: string, key: string, name = ""): PartyPhoto | null {
  if (NOT_THE_THING.test(name)) return null;
  const rule = BY_NAME[type]?.find(([re]) => re.test(name));
  const topics = BY_NAME[type] ? rule?.[1] : (BY_TYPE[type] ?? [type]);
  const found = topics ? photoFor(topics, key) : null;
  if (found) return { ...found, match: rule?.[2] ?? (ALIKE.has(type) ? "alike" : "same") };
  const scene = INFLATABLE.has(type) ? photoFor(["inflatables"], key) : null;
  return scene && { ...scene, match: "scene" };
}
/** One photo that stands for a whole kind, on its own page and in the lists of kinds. */
const FACE: Record<string, readonly string[]> = {
  "food-carts-and-machines": ["popcorn"], "furniture-and-lounge": ["tent-tables-chairs"], "tents-barriers-and-support": ["tent"], "sound-lighting-and-screens": ["stage"], "staging-and-trussing": ["stage"],
  "giant-games": ["giant-games"], "bar-and-table-games": ["pool-table"], "arcade-games": ["arcade"], golf: ["mini-golf"], "climbing-walls": ["climbing-wall"], "bumper-cars": ["bumper-cars"], "ferris-wheel": ["ferris-wheel"],
  "zip-lines": ["zip-line"], "dunk-tanks": ["dunk-tank"], "mechanical-bulls": ["mechanical-bull"],
  "live-animals-and-hay-rides": ["petting-zoo"], "booths-and-midway-equipment": ["ticket-box"], "more-kiddie-rides": ["kiddie-cars"],
  "bounce-houses": ["bounce-house"], "chair-swing-ride": ["swings"], "bungee-and-spin": ["bungee-trampoline"], "dance-floors-podiums-and-cages": ["dance-floor"], "axe-archery-and-target-games": ["archery"], "foam-parties": ["foam"],
};
const FACE_ALIKE = new Set(["golf", "staging-and-trussing", "sound-lighting-and-screens", "axe-archery-and-target-games"]);
export function typePhoto(type: string): PartyPhoto | null {
  const face = FACE[type] ? photoFor(FACE[type], type) : null;
  return face ? { ...face, match: FACE_ALIKE.has(type) ? "alike" : "same" } : partyPhoto(type, type);
}
/** On the picture itself, so nobody takes it for the item. */
export const PARTY_TAG: Record<PartyPhoto["match"], string> = { same: "Same kind, not this one", alike: "Similar, not this one", scene: "Not this one" };
export const PARTY_CAPTION: Record<PartyPhoto["match"], string> = {
  same: "The same kind of thing, not this one. Ask the company for photos.",
  alike: "Something similar, not this one. Ask the company for photos.",
  scene: "Inflatables at an event, not this one. Ask the company for photos.",
};
