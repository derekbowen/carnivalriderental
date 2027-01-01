/**
 * The industry directory (founder, 2027-01-01): amusement parks across the country, companies that insure portable rides,
 * companies that make rides, and companies that supply games and prizes. Its own side of the site (/industry), apart from
 * renting and buying. Everything here is what each business publishes about itself, with a link to where it says so.
 * docs/INDUSTRY_DIRECTORY.md: where the lists come from and how to refresh them.
 */
import { US_STATES } from "../taxonomy";
import GAME_SUPPLIERS from "./game-suppliers.json";
import INSURERS from "./insurers.json";
import MAKERS from "./makers.json";
import PARKS from "./parks.json";
import RIDE_LAWS from "./ride-laws.json";

export interface Park {
  name: string;
  city: string;
  /** Two letters, lower case. */
  state: string;
  kind: "amusement" | "water";
  website: string | null;
}
export interface Company {
  name: string;
  /** Its home page; null only for makers that are gone. */
  website: string | null;
  /** The page where it says what it does, when that is not the home page. */
  page: string | null;
  /** "Tampa, FL" or "Italy"; null when it doesn't say. */
  place: string | null;
  us: boolean;
  /** The main line it publishes. */
  phone: string | null;
  /** What it says it does, in our words. */
  does: string[];
  /** Which part of the page it is in. */
  group: string;
  note: string | null;
}

/** An insurer, with where it says it works. */
export interface Insurer extends Company {
  /** "all": it says it works nationwide. Codes: the states it names. Null: it doesn't say, so it is never shown as working in a state. */
  states: "all" | string[] | null;
  /** The state it is based in, when it says so. */
  base: string | null;
  /** Sells through insurance agents only. */
  agentsOnly: boolean;
  /** Its page: /industry/insurance-companies/{slug}. Never changes once live. */
  slug: string;
  kind: "carrier" | "program" | "agency";
  /** Its page on this is ready-made text that many agencies use; keeps our page out of search engines unless it says more. */
  readyMade: boolean;
  /** Ids from covers.ts: what its own website says it insures. */
  covers: string[];
  profile: InsurerProfile;
}
/** Everything else its own website says, for its page. Empty or null: it doesn't say. */
export interface InsurerProfile {
  equipment: string[];
  customers: string[];
  notCovered: string[];
  policies: string[];
  limits: string | null;
  priceFrom: string | null;
  deductible: string | null;
  start: string[];
  quoteUrl: string | null;
  turnaround: string | null;
  certificates: string | null;
  founded: number | null;
  carriers: string[];
  members: string[];
  offices: string[];
  languages: string[];
  goodToKnow: string[];
}
/** What a state's own law says about rides and insurance, each with the official page it was read on. */
export interface RideLaw {
  state: string;
  /** Null: we could not confirm it either way. */
  insurance: "required" | "not-in-law" | null;
  /** Instead of the usual first sentence, where the law is narrower than it sounds. */
  lead: string | null;
  minimum: string | null;
  inflatables: "yes" | "no" | null;
  inflatablesNote: string | null;
  permit: string | null;
  agency: string | null;
  agencyUrl: string | null;
  cite: string | null;
  source: string | null;
}

export const parks = PARKS as Park[];
export const parksIn = (state: string) => parks.filter((p) => p.state === state);
/** States with at least one park, by name. */
export const parkStates = () => US_STATES.filter((s) => parks.some((p) => p.state === s.code));

const first = (i: Insurer) => ["carnival-rides", "bounce-houses", "party-rentals"].findIndex((c) => i.covers.includes(c)) + 1 || 9;
/** The ones that name rides come first, then jumpers, then party rentals, then the rest; by name within each. */
export const insurers = [...(INSURERS as Insurer[])].sort((a, b) => first(a) - first(b));
const named = (i: Insurer, code: string) => Array.isArray(i.states) && i.states.includes(code);
/** Who can insure you in a state: based there, naming it, or working nationwide. Each company is in one of the three. */
export const insurersIn = (code: string) => ({
  based: insurers.filter((i) => i.base === code),
  named: insurers.filter((i) => i.base !== code && named(i, code)),
  nationwide: insurers.filter((i) => i.base !== code && i.states === "all"),
});
export const insurerBySlug = (slug: string) => insurers.find((i) => i.slug === slug);
export const insurersFor = (cover: string) => insurers.filter((i) => i.covers.includes(cover));
/** In a few words, what kind of insurer it is, from what it says it covers. */
export function specialty(i: Insurer): string {
  const has = (...ids: string[]) => ids.some((id) => i.covers.includes(id));
  const only = (...ids: string[]) => i.covers.length > 0 && i.covers.every((c) => ids.includes(c));
  if (only("bounce-houses", "water-slides")) return "Jumpers only";
  if (only("bounce-houses", "water-slides", "party-rentals", "mechanical-bulls", "trackless-trains")) return "Jumpers and party rentals";
  if (i.covers.length >= 9) return "Nearly everything";
  if (has("carnival-rides")) return has("bounce-houses") ? "Rides and jumpers" : "Carnival rides";
  if (has("bounce-houses", "party-rentals")) return "Jumpers, party rentals and more";
  if (only("food-stands")) return "Food stands and trucks";
  if (only("events")) return "Events";
  if (only("events", "food-stands")) return "Events and vendors";
  if (only("petting-zoos")) return "Animal attractions";
  return has("amusement-parks", "go-karts", "zip-lines", "climbing-walls", "haunted-houses", "water-slides") ? "Parks and attractions" : "Events";
}
/** Others to call: the most in common first, then the same state. */
export const similarInsurers = (i: Insurer, n = 6) =>
  insurers
    .filter((o) => o !== i)
    .map((o) => ({ o, score: o.covers.filter((c) => i.covers.includes(c)).length / Math.max(o.covers.length, i.covers.length, 1) + (o.base && o.base === i.base ? 0.5 : 0) }))
    .sort((a, b) => b.score - a.score || a.o.name.localeCompare(b.o.name))
    .slice(0, n)
    .map((x) => x.o);

