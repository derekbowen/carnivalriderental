/** Named rides that need their own explanation, tried before the broader kinds in rides.ts. Same rules (types.ts). */
import type { Kind } from "./types";

export const POWER = "Electricity from a generator or a strong supply on site";
const BIG_RIDE = "Ask who has set it up before and whether that crew comes with it for the first set-up.";

export const NAMED_RIDE_KINDS: Kind[] = [
  {
    id: "flying-scooters", name: "Flying scooters", many: "flying scooter rides", match: /flying scooters?|larson flying rides/,
    what: "Small hanging cars circle a tall centre post, and each has a big sail at the front that the rider moves by hand.",
    how: "The ride turns and lifts the cars outward. Swing the sail and your own car glides higher, lower or side to side, so no two trips are the same.",
    who: "Older children, teens and adults. It is a classic that many people remember from parks.",
    needs: `A level spot with a wide clear circle, because the cars fly outward. ${POWER}. Wind limits matter on this one.`,
    buy: ["Check the cables, the hanging points and the sail pivots, and ask when the cables were last changed.", "Ask whether it is the trailer model or the park model.", "Ask the maker for the clear distance it needs all round."],
  },
  {
    id: "skycoaster", name: "Giant sky swing", many: "giant sky swings", match: /sky ?coaster/,
    what: "A very tall frame with a cable. One to three people in flying harnesses are pulled up and back, then let go to swing like a pendulum.",
    how: "It is a slow pull up, a moment of waiting, then a long swooping fall that turns into a swing. Often the riders pull the release themselves.",
    who: "Teens and adults who want a big thrill. It is a paid extra at many parks.",
    needs: "A permanent or long-stay site with deep foundations and a long clear path below. It isn't a ride you set up for a weekend.",
    buy: ["Price the foundations, the engineering drawings and the permits before you agree on anything.", "Ask for the records on every cable and harness; they have a fixed working life.", "Ask the maker whether it will approve a second-hand move and train your crew."],
  },
  {
    id: "park-coaster", name: "Park roller coaster", many: "park roller coasters", match: /vekoma|boomerang.*coaster|(launch|looping|junior|lsm|lim).{0,14}coaster|intamin.*(?<!spinning )coaster|corkscrew|looping star|shuttle loop|\blsm\b|multi.?launch|philadelphia toboggan|indoor looping/,
    what: "A roller coaster built for an amusement park. The track is bolted to concrete foundations and stays in one place.",
    how: "Longer, higher and faster than a coaster that travels, with real drops and sometimes loops or a powered launch.",
    who: "Parks and big permanent sites. It isn't something you rent or move for a weekend.",
    needs: "Land, foundations, planning permission, a crane crew and an engineer who knows the maker's drawings.",
    buy: ["Moving and rebuilding a park coaster usually costs far more than the coaster itself, so price that first.", "Ask for the maker's drawings, the foundation plan and the full maintenance history.", "Ask whether the maker still supports it and will supply wheels, sensors and control parts."],
  },
  {
    id: "power-surge", name: "Power Surge", many: "Power Surge-type rides", match: /power ?surge/,
    what: "A big arm with a star of spinning seat pairs at the end. The star turns, the seats tumble and the whole arm lifts up on its side.",
    how: "You turn upside down and sideways at the same time, facing outward with your legs hanging free.",
    who: "Teens and adults looking for a strong thrill, not a first ride.",
    needs: `A firm, level spot, a wide clear zone and nothing overhead. ${POWER}, usually from its own large generator.`,
    buy: ["Ask for the service records on the main bearing, the arm and the seat bearings.", "Check every shoulder restraint and its lock, and ask whether the control system has been updated.", BIG_RIDE],
  },
  {
    id: "enterprise", name: "Enterprise", many: "Enterprise-type rides", match: /enterprise/,
    what: "A wheel of closed cars that starts flat on the ground, spins fast, then tips up until it stands on its edge.",
    how: "The spin presses you into the seat, so by the time the wheel is upright you go over the top without a belt holding you up.",
    who: "Teens and adults on the full-size ride. There are gentler small versions made for children.",
    needs: `A firm, level spot with clear air above. ${POWER}.`,
    buy: ["Ask for the last test of the lifting arm, the cylinder and the car hangers.", "Check every car door and its lock.", "Ask how many truckloads it travels on."],
  },
  {
    id: "rotor", name: "Rotor", many: "Rotors", match: /\brotor\b/,
    what: "A tall round room with padded walls. It spins until riders stick to the wall, and then the floor drops away.",
    how: "There are no seats. The spin holds you against the wall with your feet off the ground, then the floor comes back and it slows down.",
    who: "Teens and adults with a strong stomach. People also like to watch from above.",
    needs: `A firm, level spot and trailer access. ${POWER}.`,
    buy: ["Check the wall padding, the floor lift and the door locks.", "It is an older design, so ask who makes spares and what has been rebuilt.", "Ask your insurance agent first; not every company covers it."],
  },
  {
    id: "tagada", name: "Tagada", many: "Tagada rides", match: /\btaga(da|j)\b/,
    what: "A big round dish with a bench round the inside edge. It turns and bounces to music while an operator plays with the crowd.",
    how: "Riders hold on to the rail behind them while the dish bumps them up and down. Much of the fun is staying on the bench.",
    who: "Teens and young adults. It is far more common in Europe than in the United States.",
    needs: `A level spot and trailer access. ${POWER}, and an operator who knows this ride well.`,
    buy: ["Riders usually have no belts, so ask your state's ride inspectors and your insurance agent whether you can run it at all before you talk price.", "Check the air or hydraulic cylinders under the dish.", "If it comes from abroad, price the shipping, duty and electrical changes."],
  },
  {
    id: "top-spin", name: "Top Spin", many: "Top Spin-type rides", match: /top ?spin/,
    what: "Two arms hold a long row of seats between them. The arms swing the row round in a circle while the row itself flips.",
    how: "You go up and over, sometimes hanging face down for a moment before the row lets go and turns. Every run can be different.",
    who: "Teens and adults who like going upside down. Small versions exist for families.",
    needs: `A firm, level spot, a clear zone in front and behind, and nothing overhead. ${POWER}, usually from its own generator.`,
    buy: ["Ask for the inspection reports on both arms, the main bearings and the brakes.", "Check every shoulder restraint, and ask about the control system and spares.", BIG_RIDE],
  },
  {
    id: "break-dance", name: "Break Dance", many: "Break Dance-type rides", match: /break ?dance/,
    what: "A large tilted turntable with several crosses on it, and a car at the end of every arm. The table, the crosses and the cars all turn.",
    how: "The cars whip round without warning as three spins add up. It stays low to the ground and is loud, bright and fast.",
    who: "Teens and adults. The small versions are made for families.",
    needs: `A level spot big enough for the whole platform. ${POWER}.`,
    buy: ["Look at the car bearings and brakes, and the floor plates.", "Check the lap bars on every car.", "Ask how many truckloads it is and how long the set-up takes."],
  },
  {
    id: "flume", name: "Log flume or river ride", many: "log flumes and river rides", match: /\bflumes?\b|log ride|rapids? (water|boats?)|venture river|river rapid/,
    what: "A water ride. Boats shaped like logs or rafts float along a channel, climb a lift and slide down into a splash.",
    how: "A calm float, a slow climb, a quick drop and a good chance of getting wet.",
    who: "Families and teens. It earns most on hot days.",
    needs: "A large level area, a lot of water, pumps, and strong power. A travelling flume still takes days to set up; park models are permanent.",
    buy: ["Look at the pumps, the channel joints and the boats for leaks and cracked fiberglass.", "Ask how much water it holds and how it is filtered.", "Ask what the electricity costs to run: the pumps never stop."],
  },
  {
    id: "water-slide", name: "Water slide", many: "water slides", match: /water ?slides?.{0,12}(complex|call|park)|pyrite|water ?park|fibrart|aquatic play|water play/,
    what: "Permanent water-park equipment: fiberglass slides on a steel or wood tower, or a play structure that sprays and tips water.",
    how: "Riders climb the tower and slide down on their back or on a tube into a pool or a long run-out.",
    who: "Water parks, campgrounds, resorts and city pools. It isn't event equipment.",
    needs: "A building plan, foundations, pools, pumps, filters and a health department permit.",
    buy: ["Ask for the drawings and the number of each section, so it can be put together again.", "Look at the fiberglass joints and the inside surface for cracks and wear.", "Price the pool, pumps, permits and re-coating before the slides."],
  },
  {
    id: "magic-bikes", name: "Pedal-and-fly bikes", many: "pedal-and-fly bike rides", match: /magic ?bikes?/,
    what: "Two-seat bikes hang on arms round a centre post. The faster the riders pedal, the higher their bike climbs.",
    how: "The ride turns gently and the riders do the work, so children control how high they go.",
    who: "Families. A parent and child can pedal together.",
    needs: `A level spot with a clear circle. ${POWER}.`,
    buy: ["Pedal every bike: chains, sensors and cylinders wear.", "Check the belts and the arm pivots."],
  },
  {
    id: "sky-diver", name: "Sky Diver", many: "Sky Divers", match: /sky ?diver/,
    what: "An upright wheel with closed cars that point outward. Riders turn a steering wheel inside to roll their own car.",
    how: "You go over the top of the wheel and can roll the car as you go, so it is as wild as you make it.",
    who: "Teens and adults who like going upside down.",
    needs: `A firm, level spot with nothing overhead. ${POWER}.`,
    buy: ["It is an old design, so ask who still makes spares and what has been rebuilt.", "Check the car doors, the belts and the steering in every car.", "Ask for the latest crack test on the spokes and the hub."],
  },
];

/** Tried after the broader kinds, so "kiddie whip" stays a kiddie car ride. */
export const LAST_RIDE_KINDS: Kind[] = [
  {
    id: "whip", name: "Whip", many: "Whip rides", match: /\bwhip\b/,
    what: "One of the oldest carnival rides. Cars run round a long oval and are pulled sharply round each end.",
    how: "It is a gentle glide along the straights and a quick sideways whip at the turns, which is where the laughing happens.",
    who: "Families. Smaller versions are made for young children.",
    needs: `A level spot. ${POWER}.`,
    buy: ["Many are decades old, so ask what has been rebuilt and check the cable or sweep that pulls the cars.", "Check the cars, the lap bars and the platform boards."],
  },
];
