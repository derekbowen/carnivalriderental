/**
 * A real photo of the same kind of thing for a party rental item (src/lib/photos). The companies' own photos belong to
 * them and stay out, so the page says the photo is not the item itself. A kind without a photo that fits shows a real
 * photo from an event (never a drawing, founder decision 2026-12-31), and the page says that is what it is.
 */
import { photoAmong, photoFor, type LibraryPhoto } from "../photos";

export interface PartyPhoto extends LibraryPhoto {
  /** "same": the same kind of thing. "alike": something close. "scene": a photo from an event, for things without a photo of their own kind. */
  match: "same" | "alike" | "scene";
}

/** Kinds whose photos have another name than the kind. A kind without a line uses its own name. */
const BY_TYPE: Record<string, readonly string[]> = {
  "midway-and-booth-games": ["game-stand"], "swinging-pirate-ship": ["pirate-ship"], "zipper-style-ride": ["zipper"],
  "trackless-train": ["trackless-train", "park-train"], "tilt-ride": [], wizzer: ["octopus"], scrambler: ["octopus"], 
  "obstacle-courses": ["obstacle-course"], "dry-slides": ["inflatable-slide"], "water-slides": ["inflatable-slide"],
  "laser-tag-and-laser-mazes": ["laser-tag"],
};
/** Kinds whose photo is something close, not the same thing: one stand for 1,600 booth games. */
const ALIKE = new Set(["midway-and-booth-games", "wizzer", "scrambler", "water-slides"]);

