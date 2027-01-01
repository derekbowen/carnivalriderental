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
  "trackless-train": ["trackless-train", "park-train"], "tilt-ride": ["tilt-a-whirl"], wizzer: ["octopus"],
};
/** Kinds whose photo is something close, not the same thing: one stand for 1,600 booth games. */
const ALIKE = new Set(["midway-and-booth-games", "wizzer"]);

type Rule = readonly [RegExp, readonly string[] | null, "alike"?];
/** Kinds where one photo can't stand for all: the item's name decides. The first line that fits wins; null means none fits. */
const BY_NAME: Record<string, readonly Rule[]> = {
  "water-slides": [[/dunk tank/i, null], [/^(?!.*(water ?slides?|with(?! (no |a |the )?pool)|w\/(?! ?pool)|\+|combo|vertical|plunge|falls)).*slip\b/i, ["slip-and-slide"]], [/obstacle/i, ["obstacle-course"], "alike"], [/combo|bounce|jumper|castle/i, ["bounce-combo"], "alike"], [/\bdry\b/i, ["inflatable-slide"]], [/./, ["water-slide-inflatable"]]],
  "dry-slides": [[/fiberglass|giant slide\)|super fun slide/i, ["giant-slide"]], [/combo/i, ["bounce-combo"], "alike"], [/^(?!.*(\bdry\b|no (water|pool)|without)).*(\bwet\b|water|pool|splash)/i, ["water-slide-inflatable"]], [/./, ["inflatable-slide"]]],
  "obstacle-courses": [[/football throwing|cantina/i, null], [/./, ["obstacle-course"]]],
  "water-games-and-attractions": [[/^(?!.*(criss|cross|shark)).*(water (gun fun|race|gun comp))/i, ["water-race"]]],
  "midway-and-booth-games": [[/wh?ac.?k?.a.?mole/i, ["whac-a-mole"]], [/water ?(gun|race)|squirt/i, ["water-race"]], [/shooting gallery|cork gun|bb gun/i, ["shooting-game"], "alike"], [/ring ?toss|ring a bottle/i, ["ring-toss"]], [/skee ?-?ball/i, ["skee-ball"]], [/striker/i, ["high-striker"]], [/corn ?hole/i, ["cornhole"]], [/plinko|wheel|inflatable|velcro/i, ["game-stand"], "alike"], [/./, ["game-stand"], "alike"]],
  "strength-testers-and-novelty-machines": [[/mirror|inflatable|scale|cut ?outs?/i, null], [/kid|mini|junior/i, ["high-striker"], "alike"], [/striker/i, ["high-striker"]], [/strong ?man|strength/i, ["high-striker"], "alike"]],
  "laser-tag-and-laser-mazes": [[/\bvr\b|virtual/i, null], [/laser.*maze/i, ["laser-maze"]], [/inflatable|arena|bunker/i, ["laser-maze"], "alike"]],
  "photo-booths-and-photo-experiences": [[/globe|chair|sleigh|santa|cut ?out|inflatable|\bprops?\b|frame|360|three ?sixty|template|\bpoo\b/i, null], [/back ?drop|screen|wall/i, ["backdrop"], "alike"], [/open ?-?air|booth|selfie|mirror/i, ["photo-booth"]]],
  basketball: [[/inflatable|bungee|giant|jumbo|slam|bounce|slide|combo|connect|press|criss|cross|stars|dunk|human|water/i, null], [/arcade|double|dual|electronic|hoop|shot|shoot/i, null]],
  "special-effects": [[/impersonator|acro|flogo|entertainer|bubble.*(\bman\b|playground|trouble|bowling|gupp|liquid|solution|artist)|bubble (house|wall|tent|room|wash)|bubble.*(balloon|arch)|balloon.*bubble/i, null], [/bubble(?!.*machine).*(part|show)/i, ["bubble-machine"], "alike"], [/bubbles?\b(?!.*(gum|juice|fluid))/i, ["bubble-machine"]], [/fog(?!.*(juice|fluid))|haze|smoke/i, ["fog-machine"]], [/snow ?man|juice|fluid|silent|professional/i, null], [/snow/i, null], [/confetti/i, null]],
  "food-carts-and-machines": [
    [/\b(bags?|cups?|syrups?|flavou?rs?|mix|straws?|servings?|seeds?|packs?|pre-?packaged|each|vip|plan|charbroil\w*|burners?|kernels|portions?|refills?|suppl(y|ies)|attachment|(?<!sno.{0,3})cones?|slide|side ?wall|floss|sugar|covers?|lid|pail|holders?|castle|bounce|club|jumper|boxes|blocks?|kits?|catch|mega pop|burritos?|bubble|domes?|tub|glassware|arch|big top|\d+ ?x ?\d+)\b|\d-?in-?1/i, null],
    [/(snow|sno).?cones?.{0,12}(servings?|syrup|cups|supplies)/i, ["snow-cone"], "alike"], [/cotton ?candy (booth|stand)/i, ["cotton-candy-stand"]], [/no popper/i, ["popcorn-stand"], "alike"], [/(churro|pretzel).*(trailer|stand|booth)/i, ["cotton-candy-stand"], "alike"], [/kettle corn(?!.*(booth|stand|stall|trailer))/i, ["kettle-corn"], "alike"],
    [/sno(?!.*machine).*(booth|stand|stall|trailer)/i, ["popcorn-stand"], "alike"], [/(pop ?corn|kettle corn|cotton ?candy)(?!.*machine).*(booth|stand|stall|trailer)/i, ["popcorn-stand"]], [/nacho.*(tray|pack|extra)/i, null], [/vending.*pop ?corn|pop ?corn.*vending/i, ["popcorn"], "alike"], [/vending/i, null], [/pop ?corn/i, ["popcorn"]], [/cotton ?candy/i, ["cotton-candy"]],
    [/funnel ?cake.*(booth|stand|trailer)/i, ["funnel-cake"]], [/\bgrill\b(?!.*(roller|machine))(?<!(roller|flat-?top|hot ?dog).*)/i, ["trailer-grill"], "alike"], [/food truck/i, ["food-truck"]],
    [/(concession|food|nacho|lemonade|funnel|corn ?dog).*(trailer|stand|booth)/i, ["food-stand"], "alike"], [/sno|shaved? ice/i, ["snow-cone"], "alike"], [/slush|margarita(?!.*glass)|frozen|daiquiri/i, ["slush-machine"]], [/nacho/i, ["nachos"], "alike"], [/hot ?dog/i, null],
  ],
  "arcade-games": [
    [/^(?!.*(inflatable|human)).*(wh?ac.?k?|zap).a.?mole/i, ["whac-a-mole"]], [/table tennis|ping ?pong|inflatable|shipping|instructional|punching|boxer|basketball|hockey|whack|mole|gator/i, null], [/skee.*(trailer|booth)/i, ["skee-ball-stand"]], [/skee/i, ["skee-ball"]], [/claw|crane|grabber/i, ["arcade-2017711573"], "alike"], [/arcade|racing|daytona|multicade|centipede|pac-?man|galaga|cabinet/i, ["arcade"]], [/pinball|machine/i, ["arcade"], "alike"],
  ],
  "drink-dessert-and-candy-stations": [[/evaporative|air|tables?\b|game|slide|glassware/i, null], [/cooler|ice chest|igloo/i, null], [/hot bev|\burn\b|cambro/i, ["drink-dispenser"], "alike"], [/dispens/i, ["drink-dispenser"]], [/fountain|fondue/i, ["chocolate-fountain"]], [/slush|margarita|frozen/i, ["slush-machine"]], [/candy (cart|station)/i, ["candy-buffet"], "alike"], [/candy (bar|buffet)/i, ["candy-buffet"]]],
  golf: [[/mini.?(golf|putt)|putt.?putt|miniature/i, ["mini-golf"], "alike"]],
  "climbing-walls": [[/inflatable|slide|(two|three)-?piece|dual|double|element|obstacle|coconut|tree|island|santa|combo|vertical rush/i, ["climbing-wall"], "alike"], [/wall|climb|tower/i, ["climbing-wall"]]],
  "bounce-houses": [[/ball ?pit|festival$|games|\bgame\b|multicade|for a cause|train( play)? station|\bpub\b|bounce-a-ball|maze|blower|panel|soft ?play|gaga|depot|pros and cons|^(can|how|what|why) |rock wall|\btables?\b|chairs?\b/i, null], [/bungee/i, ["bungee-trampoline"], "alike"], [/obstacle/i, ["obstacle-course"], "alike"], [/^(?!.*(combo|bounce|bouncy|jump|castle|house)).*water ?slide/i, ["water-slide-inflatable"]], [/playland|play ?ground|toddler|sports?\b|arena/i, ["bounce-house"], "alike"], [/combo|slide/i, ["bounce-combo"]], [/./, ["bounce-house"]]],
  "chair-swing-ride": [[/pirate|sleigh|\brock\b/i, null], [/./, ["swings"]]],
  "zip-lines": [[/inflatable|amazon|avalanche|tidal|wacky/i, ["zip-line"], "alike"], [/./, ["zip-line"]]],
  "dunk-tanks": [[/heater|chair|fund/i, null], [/./, ["dunk-tank"]]],
  "mechanical-bulls": [[/props?\b|operator/i, null], [/shark|helmet|dawg|\bhog\b|harley|dog|football|corn|surf|ball\b|dino|reindeer|pumpkin/i, ["mechanical-bull"], "alike"], [/./, ["mechanical-bull"]]],
  "bumper-cars": [[/boat/i, ["bumper-boats"]], [/inflatable|led\b|winter|ice\b|kaboom|wow|little|kid/i, ["bumper-cars"], "alike"], [/./, ["bumper-cars"]]],
  "ferris-wheel": [[/kid|mini|\bjr|junior|\b1[0-9] ?(ft|'|\u2019)/i, ["kiddie-ferris-wheel", "ferris-wheel"]], [/./, ["ferris-wheel"]]],
  "live-animals-and-hay-rides": [[/pony|ponies/i, ["pony"]], [/hay ?ride|wagon/i, ["hay-ride"]], [/petting|goat|chicken/i, ["petting-zoo"]]],
  "booths-and-midway-equipment": [[/side ?wall|inflatable|drum|dispenser|arch\b|combo/i, null], [/ticket/i, ["ticket-box"]], [/(carnival|game|midway).*(booth|tent)/i, ["game-stand"], "alike"]],
  "more-kiddie-rides": [
    [/mechanical|rodeo|cowboy|multi-?ride|parachute|kite/i, null], [/swing/i, ["swings"]], [/pirate/i, ["pirate-ship"]], [/helicopter/i, ["kiddie-helicopters"]], [/plane|\bjets?\b|sky ?fighter/i, ["kiddie-planes"]], [/fire ?truck|\bcars?\b|jeep|wheel racers/i, ["kiddie-cars"], "alike"], [/elephant/i, ["elephants"], "alike"],
  ],
  "giant-inflatable-displays": [[/balloon|chuppah|metal|backdrop/i, null], [/arch\b|arches|archway|entrance/i, ["inflatable-arch"], "alike"], [/dancer|tube ?m[ae]n|waving/i, ["air-dancer"]]],
  "bungee-and-spin": [[/gyro(?!s)|space ?ball|orbitron/i, ["gyroscope"]], [/bungee|bungy|trampoline/i, ["bungee-trampoline"]]],
  "dance-floors-podiums-and-cages": [[/podium|cage|pole|underneath|wrap|hockey|sub ?-?floor|\bled\b|infinit/i, null], [/clear|floral|pool|light|mirror|pixel|glow|che[ckq]|black|white|slate|vinyl|outdoor|grass|turf|liquid|starli/i, ["dance-floor"], "alike"], [/dance ?floor/i, ["dance-floor"]]],
  "axe-archery-and-target-games": [[/shooting gallery/i, ["shooting-game"], "alike"], [/^(?=.*(axe|hatchet|tomahawk)).*(inflatable|velcro|sticky|foam|soccer|snow|dart|basketball)/i, null], [/^(?=.*(axe|hatchet|tomahawk)).*(mobile|portable|trailer)/i, ["axe-throwing"]], [/\baxes?\b|hatchet|tomahawk/i, ["axe-throwing"], "alike"],
    [/inflatable|hover|velcro|tag\b|gun|shooting|duck hunt knock/i, null], [/s\.?a\.?f\.?e|gravity|knock|arcade|tag|darts|combo|battle|strike zone|gallery|zombie|hunt/i, ["archery"], "alike"], [/archery/i, ["archery"]]],
  "foam-parties": [[/sign|goggles|solution|gel|powder|resources|fluid|liquid|concentrate|board|cups?\b|mat\b|sumo|slide|slip/i, null], [/part(y|ies)|pit/i, ["foam"]], [/machine|cannon|blaster/i, ["foam"], "alike"]],
  "bar-and-table-games": [[/human|giant|inflatable|felt|cover|bumper|jumbo.*pong|basketball|fish|water|toss|cups|balls?$/i, null], [/bubble|dome|chexx/i, null], [/(\bled\b|glow).*hockey|hockey.*(\bled\b|glow)/i, ["air-hockey"], "alike"], [/(\bled\b|glow|light|robo|arcade|interactive).*beer ?pong|beer ?pong.*arcade/i, ["beer-pong"], "alike"], [/(\bled\b|glow).*(ping|table tennis)/i, ["ping-pong"], "alike"], [/(\bled\b|glow).*shuffle/i, ["shuffleboard"], "alike"], [/hockey/i, ["air-hockey"]], [/beer ?pong/i, ["beer-pong"]], [/(ping|table tennis).*arcade/i, null], [/ping|table tennis/i, ["ping-pong"]], [/shuffle/i, ["shuffleboard"]], [/bingo/i, ["bingo"]], [/balloon|magnetic/i, ["game-stand"], "alike"], [/electronic|arcade|galaxy|rocket|texas|(\bled\b|glow).*dart/i, ["darts"], "alike"], [/\bdart ?boards?|darts?\b(?!.*(toss|carnival))/i, ["darts"]], [/foos ?ball(?=.*(\bled\b|glow|22|8 (person|player)|12.?(ft|'|\u2019|\u2032)|extra large|jumbo))|(\bled\b|glow|22|8 (person|player)|12.?(ft|'|\u2019|\u2032)|extra large|jumbo).*foos ?ball/i, ["foosball"], "alike"], [/foos ?ball/i, ["foosball"]],
    [/(\bled\b|glow).*(pool table|billiard)/i, ["pool-table"], "alike"], [/pool table|billiard/i, ["pool-table"]]],
  "interactive-inflatables": [[/kixx/i, null], [/^(?!.*(inflatable|human|giant|penguin|table)).*wh?ac.?k?.a.?mole/i, ["whac-a-mole"], "alike"], [/sumo/i, ["sumo-suits"]], [/bubble (soccer|balls?\b|bump)|bumper ball|knocker/i, ["bubble-soccer"]], [/axe|human|boxing|bungee run|combo|wrecking|track|race|bull|hippo/i, null], [/water.*(walk|ball)|walk.*water/i, ["water-walking-balls"]], [/zorb.*(run|rac|soccer|collision|battle|arena)/i, ["zorb-ball"], "alike"], [/zorb|hamster/i, ["zorb-ball"]], [/laser/i, ["laser-maze"], "alike"], [/(climb|rock).*wall/i, ["inflatable-climbing"], "alike"], [/joust|gladiator/i, ["jousting"], "alike"], [/\bdarts?\b/i, ["inflatable-darts"]]],
  soccer: [[/human|foosball|movie/i, null], [/bubble|bumper|knocker|zorb/i, ["bubble-soccer"]], [/\bdarts?\b/i, ["inflatable-darts"]], [/^soccer ?balls?$/i, ["soccer-ball"], "alike"]],
  football: [[/foosball/i, null], [/^footballs?$/i, ["football"], "alike"]],
  baseball: [[/pitching machine/i, ["pitching-machine"]], [/^baseballs?$/i, ["baseball"], "alike"]],
  "giant-games": [[/inflatable|basket|hoop|shoot|human|secret|how to/i, null], [/^(?=.*(\bled\b|glow|light)).*(connect|in a row)/i, ["giant-games"], "alike"], [/^(?=.*(\bled\b|glow|light)).*(jenga|tumbl|tower|timber)/i, ["tumble-tower"], "alike"], [/^(?=.*(\bled\b|glow|light)).*(corn ?hole|baggo|bean ?bag)/i, ["cornhole"], "alike"], [/chess/i, ["giant-chess"]], [/checkers/i, null], [/horse ?shoe/i, null], [/bocce/i, ["bocce"]], [/croquet/i, ["croquet"]], [/beer|pong/i, ["beer-pong"], "alike"], [/ring ?toss/i, ["ring-toss"], "alike"], [/connect ?-?(4|four)|(four|4) in a row/i, ["giant-games"]], [/jenga|tumbl|tower|timber/i, ["tumble-tower"]], [/bean ?bag/i, ["cornhole"], "alike"], [/corn ?hole|baggo/i, ["cornhole"]]],
  "furniture-and-lounge": [
    [/^(?=.*(cocktail|high ?boy|hi(gh)? ?-?top|cabaret|bistro|\bpub\b)).*(table|round)(?!.*(pong|overlay|cover|cloth|linen|spandex|topper|skirt|farm|wood|harvest|marquee|\bled\b|glow|light))(?<!(pong|overlay|cover|cloth|linen|spandex|topper|skirt|farm|wood|harvest|marquee|\bled\b|glow|light).*)/i, ["cocktail-tables"]],
    [/^(?=.*(cocktail|high ?boy|hi(gh)? ?-?top)).*(cover|cloth|linen|spandex)/i, ["cocktail-tables"], "alike"],
    [/license|trash|plate cover|(centerpiece|vase|flower|floral).*(chair|arch|balloon|band|column|wall)|(chair|arch|balloon|band|column|wall).*(centerpiece|vase|flower|floral)/i, null],
    [/satin.*(floral|flower)/i, null], [/cloth(e?s)?\b|tablel?co?l?oth|linen|runner|skirt|overlay|topper/i, ["linen-tables"], "alike"],
    [/umbrella/i, null], [/centerpiece|\bvases?\b|flowers?\b|floral/i, ["centerpiece"], "alike"],
    [/napkin|plates?\b|charger|flatware|silverware|glassware|goblet/i, ["table-setting"], "alike"],
    [/picnic table/i, ["picnic-tables"]], [/high ?chair/i, null], [/lounge|sofa|couch|loveseat|ottoman|throne|\bled\b|glow|bars?\b|poker|cake|cooler|crib|high ?chair|cover|sash|spandex|drape|set ?up|kid|child|toddler|glass|acrylic|picnic|coffee|side table|serpentine|buffet/i, null],
    [/(farm|harvest|wood).*(cocktail|baby|marquee|chair|skinny|half.?round)|(cocktail|baby|marquee|skinny|half.?round).*(farm|harvest|wood)/i, null],
    [/farm|harvest|\bking'?s? table|dining table/i, ["dining-table"], "alike"],
    [/wood(en)? .*round|round.* wood/i, ["round-tables"], "alike"], [/wood(en)? .*table/i, ["tent-tables-chairs"], "alike"],
    [/cocktail|cabaret|high ?boy|hi(gh)? ?-?top|bistro/i, null],
    [/lawn chair|adirondack|patio chair/i, ["lawn-chairs"], "alike"],
    [/half.?(round|moon)|pedestal/i, ["round-tables"], "alike"], [/round.*table|table.*round/i, ["round-tables"]], [/round/i, null],
    [/^(?=.*chiavari).*stool/i, ["bar-stools"], "alike"], [/bamboo/i, ["wood-folding-chairs"], "alike"], [/^(?=.*chiavari).*(cushion|pads?\b|cap)/i, ["chiavari-chairs"], "alike"], [/chiavari/i, ["chiavari-chairs"]], [/bar ?stool/i, ["bar-stools"]], [/stool|metal chairs?$/i, null], [/wood.*folding.*chair|folding.*wood.*chair/i, ["wood-folding-chairs"]], [/(garden|resin|folding).*padded|padded.*(garden|resin|folding)/i, ["tent-tables-chairs"], "alike"], [/banquet chair|padded chair/i, ["banquet-tables"], "alike"],
    [/^(?!.*tables?\b).*(folding|samsonite|plastic|resin).*chairs?/i, ["folding-chairs"]], [/^(?!.*chairs?\b).*(folding|banquet|rectang|plastic|resin|(6|8|six|eight) ?-?(ft|foot|feet|'|\u2019|\u2032)).*tables?/i, ["tent-tables-chairs"], "alike"], [/folding|banquet|rectang|standard|resin|plastic|(6|8|six|eight) ?-?(ft|foot|feet|'|\u2019|\u2032).*table|tables? (&|and|with|w\/).*chairs?/i, ["tent-tables-chairs"]],
    [/^((white|black|brown|gold|silver|blue|red|natural|clear|ivory|gr[ae]y|rental) )?(tables?|chairs?)[ ,(]*(white|black|brown|gold|silver|blue|red|natural|clear|ivory|gr[ae]y)?\)?$/i, ["tent-tables-chairs"], "alike"],
  ],
  "tents-barriers-and-support": [
    [/generator.*(\bkit\b|power box)|extinguisher|generator.*tables?|tables?.*generator|siding|frame only|\bblock\b/i, null], [/(towable|trailer|diesel|\d{2,3} ?kw|\d{5,} ?w|large).*generator|generator.*(towable|trailer|diesel|\d{2,3} ?kw|\d{5,} ?w|large)/i, ["generator"]], [/generator(?!.*(cord|fuel|gas\b|fee))/i, ["generator-small"]], [/tent.*heater|heater.*tent/i, null], [/(patio|mushroom|umbrella|pyramid).*heater|heater.*(patio|mushroom|umbrella|pyramid)/i, ["patio-heater"]], [/propane.*heater/i, ["patio-heater"], "alike"], [/mist(?=.*fan)|fan.*mist/i, ["misting-fan"]], [/mist.*(system|station)/i, ["misting-fan"], "alike"], [/stanchion/i, ["stanchions"]], [/barric|crowd control/i, ["barriers"]], [/hand ?wash.*only/i, null], [/^(?!.*porta.?(potty|john)).*(restroom|bathroom).*(trailer|stall|suite|station trailer)|(luxury|executive|vip)(?!.*porta.?(potty|john)).*(restroom|bathroom)/i, ["restroom-trailer"]], [/restroom|bathroom|toilet|porta.?(potty|john)/i, ["portable-toilets"]],
    [/fan\b|fans\b|wall|anchor|pole cover|light|door|accessor|side\b|mist|heat|air|inflat|leg\b|weight|gutter|generator|floor|stake|stanchion|fence|barric|clear|install|liner|drape|booth|bounce|barrel|chart/i, null],
    [/pop ?-?up|e-?z ?up|\b10 ?'? ?x ?(10|15|20)\b/i, ["canopy"]], [/tents?\b|canop(y|ies)/i, ["tent"]],
  ],
  "staging-and-trussing": [[/show\b|magic|mentalis|illusion|skirt|stair|step|rail|panel|podium|lectern|lattice|cake|mirror|monitor|booth|bleacher|poker|tower|post|ramp|pool/i, null], [/concert|mobile stage/i, ["stage"]], [/stage|staging|truss/i, ["stage"], "alike"]],
  "sound-lighting-and-screens": [[/battle|tower/i, null], [/(movie|cinema|drive-?in|outdoor|inflatable).*(screen|theat)|screen.*(movie|inflatable|outdoor)/i, ["movie-screen"]], [/movie|cinema|drive-?in/i, ["movie-screen"], "alike"], [/projector screen|screen.*projector/i, ["movie-screen"], "alike"], [/projector/i, ["projector"]], [/(speaker|\bpa\b|sound system).*\bmi(c|cro ?phone)|\bmi(c|cro ?phone).*(speaker|\bpa\b|sound system)/i, ["speakers"], "alike"], [/micro ?phone|\bmic\b/i, ["microphone"]], [/silent/i, null], [/disco ?ball girl/i, null], [/disco ?ball|mirror ?ball/i, ["disco-ball"]], [/karaoke/i, ["microphone"], "alike"], [/\bdj\b.*booth/i, ["dj-booth"]], [/\bdj\b/i, ["dj-booth"], "alike"], [/megaphone|bullhorn|speaker stands?/i, null], [/line array|concert speaker/i, ["speakers"]], [/speakers?\b|\bpa\b|sound system/i, ["speakers"], "alike"], [/christmas tree|tree wrap/i, ["christmas-lights-army-a55b5999"], "alike"], [/christmas/i, ["christmas-lights"], "alike"], [/globe|edison|bistro|cafe light|market light/i, ["string-lights"], "alike"], [/string/i, ["string-lights"]], [/yard/i, null], [/stage light|line array|concert|moving head|light show|truss|led wall/i, ["stage-lights", "stage"], "alike"], [/up ?-?light|par can|spot ?light|party light/i, ["stage-lights"], "alike"]],
  elephants: [[/./, ["elephants"], "alike"]],
  "mazes-and-walk-throughs": [[/escape|room|penguin/i, null], [/^(?!.*(haunted|corn|snow|winter|house)).*(inflatable|laser)/i, ["laser-maze"], "alike"], [/fun ?house.*maze|maze.*fun ?house/i, ["fun-house"], "alike"], [/fun ?house/i, ["fun-house"]], [/^(?!.*(inflatable|haunted)).*corn/i, null],  [/haunted|mansion/i, ["haunted-house"], "alike"], [/hedge/i, ["maze"], "alike"]],
  "casino-tables-and-equipment": [[/pinball|^dealers?$|roulette.*(dart|movie)/i, null], [/^(?!.*(inflatable|human|giant)).*slots?\b/i, ["slot-machines"]], [/roulette/i, ["casino"], "alike"], [/black ?jack/i, ["blackjack"], "alike"], [/^(?=.*(\bled\b|glow|lumin|felt)).*(poker|hold.?em)/i, ["poker-table"], "alike"], [/poker (table|top)|hold.?em/i, ["poker-table"]], [/craps/i, ["craps"], "alike"], [/key ?chain|chips?\b|cards?\b|legal|money|dress|inflatable|\bslots?\b|cashier|condom|dart|movie|part(y|ies)\b/i, null], [/./, ["casino"], "alike"]],
  "prize-wheels-and-money-booths": [[/money|cash/i, null], [/^(?=.*wheel).*(digital|\bled\b|8.?foot|giant|boxing|plinko)/i, ["prize-wheel"], "alike"], [/wheel/i, ["prize-wheel"]]],
  "spinning-teacups": [[/tea ?-?cups?/i, ["tea-cups"]], [/./, ["tea-cups"], "alike"]],
  "simulators-and-virtual-reality": [[/^(?!.*arcade).*(\bvr\b|virtual|oculus)/i, ["vr-headset"], "alike"], [/golf|soccer|coaster|flight|motorcycle|surf|\bski\b/i, null], [/arcade|snowmobile|\batv\b|hard drivin|tokyo drift/i, ["arcade"], "alike"], [/driv|rac(e|ing)|\bcars?\b/i, ["driving-simulator"], "alike"]],
  "mechanical-ride-ons": [[/swing|rocket|pony|horse|meltdown/i, null], [/mechanical/i, ["mechanical-bull"], "alike"]],
  "entertainers-and-characters": [[/inflatable|sleigh|suit|letter|staff|attendant/i, null], [/stilt/i, null], [/juggl/i, null], [/magic/i, null], [/caricatur/i, null], [/\bdj\b|disc jockey/i, ["dj-booth"], "alike"], [/maze|igloo|costume|express|village|hologra|shoot|balloon|ballon|\belf\b/i, null], [/arch\b|globe|station|backdrop|workshop|nutcracker|striker|\bgame|fun ?house|lanes?\b|panel|big mouth|characters \(/i, null], [/santa|mrs\.? claus/i, ["santa"]], [/clown/i, ["clown"]]],
  "props-and-decor": [[/helium|tank|propane|kit\b/i, null], [/backdrop|drape/i, ["backdrop"], "alike"], [/balloon.*(arch|column|garland|decor|wall)/i, ["balloon-decor"]], [/chair|arch\b|balloon|\bband|column|wall/i, null], [/carpet/i, ["red-carpet"]], [/stanchion/i, ["stanchions"]], [/marquee|light.?up letters?/i, null], [/disco|mirror ?ball/i, ["disco-ball"]], [/centerpiece|floral|flowers?\b/i, ["centerpiece"], "alike"], [/christmas tree|tree wrap/i, ["christmas-lights-army-a55b5999"], "alike"], [/christmas.*light|light.*christmas/i, ["christmas-lights"], "alike"]],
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
const NOT_THE_THING = /\b(permit|calculator|tent jacks?|ballast(s|ing)?|forklift|fees?|attendant per|per hour|throne|banners?$|buy or rent|where to)\b/i;

/** Big kinds with few photos of their own may also show the closest kind, so a page doesn't repeat itself. That one is only "alike". */
const ALSO: Record<string, string> = { "water-slide-inflatable": "inflatable-slide", "bounce-combo": "bounce-house" };

export function partyPhoto(type: string, key: string, name = ""): PartyPhoto {
  const rule = NOT_THE_THING.test(name) ? undefined : /chandelier/i.test(name) ? ([/./, ["chandelier"], "alike"] as Rule) : BY_NAME[type]?.find(([re]) => re.test(name));
  const topics = BY_NAME[type] || rule || NOT_THE_THING.test(name) ? rule?.[1] : (BY_TYPE[type] ?? [type]);
  const own = topics?.[0] ?? "";
  if (ALSO[own]) {
    const photo = photoAmong([own, own, ALSO[own]], key); // its own ones twice as often
    return { ...photo, match: rule?.[2] ?? (photo.src.startsWith(`/photos/${own}-`) ? "same" : "alike") };
  }
  const found = topics ? photoFor(topics, key) : null;
  if (found) return { ...found, match: rule?.[2] ?? (ALIKE.has(type) ? "alike" : "same") };
  return { ...photoAmong(SCENE[type] ?? ["midway"], key), match: "scene" };
}
/** One photo that stands for a whole kind, on its own page and in the lists of kinds. */
const FACE: Record<string, readonly string[]> = {
  "water-slides": ["water-slide-inflatable-wm-e18a8b20db"], "obstacle-courses": ["obstacle-course-wm-e72a0e6fd6"], "dry-slides": ["inflatable-slide-wm-73dd3d1d17"], "midway-and-booth-games": ["game-stand-2013632987"], "props-and-decor": ["backdrop"],
  "photo-booths-and-photo-experiences": ["photo-booth"], "strength-testers-and-novelty-machines": ["high-striker"], "laser-tag-and-laser-mazes": ["laser-maze"], "drink-dessert-and-candy-stations": ["lemonade-2014631851"], "water-games-and-attractions": ["water-race"],
  "food-carts-and-machines": ["popcorn"], "furniture-and-lounge": ["banquet-tables-2011636219"], "tents-barriers-and-support": ["tent"], "sound-lighting-and-screens": ["stage"], "staging-and-trussing": ["stage"],
  "giant-games": ["giant-games"], "bar-and-table-games": ["pool-table"], "arcade-games": ["arcade"], golf: ["mini-golf"], "climbing-walls": ["climbing-wall"], "bumper-cars": ["bumper-cars"], "ferris-wheel": ["ferris-wheel"],
  "zip-lines": ["zip-line"], "dunk-tanks": ["dunk-tank"], "mechanical-bulls": ["mechanical-bull"],
  "live-animals-and-hay-rides": ["petting-zoo"], "booths-and-midway-equipment": ["ticket-box"], "more-kiddie-rides": ["kiddie-cars"],
  soccer: ["soccer-ball"], football: ["football"], baseball: ["baseball"],
  "bounce-houses": ["bounce-house"], "chair-swing-ride": ["swings"], "bungee-and-spin": ["bungee-trampoline"], "dance-floors-podiums-and-cages": ["dance-floor"], "axe-archery-and-target-games": ["archery"], "foam-parties": ["foam"],
  "prize-wheels-and-money-booths": ["prize-wheel"], "casino-tables-and-equipment": ["casino"], "spinning-teacups": ["tea-cups"], "simulators-and-virtual-reality": ["driving-simulator"],
};
const FACE_ALIKE = new Set(["midway-and-booth-games", "drink-dessert-and-candy-stations", "water-games-and-attractions", "golf", "soccer", "football", "baseball", "staging-and-trussing", "sound-lighting-and-screens", "axe-archery-and-target-games", "casino-tables-and-equipment", "simulators-and-virtual-reality"]);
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