/** The 50 states: one insurance page each. */
export const insuranceStates = () => US_STATES.filter((s) => s.code !== "dc");
export const rideLaw = (code: string) => (RIDE_LAWS as RideLaw[]).find((l) => l.state === code);

export interface CompanyList {
  id: "ride-insurance" | "ride-manufacturers" | "game-suppliers";
  /** In menus. */
  label: string;
  h1: string;
  title: string;
  description: string;
  intro: string;
  /** Photo topics, best first (src/lib/photos). */
  photo: string[];
  groups: { id: string; name: string; text: string }[];
  ask: { title: string; points: string[] };
  companies: Company[];
}

export const LISTS: CompanyList[] = [
  {
    id: "ride-insurance",
    label: "Insurance",
    h1: "Who insures carnival rides, bounce houses and fairs",
    title: "Carnival Ride & Bounce House Insurance Companies",
    description: "Insurance companies and agencies that say they cover carnival rides, inflatables, party rentals, parks, food stands and fairs, by state. With a link to each one.",
    intro: "Companies that say on their own website that they insure rides, inflatables, party rentals, parks, food stands or events. We don't sell insurance and don't get paid by anyone here, so call a few and compare.",
    photo: ["scrambler", "midway"],
    groups: [
      { id: "rides", name: "Carnival and portable rides", text: "They name carnivals, traveling or portable rides, or ride operators." },
      { id: "inflatables", name: "Bounce houses and party rentals", text: "They name inflatables, party rentals, mechanical bulls or trackless trains, but not carnivals." },
      { id: "parks", name: "Amusement parks and fun centers", text: "They name parks, family entertainment centers, go-karts, zip lines or haunted houses." },
      { id: "food", name: "Food stands and concession trailers", text: "They name food stands, trailers or vendors at fairs and festivals." },
      { id: "events", name: "Fairs, festivals and one-day events", text: "They cover the event itself, or a vendor for the day." },
    ],
    ask: {
      title: "What to ask before you buy",
      points: [
        "Is each ride listed on the policy by name, maker and serial number?",
        "Does the limit meet what your state, the fair board and the venue ask for?",
        "Can you add a venue or event as an additional insured, and what does each certificate cost?",
        "Are setup, teardown and travel between events covered?",
        "Who is the insurance company behind the policy, and is it licensed in your state?",
      ],
    },
    companies: insurers,
  },
  {
    id: "ride-manufacturers",
    label: "Ride makers",
    h1: "Amusement ride manufacturers",
    title: "Amusement Ride Manufacturers: U.S. and Worldwide",
    description: "Companies that make carnival and amusement rides, in the U.S. and abroad, and the old makers whose rides still tour. What each one makes, with a link.",
    intro: "Companies that build rides, and the old names you still see on rides at the fair. Useful when you need a manual, a part, a service bulletin or a price on a new one.",
    photo: ["ferris-wheel", "tilt-a-whirl"],
    groups: [
      { id: "us", name: "In the United States", text: "Based in the U.S." },
      { id: "world", name: "In other countries", text: "Based abroad. Many of their rides run at U.S. fairs and parks." },
      { id: "inflatables", name: "Bounce houses, inflatables and mechanical bulls", text: "They make commercial inflatables and bulls for rental companies, not mechanical rides." },
      { id: "gone", name: "Old makers, now closed or taken over", text: "Their rides still run and still come up for sale. Where another company took over, we say which." },
    ],
    ask: {
      title: "What to ask a ride maker",
      points: [
        "Do you still supply parts, manuals and service bulletins for my model and serial number?",
        "Which states have already inspected this model?",
        "What does it weigh, how many trucks does it need, and how many people set it up?",
        "How long is the wait for a new one, and who trains the crew?",
      ],
    },
    companies: MAKERS as Company[],
  },
  {
    id: "game-suppliers",
    label: "Game suppliers",
    h1: "Carnival game and prize suppliers",
    title: "Carnival Game Suppliers: Booths, Games and Prizes",
    description: "Where operators buy carnival games: game booths and trailers, water-race and group games, arcade and crane machines, plush and prizes.",
    intro: "Where fairs, operators and schools buy their games: the booths and trailers, the games in them, and the prizes on the wall.",
    photo: ["game-stand", "water-race"],
    groups: [
      { id: "games", name: "Games, booths and trailers", text: "They build or sell the games themselves." },
      { id: "arcade", name: "Arcade and crane machines", text: "Coin and card machines for operators." },
      { id: "prizes", name: "Plush, prizes and supplies", text: "Wholesale prizes, tickets and midway supplies." },
    ],
    ask: {
      title: "What to ask a game supplier",
      points: [
        "Is the game legal to run in the states you play? Rules differ from state to state.",
        "What does it weigh, what power does it need, and how many people set it up?",
        "For prizes: what is the smallest order, and do the toys carry the safety labels the law asks for?",
      ],
    },
    companies: GAME_SUPPLIERS as Company[],
  },
];
export const listById = (id: string) => LISTS.find((l) => l.id === id);
