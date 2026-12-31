/**
 * What each kind of party rental is called in a sentence, and which of our own drawings stands for it
 * (public/illustrations, never an operator's photo). Kept apart from the data: the search form needs the names in the
 * browser, and nothing else of src/lib/party ever goes there.
 */
export interface PartyName {
  /** "a bounce house operator", "3 bounce houses". */
  one: string;
  many: string;
  /** For menus and headings. */
  label: string;
  art: string | null;
}
const n = (label: string, one: string, many: string, art: string | null = null): PartyName => ({ label, one, many, art });

export const PARTY_NAMES: Readonly<Record<string, PartyName>> = {
  "bounce-houses": n("Bounce houses", "bounce house", "bounce houses", "inflatable"),
  "obstacle-courses": n("Obstacle courses", "obstacle course", "obstacle courses", "inflatable"),
  "dry-slides": n("Inflatable dry slides", "inflatable slide", "inflatable slides", "slide"),
  "interactive-inflatables": n("Interactive inflatables", "interactive inflatable", "interactive inflatables", "inflatable"),
  "mazes-and-walk-throughs": n("Mazes and walk-throughs", "maze", "mazes and walk-throughs", "fun-house"),
  "giant-inflatable-displays": n("Giant inflatable displays", "inflatable display", "inflatable displays", "inflatable"),
  "water-slides": n("Water slides", "water slide", "water slides", "slide"),
  "foam-parties": n("Foam parties", "foam party", "foam party setups"),
  "water-games-and-attractions": n("Water games and attractions", "water game", "water games", "boats"),
  "midway-and-booth-games": n("Carnival games", "carnival game", "carnival games", "game-stand"),
  "booths-and-midway-equipment": n("Carnival booths", "carnival booth", "carnival booths", "ticket-box"),
  "dunk-tanks": n("Dunk tanks", "dunk tank", "dunk tanks", "dunk"),
  "strength-testers-and-novelty-machines": n("High strikers and novelty machines", "high striker", "high strikers and novelty machines", "striker"),
  "tents-barriers-and-support": n("Tents, barriers and support", "tent", "tents and event support gear", "tent"),
  "sound-lighting-and-screens": n("Sound, lighting and screens", "sound and light", "sound, light and screen setups", "lights"),
  "staging-and-trussing": n("Staging and trussing", "stage", "stages"),
  "signs-and-banners": n("Signs and banners", "event sign", "event signs and banners"),
  "scoreboards-and-timers": n("Scoreboards and timers", "scoreboard", "scoreboards and timers"),
  "special-effects": n("Fog, snow and bubble machines", "special effects", "fog, snow and bubble machines"),
  "dance-floors-podiums-and-cages": n("Dance floors", "dance floor", "dance floors"),
  basketball: n("Basketball games", "basketball game", "basketball games", "hoops"),
  soccer: n("Soccer games", "soccer game", "soccer games"),
  football: n("Football games", "football game", "football games"),
  baseball: n("Baseball and speed pitch games", "baseball game", "baseball and speed pitch games"),
  golf: n("Mini golf and putting games", "mini golf", "mini golf and putting games"),
  "hockey-and-winter-sports": n("Hockey and winter sports", "hockey game", "hockey games and rinks"),
  "arcade-games": n("Arcade games", "arcade game", "arcade games", "screen"),
  "axe-archery-and-target-games": n("Axe throwing and archery games", "axe throwing or archery", "axe throwing and archery games"),
  "bar-and-table-games": n("Table games", "table game", "table games"),
  "giant-games": n("Giant lawn games", "giant lawn game", "giant lawn games"),
  "prize-wheels-and-money-booths": n("Prize wheels and money booths", "prize wheel", "prize wheels and money booths", "game-stand"),
  "simulators-and-virtual-reality": n("Simulators and virtual reality", "simulator", "simulators and VR games", "screen"),
  "reaction-games": n("Reaction games", "reaction game", "reaction games"),
  "laser-tag-and-laser-mazes": n("Laser tag and laser mazes", "laser tag", "laser tag setups"),
  "racing-games": n("Racing games", "racing game", "racing games", "game-stand"),
  "game-shows-and-trivia": n("Game shows and trivia", "game show", "game show setups"),
  "photo-booths-and-photo-experiences": n("Photo booths", "photo booth", "photo booths"),
  "furniture-and-lounge": n("Tables, chairs and lounge furniture", "party furniture", "tables, chairs and lounge pieces"),
  "props-and-decor": n("Props and backdrops", "party prop", "props and backdrops"),
  "casino-tables-and-equipment": n("Casino tables", "casino table", "casino tables"),
  "food-carts-and-machines": n("Food carts and concession machines", "concession machine", "food carts and concession machines", "popcorn"),
  "drink-dessert-and-candy-stations": n("Drink, dessert and candy stations", "drink or dessert station", "drink and dessert stations", "drinks"),
  "mechanical-bulls": n("Mechanical bulls", "mechanical bull", "mechanical bulls", "bull"),
  "mechanical-ride-ons": n("Mechanical ride-ons", "mechanical ride-on", "mechanical ride-ons", "bull"),
  "climbing-walls": n("Climbing walls", "climbing wall", "climbing walls", "wall"),
  "bungee-and-spin": n("Bungee and spin attractions", "bungee or spin attraction", "bungee and spin attractions", "bungee"),
  "zip-lines": n("Zip lines", "zip line", "zip lines", "zipline"),
  "human-claw-machines": n("Human claw machines", "human claw machine", "human claw machines"),
  "free-fall-and-rappel": n("Free fall and rappel", "free fall jump", "free fall jumps"),
  "snow-slides": n("Snow tubing slides", "snow slide", "snow slides", "slide"),
  "entertainers-and-characters": n("Entertainers and characters", "party entertainer", "party entertainers"),
  "live-animals-and-hay-rides": n("Live animals and hay rides", "petting zoo or hay ride", "petting zoos and hay rides", "pony"),
  "more-kiddie-rides": n("More kiddie rides", "kiddie ride", "kiddie rides", "kiddie-cars"),
  elephants: n("Flying elephant rides", "flying elephant ride", "flying elephant rides", "planes"),
  "phantoms-revenge": n("Phantom's Revenge", "Phantom's Revenge ride", "Phantom's Revenge rides", "arms"),
  reckless: n("Reckless rides", "Reckless ride", "Reckless rides", "arms"),
  "cliff-hanger": n("Cliff Hanger", "Cliff Hanger", "Cliff Hangers", "arms"),
  "mind-winder": n("Mind Winder", "Mind Winder", "Mind Winders", "disc"),
  scat: n("Scat", "Scat", "Scats", "disc"),
  wizzer: n("Wizzer", "Wizzer", "Wizzers", "arms"),
  // Also ride types of their own (taxonomy/ride-types.json), which keep their names from ride-type-copy.ts.
  "trackless-train": n("Trackless trains", "trackless train", "trackless trains", "train"),
  "bumper-cars": n("Bumper cars", "bumper car ride", "bumper car rides", "bumper-cars"),
  "giant-slide": n("Fun slides", "giant slide", "giant slides", "slide"),
  "chair-swing-ride": n("Swing rides", "chair swing ride", "chair swing rides", "swing-rides"),
  "spinning-teacups": n("Spinning teacups", "teacup ride", "teacup rides", "teacups"),
  "swinging-pirate-ship": n("Pirate ship rides", "pirate ship ride", "pirate ship rides", "ship"),
  "ferris-wheel": n("Ferris wheels", "Ferris wheel", "Ferris wheels", "ferris-wheels"),
  carousel: n("Carousels", "carousel", "carousels", "carousels"),
  scrambler: n("Scramblers", "Scrambler", "Scramblers", "arms"),
  "zipper-style-ride": n("Zipper-style rides", "Zipper-style ride", "Zipper-style rides", "zipper"),
  "tilt-ride": n("Tilting spin rides", "tilting spin ride", "tilting spin rides", "tilt"),
};

const CATEGORY_ART = new Set(["carousels", "ferris-wheels", "swing-rides"]);
export const partyArt = (type: string): string | null => {
  const id = PARTY_NAMES[type]?.art;
  return id ? `/illustrations/${CATEGORY_ART.has(id) ? "categories" : "sale"}/${id}.svg` : null;
};
