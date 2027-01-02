import type { Option } from "../access/qualify";

/** What the work is, in our own words. Nothing here says anything about one employer. */
export interface JobKind extends Option {
  /** The name of the job in a headline. */
  title: string;
  does: string[];
  photos: string[];
}
export const JOB_KINDS: JobKind[] = [
  {
    id: "rides", label: "Rides and games", title: "Ride and game worker",
    does: ["Set the rides up when the show comes to town and take them down when it leaves, with hand tools and as a crew", "Help people on and off, check belts and bars, and start and stop the ride", "Run a game booth: take money, explain the game, hand out prizes", "Keep the ride, the booth and the ground around it clean"],
    photos: ["midway", "tilt-a-whirl", "swings", "game-stand", "ferris-wheel"],
  },
  {
    id: "food", label: "Food stands", title: "Food stand worker",
    does: ["Cook and serve fair food: corn dogs, funnel cakes, popcorn, cotton candy, lemonade", "Take orders and money", "Put the stand up before the fair opens and pack it away after", "Keep food, counters and equipment clean"],
    photos: ["food-stand", "funnel-cake", "cotton-candy-stand", "popcorn-stand"],
  },
  {
    id: "driver", label: "Truck drivers", title: "Truck driver",
    does: ["Haul rides and equipment from one town to the next", "Load, strap down and unload", "Help with setting up and taking down between drives"],
    photos: ["semi-truck", "midway"],
  },
  {
    id: "mechanic", label: "Mechanics and electricians", title: "Ride mechanic",
    does: ["Inspect rides before they open and keep the paperwork", "Repair motors, hydraulics, lights and wiring", "Lead the crew when rides go up and come down"],
    photos: ["scrambler", "zipper", "midway"],
  },
  {
    id: "crew", label: "Set-up crew and other work", title: "Carnival worker",
    does: ["Set up and take down rides, booths, tents and fences", "Load and unload trucks", "Clean the grounds and help where hands are needed"],
    photos: ["tent", "midway", "ticket-box"],
  },
];
export const kindById = (id: string): JobKind => JOB_KINDS.find((k) => k.id === id) ?? JOB_KINDS.at(-1)!;