type Rule = readonly [RegExp, readonly string[] | null, "alike"?];
/** Kinds where one photo can't stand for all: the item's name decides. The first line that fits wins; null means none fits. */
const BY_NAME: Record<string, readonly Rule[]> = {
  "food-carts-and-machines": [
    [/\b(bags?|cups?|syrups?|flavou?rs?|mix|straws?|servings?|seeds?|packs?|pre-?packaged|each|vip|plan|charbroil\w*|burners?|kernels|portions?|refills?|suppl(y|ies)|attachment|cones?|slide|side ?wall|floss|sugar|covers?|lid|pail|holders?|castle|bounce|club|jumper|boxes|blocks?|arch|big top|\d+ ?x ?\d+)\b|\d-?in-?1/i, null],
    [/cotton ?candy (booth|stand)/i, ["cotton-candy-stand"]], [/no popper/i, ["popcorn-stand"], "alike"], [/(churro|pretzel).*(trailer|stand|booth)/i, ["cotton-candy-stand"], "alike"], [/kettle corn(?!.*(booth|stand|stall|trailer))/i, ["kettle-corn"], "alike"],
    [/(pop ?corn|kettle corn|cotton ?candy|sno)(?!.*machine).*(booth|stand|stall|trailer)/i, ["popcorn-stand"]], [/pop ?corn/i, ["popcorn"]], [/cotton ?candy/i, ["cotton-candy"]],
    [/funnel ?cake.*(booth|stand|trailer)/i, ["funnel-cake"]], [/\bgrill\b(?!.*(roller|machine))(?<!(roller|flat-?top|hot ?dog).*)/i, ["trailer-grill"], "alike"], [/food truck/i, ["food-truck"]],
    [/(concession|food|nacho|lemonade|funnel|corn ?dog).*(trailer|stand|booth)/i, ["food-stand"], "alike"],
  ],
  "arcade-games": [
    [/table tennis|ping ?pong|inflatable|shipping|instructional|punching|boxer|basketball|hockey|whack|mole|gator/i, null], [/skee/i, ["skee-ball"]], [/arcade|racing|daytona|multicade|centipede|pac-?man|galaga|cabinet/i, ["arcade"]], [/pinball|machine/i, ["arcade"], "alike"],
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
  "dance-floors-podiums-and-cages": [[/podium|cage|pole|underneath|wrap|hockey|sub ?floor|\bled\b|infinit/i, null], [/light|mirror|pixel|glow|che[ckq]|black|white|slate|vinyl|outdoor|grass|turf|liquid|starli/i, ["dance-floor"], "alike"], [/dance ?floor/i, ["dance-floor"]]],
  "axe-archery-and-target-games": [[/^(?=.*(axe|hatchet|tomahawk)).*(inflatable|velcro|sticky|foam|soccer|snow|dart|basketball)/i, null], [/^(?=.*(axe|hatchet|tomahawk)).*(mobile|portable|trailer)/i, ["axe-throwing"]], [/\baxes?\b|hatchet|tomahawk/i, ["axe-throwing"], "alike"],
    [/inflatable|hover|velcro|tag\b|gun|shooting|duck hunt knock/i, null], [/s\.?a\.?f\.?e|gravity|knock|arcade|tag|darts|combo|battle|strike zone|gallery|zombie|hunt/i, ["archery"], "alike"], [/archery/i, ["archery"]]],
  "foam-parties": [[/sign|goggles|solution|gel|powder|resources|fluid|liquid|concentrate|board|cups?\b|mat\b|sumo|slide|slip/i, null], [/part(y|ies)|pit/i, ["foam"]], [/machine|cannon|blaster/i, ["foam"], "alike"]],
  "bar-and-table-games": [[/human|giant|inflatable|felt|cover|bumper/i, null], [/foos ?ball(?=.*(\bled\b|glow|22|8 (person|player)|12.?(ft|'|\u2019|\u2032)|extra large|jumbo))|(\bled\b|glow|22|8 (person|player)|12.?(ft|'|\u2019|\u2032)|extra large|jumbo).*foos ?ball/i, ["foosball"], "alike"], [/foos ?ball/i, ["foosball"]],
    [/(\bled\b|glow).*(pool table|billiard)/i, ["pool-table"], "alike"], [/pool table|billiard/i, ["pool-table"]]],
  "interactive-inflatables": [[/sumo/i, ["sumo-suits"]], [/axe|human|boxing|bungee run|combo|wrecking/i, null], [/joust|gladiator/i, ["jousting"], "alike"], [/\bdarts?\b/i, ["inflatable-darts"]]],
  soccer: [[/human/i, null], [/\bdarts?\b/i, ["inflatable-darts"]]],
  "giant-games": [[/inflatable|basket|hoop|shoot/i, null], [/connect ?-?(4|four)|(four|4) in a row/i, ["giant-games"]], [/jenga|tumbl|tower|timber/i, ["tumble-tower"]], [/bean ?bag/i, ["cornhole"], "alike"], [/corn ?hole|baggo/i, ["cornhole"]]],
  "furniture-and-lounge": [
    [/hi(gh)? ?-?top.*round|round.*hi(gh)? ?-?top/i, ["round-tables"], "alike"],
    [/license|trash|plate cover|(centerpiece|vase|flower|floral).*(chair|arch|balloon|band|column|wall)|(chair|arch|balloon|band|column|wall).*(centerpiece|vase|flower|floral)/i, null],
    [/centerpiece|\bvases?\b|flowers?\b|floral/i, ["centerpiece"], "alike"],
    [/cloth\b|cloths\b|linen|runner|skirt|overlay|topper/i, ["table-setting-2011634102"], "alike"],
    [/napkin|plates?\b|charger|flatware|silverware|glassware|goblet/i, ["table-setting"], "alike"],
    [/lounge|sofa|couch|loveseat|ottoman|throne|\bled\b|glow|bars?\b|poker|cake|cooler|crib|high ?chair|cover|sash|spandex|drape|set ?up|kid|child|toddler|glass|acrylic|picnic|coffee|side table|serpentine|buffet/i, null],
    [/(farm|harvest|wood).*(cocktail|baby|marquee|chair|skinny|half.?round)|(cocktail|baby|marquee|skinny|half.?round).*(farm|harvest|wood)/i, null],
    [/farm|harvest|king'?s? table|dining table/i, ["dining-table"], "alike"],
    [/wood(en)? .*round|round.* wood/i, ["round-tables"], "alike"], [/wood(en)? .*table/i, ["tent-tables-chairs"], "alike"],
    [/cocktail|cabaret|high ?boy|hi(gh)? ?-?top|bistro/i, null],
    [/lawn chair|adirondack|patio chair/i, ["lawn-chairs"], "alike"],
    [/round.*table|table.*round/i, ["round-tables"]], [/round/i, null],
    [/chiavari|stool|metal chairs?$/i, null], [/(garden|resin|folding).*padded|padded.*(garden|resin|folding)/i, ["tent-tables-chairs"], "alike"], [/banquet chair|padded chair/i, ["banquet-tables"], "alike"],
    [/folding|banquet|rectang|standard|resin|plastic|(6|8|six|eight) ?-?(ft|foot|feet|'|\u2019|\u2032).*table|tables? (&|and|with|w\/).*chairs?/i, ["tent-tables-chairs"]],
    [/^((white|black|brown|gold|silver|blue|red|natural|clear|ivory|gr[ae]y|rental) )?(tables?|chairs?)[ ,(]*(white|black|brown|gold|silver|blue|red|natural|clear|ivory|gr[ae]y)?\)?$/i, ["tent-tables-chairs"], "alike"],
  ],
  "tents-barriers-and-support": [
    [/fan\b|fans\b|wall|anchor|pole cover|light|door|accessor|side\b|mist|heat|air|inflat|leg\b|weight|gutter|generator|floor|stake|stanchion|fence|barric|clear|install|liner|drape|booth|bounce|barrel|chart/i, null],
    [/pop ?-?up|e-?z ?up|\b10 ?'? ?x ?(10|15|20)\b/i, ["canopy"]], [/tents?\b|canop(y|ies)/i, ["tent"]],
  ],
  "staging-and-trussing": [[/show\b|magic|mentalis|illusion|skirt|stair|step|rail|panel|podium|lectern|lattice|cake|mirror|monitor|booth|bleacher|poker|tower|post|ramp|pool/i, null], [/concert|mobile stage/i, ["stage"]], [/stage|staging|truss/i, ["stage"], "alike"]],
  "sound-lighting-and-screens": [[/movie|cinema|drive-?in|outdoor screen|inflatable screen/i, null], [/christmas tree|tree wrap/i, ["christmas-lights-army-a55b5999"], "alike"], [/christmas/i, ["christmas-lights"], "alike"], [/globe|edison|bistro|cafe light|market light/i, ["string-lights"], "alike"], [/string/i, ["string-lights"]], [/karaoke|yard/i, null], [/stage light|line array|concert|moving head|light show|truss|led wall/i, ["stage"], "alike"]],
  elephants: [[/./, ["elephants"], "alike"]],
  "mazes-and-walk-throughs": [[/inflatable/i, null], [/haunted|mansion/i, ["haunted-house"], "alike"], [/hedge/i, ["maze"], "alike"]],
  "casino-tables-and-equipment": [[/key ?chain|chips?\b|cards?\b|legal|money|dress|inflatable|\bslots?\b|cashier|condom|dart|movie|part(y|ies)\b/i, null], [/./, ["casino"], "alike"]],
  "prize-wheels-and-money-booths": [[/money|cash/i, null], [/^(?=.*wheel).*(digital|\bled\b|8.?foot|giant|boxing|plinko)/i, ["prize-wheel"], "alike"], [/wheel/i, ["prize-wheel"]]],
  "spinning-teacups": [[/tea ?-?cups?/i, ["tea-cups"]], [/./, ["tea-cups"], "alike"]],
  "simulators-and-virtual-reality": [[/golf|soccer|coaster|flight|motorcycle|surf|\bski\b/i, null], [/arcade|snowmobile|\batv\b|hard drivin|tokyo drift/i, ["arcade"], "alike"], [/driv|rac(e|ing)|\bcars?\b/i, ["driving-simulator"], "alike"]],
  "mechanical-ride-ons": [[/swing|rocket|pony|horse|meltdown/i, null], [/mechanical/i, ["mechanical-bull"], "alike"]],
  "entertainers-and-characters": [[/inflatable|sleigh|suit|letter/i, null], [/santa|mrs\.? claus/i, ["santa"]], [/clown/i, ["clown"]]],
  "props-and-decor": [[/chair|arch\b|balloon|\bband|column|wall/i, null], [/centerpiece|floral|flowers?\b/i, ["centerpiece"], "alike"], [/christmas tree|tree wrap/i, ["christmas-lights-army-a55b5999"], "alike"], [/christmas.*light|light.*christmas/i, ["christmas-lights"], "alike"]],
};
/** What a thing without a photo of its own kind shows: an event where such things are used. The page says it isn't the item. */
const SCENE: Record<string, readonly string[]> = Object.fromEntries((
  [
    [["inflatables"], "bounce-houses water-slides dry-slides obstacle-courses interactive-inflatables giant-inflatable-displays mazes-and-walk-throughs"],
    [["basketball-hoop", "game-stand", "inflatables"], "basketball"],
    [["inflatables", "game-stand", "bounce-house"], "football soccer baseball hockey-and-winter-sports axe-archery-and-target-games racing-games reaction-games laser-tag-and-laser-mazes strength-testers-and-novelty-machines human-claw-machines free-fall-and-rappel"],
    [["banquet-tables", "round-tables", "tent-tables-chairs"], "furniture-and-lounge"],
    [["banquet-tables", "centerpiece", "string-lights", "table-setting", "tent-tables-chairs"], "props-and-decor signs-and-banners photo-booths-and-photo-experiences"],
    [["tent", "canopy", "tent-tables-chairs", "midway"], "tents-barriers-and-support"],
    [["stage", "string-lights"], "sound-lighting-and-screens staging-and-trussing special-effects game-shows-and-trivia entertainers-and-characters scoreboards-and-timers"],
    [["dance-floor"], "dance-floors-podiums-and-cages"],
    [["popcorn-stand", "cotton-candy-stand", "food-stand", "corn-stand"], "food-carts-and-machines"],
    [["lemonade", "drink-stand", "food-stand"], "drink-dessert-and-candy-stations"],
    [["foosball", "pool-table"], "bar-and-table-games"], [["giant-games", "cornhole", "tumble-tower"], "giant-games"],
    [["arcade", "skee-ball"], "arcade-games simulators-and-virtual-reality"], [["mini-golf"], "golf"], [["foam"], "foam-parties"], [["casino"], "casino-tables-and-equipment"],
    [["prize-wheel", "game-stand"], "prize-wheels-and-money-booths"], [["petting-zoo"], "live-animals-and-hay-rides"], [["water-slide"], "water-games-and-attractions"],
  ] as [string[], string][]
).flatMap(([topics, types]) => types.split(" ").map((t) => [t, topics])));

/** Names that aren't the thing itself: parts, fees, services and papers. They get the photo from an event. */
const NOT_THE_THING = /\b(permit|calculator|tent jacks?|ballasts?|forklift|fees?|attendant per|per hour|throne|backdrops?|banners?$|buy or rent|where to|heater)\b/i;

export function partyPhoto(type: string, key: string, name = ""): PartyPhoto {
  const rule = NOT_THE_THING.test(name) ? undefined : /chandelier/i.test(name) ? ([/./, ["chandelier"], "alike"] as Rule) : BY_NAME[type]?.find(([re]) => re.test(name));
  const topics = BY_NAME[type] || rule || NOT_THE_THING.test(name) ? rule?.[1] : (BY_TYPE[type] ?? [type]);
  const found = topics ? photoFor(topics, key) : null;
  if (found) return { ...found, match: rule?.[2] ?? (ALIKE.has(type) ? "alike" : "same") };
  return { ...photoAmong(SCENE[type] ?? ["midway"], key), match: "scene" };
}
/** One photo that stands for a whole kind, on its own page and in the lists of kinds. */
const FACE: Record<string, readonly string[]> = {
  "food-carts-and-machines": ["popcorn"], "furniture-and-lounge": ["tent-tables-chairs"], "tents-barriers-and-support": ["tent"], "sound-lighting-and-screens": ["stage"], "staging-and-trussing": ["stage"],
  "giant-games": ["giant-games"], "bar-and-table-games": ["pool-table"], "arcade-games": ["arcade"], golf: ["mini-golf"], "climbing-walls": ["climbing-wall"], "bumper-cars": ["bumper-cars"], "ferris-wheel": ["ferris-wheel"],
  "zip-lines": ["zip-line"], "dunk-tanks": ["dunk-tank"], "mechanical-bulls": ["mechanical-bull"],
  "live-animals-and-hay-rides": ["petting-zoo"], "booths-and-midway-equipment": ["ticket-box"], "more-kiddie-rides": ["kiddie-cars"],
  "bounce-houses": ["bounce-house"], "chair-swing-ride": ["swings"], "bungee-and-spin": ["bungee-trampoline"], "dance-floors-podiums-and-cages": ["dance-floor"], "axe-archery-and-target-games": ["archery"], "foam-parties": ["foam"],
  "prize-wheels-and-money-booths": ["prize-wheel"], "casino-tables-and-equipment": ["casino"], "spinning-teacups": ["tea-cups"], "simulators-and-virtual-reality": ["driving-simulator"],
};
const FACE_ALIKE = new Set(["golf", "staging-and-trussing", "sound-lighting-and-screens", "axe-archery-and-target-games", "casino-tables-and-equipment", "simulators-and-virtual-reality"]);
export function typePhoto(type: string): PartyPhoto {
  const face = FACE[type] ? photoFor(FACE[type], type) : null;
  return face ? { ...face, match: FACE_ALIKE.has(type) ? "alike" : "same" } : partyPhoto(type, type);
}
/** On the picture itself, so nobody takes it for the item. */
export const PARTY_TAG: Record<PartyPhoto["match"], string> = { same: "Same kind, not this one", alike: "Similar, not this one", scene: "Not this one" };
export const PARTY_CAPTION: Record<PartyPhoto["match"], string> = {
  same: "The same kind of thing, not this one. Ask the company for photos.",
  alike: "Something similar, not this one. Ask the company for photos.",
  scene: "A photo from an event, not this item. Ask the company for photos.",
};
