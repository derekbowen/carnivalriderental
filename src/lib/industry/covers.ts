/**
 * What people need insured, each with its own page (/industry/insurance-for/{id}) and the words an insurer's profile uses.
 * `text` and `ask` are our own general explanation: no amounts, no prices, nothing about any one company.
 */
export interface Cover {
  id: string;
  /** On a label: "Bounce houses". */
  name: string;
  h1: string;
  title: string;
  /** In a sentence: "who insures ...". */
  noun: string;
  text: string;
  ask: string[];
  /** Photo topics, best first (src/lib/photos). */
  photo: string[];
}

export const COVERS: Cover[] = [
  {
    id: "carnival-rides", name: "Carnival rides", noun: "carnival rides and traveling carnivals", h1: "Carnival ride insurance", title: "Carnival Ride Insurance: Who Covers Portable Rides",
    text: "Cover for people who own or run mechanical rides, from one kiddie ride on a trailer to a whole traveling midway. Expect to list every ride by maker, model and serial number, and to show inspection papers and maintenance logs.",
    ask: ["Is each ride on the policy by serial number, and what does it cost to add one mid-season?", "Does the cover travel with you to every state on your route?", "Are setup, teardown and towing covered, or only the hours the ride is open?"],
    photo: ["scrambler", "midway"],
  },
  {
    id: "bounce-houses", name: "Bounce houses", noun: "bounce houses and inflatables", h1: "Bounce house insurance", title: "Bounce House & Jumper Insurance: Who Covers Inflatables",
    text: "Cover for jumper and inflatable rental companies: bounce houses, combos, obstacle courses and games. Ask how wind, anchoring and attendants are handled, because those are the questions that come up after an accident.",
    ask: ["Is every unit covered, or only the ones on your list? What about one you buy in July?", "Does it cover drop-offs without an attendant, or must your staff stay?", "What do they want to see: signed waivers, wind rules, a training record?"],
    photo: ["bounce-house", "inflatables"],
  },
  {
    id: "water-slides", name: "Water slides", noun: "water slides and wet inflatables", h1: "Water slide insurance", title: "Water Slide Insurance: Inflatable and Park Slides",
    text: "Wet units are often priced or approved apart from dry ones, and some policies leave them out. Check this line even if your jumpers are already covered.",
    ask: ["Are wet units covered, or only dry ones?", "Is there a height limit for the slide?", "Does it matter if the slide ends in a pool, a splash pad or a dry landing?"],
    photo: ["water-slide-inflatable", "water-slide"],
  },
  {
    id: "party-rentals", name: "Party rentals", noun: "party and event rentals", h1: "Party rental insurance", title: "Party Rental Insurance: Tents, Tables, Games and More",
    text: "Cover for companies that rent tents, tables, chairs, dunk tanks, concession machines and games. Liability pays when someone is hurt or property is damaged; your own equipment needs its own line.",
    ask: ["Is your equipment covered on the truck, at the customer's place and in storage?", "Are tents covered for wind, and up to what size?", "Can you add a venue to the policy, and how fast do you get the certificate?"],
    photo: ["tent-tables-chairs", "tent"],
  },
  {
    id: "mechanical-bulls", name: "Mechanical bulls", noun: "mechanical bulls", h1: "Mechanical bull insurance", title: "Mechanical Bull Insurance: Who Covers Bull Rentals",
    text: "Many jumper policies leave mechanical bulls out, so they often need an insurer that names them. Alcohol at the event is the first thing they ask about.",
    ask: ["Is it covered where alcohol is served?", "Must a trained operator run it the whole time?", "Do riders have to sign a waiver, and is there an age or height rule?"],
    photo: ["mechanical-bull"],
  },
  {
    id: "trackless-trains", name: "Trackless trains", noun: "trackless trains", h1: "Trackless train insurance", title: "Trackless Train Insurance: Who Covers Party Trains",
    text: "A trackless train carries people on streets, lots and lawns, so it can fall between ride cover and vehicle cover. Get it in writing which one applies.",
    ask: ["Is it covered on public streets, or only on private ground?", "How many cars and riders are allowed?", "What does the driver need: a licence, an age, a training record?"],
    photo: ["trackless-train"],
  },
  {
    id: "climbing-walls", name: "Climbing walls", noun: "climbing walls", h1: "Climbing wall insurance", title: "Climbing Wall Insurance: Portable and Fixed Walls",
    text: "For portable walls on a trailer and walls inside a gym or fun center. The belay system and who runs it matter most.",
    ask: ["Are portable and fixed walls both covered?", "Is the auto-belay covered, and how often must it be serviced?", "How many staff per climber do they want?"],
    photo: ["climbing-wall"],
  },
  {
    id: "zip-lines", name: "Zip lines", noun: "zip lines and ropes courses", h1: "Zip line insurance", title: "Zip Line & Ropes Course Insurance: Who Covers Them",
    text: "For zip lines, ropes courses and aerial parks, fixed or portable. Expect to be asked for inspection reports and staff training.",
    ask: ["Is a portable zip line covered as well as a fixed one?", "Whose inspection do they accept?", "Is guide training part of the terms?"],
    photo: ["zip-line", "ropes-course"],
  },
  {
    id: "go-karts", name: "Go-karts", noun: "go-karts", h1: "Go-kart insurance", title: "Go-Kart Track Insurance: Who Covers Karts",
    text: "For rental kart tracks and karts at fun centers. Racing is usually a different policy from rental laps.",
    ask: ["Are rental laps and races both covered?", "What speed, age and height rules do they set?", "Are the karts themselves covered for damage?"],
    photo: ["go-karts"],
  },
  {
    id: "amusement-parks", name: "Parks and fun centers", noun: "amusement parks and family fun centers", h1: "Amusement park and fun center insurance", title: "Amusement Park & Family Fun Center Insurance",
    text: "One policy for a whole place: rides, arcade, food, buildings and staff. Parks and family entertainment centers usually buy liability, property and workers' compensation together.",
    ask: ["Is every attraction named, and what is left out?", "Does it cover birthday parties and groups you let in after hours?", "Is lost income covered if a ride is closed after an accident?"],
    photo: ["wooden-coaster", "coaster"],
  },
  {
    id: "haunted-houses", name: "Haunted houses", noun: "haunted houses", h1: "Haunted house insurance", title: "Haunted House & Haunted Hayride Insurance",
    text: "For haunted houses, trails and hayrides, open a few weeks a year. Short-season cover is worth asking for, so you don't pay for twelve months.",
    ask: ["Can you buy it for the season only, with setup and teardown days?", "Are actors and volunteers covered?", "Is a hayride or a wagon covered with it?"],
    photo: ["haunted-house", "hay-ride"],
  },
  {
    id: "petting-zoos", name: "Petting zoos and pony rides", noun: "petting zoos and pony rides", h1: "Petting zoo and pony ride insurance", title: "Petting Zoo & Pony Ride Insurance: Who Covers Animals",
    text: "Animals are often left out of a normal event policy. Fairs and schools ask for cover that names them.",
    ask: ["Which animals are covered, by kind?", "Is illness after contact covered, and do they ask for a hand-washing station?", "Are the animals covered on the road?"],
    photo: ["petting-zoo", "pony"],
  },
  {
    id: "food-stands", name: "Food stands and trucks", noun: "food stands, concession trailers and food trucks", h1: "Food stand and concession trailer insurance", title: "Food Stand, Concession Trailer & Food Truck Insurance",
    text: "For corn dog stands, lemonade trailers, food trucks and game booths at fairs. Liability covers someone who gets sick or burned; the trailer and the fryers need their own line, and the truck on the road needs auto.",
    ask: ["Can you buy it by the event, by the month or by the year?", "Are propane, fryers and open flame covered?", "Is the trailer covered while parked at the fair, on the road and at home?"],
    photo: ["food-stand", "corn-stand"],
  },
  {
    id: "events", name: "Fairs and events", noun: "fairs, festivals and events", h1: "Fair, festival and event insurance", title: "Fair, Festival & One-Day Event Insurance",
    text: "For the people who put on the event: fairs, school carnivals, church festivals and company picnics. A venue often asks the organizer for its own policy, even when every vendor has one.",
    ask: ["Are the rides and jumpers at your event covered, or left out?", "Does it cover setup day, teardown day and volunteers?", "Is alcohol covered, and is cancellation a separate policy?"],
    photo: ["midway", "stage"],
  },
];
export const coverById = (id: string) => COVERS.find((c) => c.id === id);
