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

export const parks = PARKS as Park[];
export const parksIn = (state: string) => parks.filter((p) => p.state === state);
/** States with at least one park, by name. */
export const parkStates = () => US_STATES.filter((s) => parks.some((p) => p.state === s.code));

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
    label: "Ride insurance",
    h1: "Who insures portable amusement rides",
    title: "Portable Amusement Ride Insurance Companies",
    description: "Insurance companies and agencies that say they cover carnival rides, traveling shows and inflatables. With phone numbers and a link to each one.",
    intro: "Companies that say on their own website that they insure portable rides, traveling carnivals or inflatables. We don't sell insurance and don't get paid by anyone here, so call a few and compare.",
    photo: ["scrambler", "midway"],
    groups: [
      { id: "rides", name: "Carnival and portable rides", text: "They name carnivals, traveling or portable rides, or ride operators." },
      { id: "inflatables", name: "Inflatables and party rentals only", text: "They name bounce houses, party rentals, mechanical bulls or trackless trains, but not carnivals." },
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
    companies: INSURERS as Company[],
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
