/**
 * The groups party rentals are sorted into, in the order they are shown. Eleven have a page of their own here; the
 * ride categories that already had one (category-pages.ts) keep it and get a list of their kinds added.
 * General guidance only: no figures, prices, availability or safety claims.
 */
export interface PartyCategory {
  id: string;
  name: string;
  h1: string;
  title: string;
  description: string;
  intro: string;
  /** What to settle before calling. */
  ask: string[];
}
const c = (id: string, name: string, h1: string, title: string, description: string, intro: string, ask: string[]): PartyCategory => ({ id, name, h1, title, description, intro, ask });

export const PARTY_CATEGORIES: PartyCategory[] = [
  c("inflatables", "Inflatables", "Inflatable rentals", "Inflatable Rentals: Bounce Houses, Slides and Courses",
    "Bounce houses, inflatable slides, obstacle courses and games from rental companies across the country. See sizes and power needs, then get the companies near you, free.",
    "An inflatable is a vinyl shape held up by a blower that runs the whole time. It arrives rolled up, needs flat ground and a power outlet, and somebody has to watch it while children are on it.",
    ["How big is it set up, and how much room does it need around it?", "Is somebody from the company there, or do we watch it ourselves?", "What happens if it rains or gets windy?"]),
  c("water-attractions", "Water attractions", "Water slide and foam party rentals", "Water Slide and Foam Party Rentals for Events",
    "Water slides, foam parties and water games from rental companies across the country. See what each one needs, then get the companies near you, free.",
    "Everything here gets people wet. You need a water supply within reach of a hose, a place for the water to run off, and ground that can take it.",
    ["How far may the hose and the outlet be?", "Where does the water go, and what does it do to the lawn?", "Who watches the riders?"]),
  c("carnival-games", "Carnival games", "Carnival game rentals", "Carnival Game Rentals: Booths, Dunk Tanks and High Strikers",
    "Booth games, dunk tanks, high strikers and carnival booths from rental companies across the country. Get the companies near you, free.",
    "The games that make a school lawn feel like a fair. Many are simple enough for volunteers to run, so ask what comes with each one and whether prizes are included.",
    ["Do prizes come with it, or do we buy them?", "Can volunteers run it, or do you send someone?", "Does it need a table, a tent or power?"]),
  c("interactive-games", "Interactive games", "Interactive game rentals", "Interactive Game Rentals: Arcade, Laser Tag and More",
    "Arcade machines, laser tag, axe throwing, giant lawn games and simulators from rental companies across the country. Get the companies near you, free.",
    "Games people play against each other or against the clock. They suit guests of every age and most can run indoors, so they work when the weather doesn’t.",
    ["How many people can play in an hour?", "Does it fit through our doors and under our ceiling?", "Do you send someone to run it?"]),
  c("sports-attractions", "Sports attractions", "Sports game rentals", "Sports Game Rentals: Basketball, Football, Soccer and Golf",
    "Basketball, football, soccer, baseball, golf and hockey games from rental companies across the country. Get the companies near you, free.",
    "Throwing, kicking and shooting games, some inflatable and some on a frame. They keep a line moving and give people a score to beat.",
    ["Are balls, nets and a pump included?", "How much room does it need in front of the player?", "Is it for children, adults or both?"]),
  c("mechanical-attractions", "Mechanical attractions", "Mechanical bull and climbing wall rentals", "Mechanical Bull, Climbing Wall and Bungee Rentals",
    "Mechanical bulls, climbing walls, bungee trampolines and zip lines from rental companies across the country. Get the companies near you, free.",
    "Attractions with a motor, a harness or both. They normally come with trained staff who decide who may ride, and venues often ask for insurance papers first.",
    ["Is the staff included, and for how many hours?", "Who may ride: what age, height and weight?", "Can you send a certificate of insurance to our venue?"]),
  c("family-rides", "Family rides", "Family ride rentals", "Family Ride Rentals: Trackless Trains, Bumper Cars and More",
    "Trackless trains, bumper cars, teacups and pirate ship rides from operators across the country. Get the operators near you, free.",
    "Rides parents and children can take together. They come on a trailer or a truck with their own crew, so the first things to check are the way in and the ground.",
    ["Can your truck get to the spot, and how wide is it?", "Do you bring a generator?", "Is the crew included in the price?"]),
  c("event-equipment", "Event equipment", "Event equipment rentals", "Event Equipment Rentals: Tents, Stages, Sound and Lights",
    "Tents, stages, dance floors, sound, lights and generators from rental companies across the country. Get the companies near you, free.",
    "The things an event stands on, under and in front of. Bigger tents and stages can need a permit, so ask your city before you sign.",
    ["Is setup and takedown in the price?", "Does our city want a permit for this size?", "Can it be staked, or does it need weights?"]),
  c("party-rentals", "Photo booths, furniture and decor", "Photo booth, furniture and decor rentals", "Photo Booth, Party Furniture and Decor Rentals",
    "Photo booths, tables, chairs, casino tables and backdrops from rental companies across the country. Get the companies near you, free.",
    "What guests sit on, pose with and play at. Count people first, because these are priced by the piece or by the hour.",
    ["Is delivery to the room included, or only to the door?", "What is the smallest order you deliver?", "Who counts and packs up at the end?"]),
  c("concessions", "Food and drink machines", "Concession machine rentals", "Popcorn, Cotton Candy and Snow Cone Machine Rentals",
    "Popcorn, cotton candy and snow cone machines, food carts and drink stations from rental companies across the country. Get the companies near you, free.",
    "Machines and carts for treats. Most run from a normal outlet, but two on the same circuit can trip it. Serving the public may need a health permit.",
    ["How many servings of supplies are included?", "Does it need its own electrical circuit?", "Do you send someone to run it?"]),
  c("entertainers", "Entertainers and animals", "Party entertainer rentals", "Party Entertainers and Characters for Hire",
    "Entertainers, costumed characters and face painters from companies across the country. Get the companies near you, free.",
    "People, not equipment. Tell them the ages, the number of children and whether you’re inside or outside, and book early for weekends.",
    ["How long do they stay, and how many children can they handle?", "Do they need a changing room or power?", "What happens if someone is ill on the day?"]),
];
export const partyCategory = (id: string): PartyCategory | undefined => PARTY_CATEGORIES.find((x) => x.id === id);
