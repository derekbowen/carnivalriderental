import { footprintText, heightFigure, heightRange, rideFigures, spaceFigure } from "../inventory/ride-figures";
import type { Guide } from "./guides";

/**
 * Guides built on figures from our own ride listings. The words follow the copy rules in guides.ts;
 * the numbers are computed (ride-figures.ts), so they change with the inventory and are never typed here.
 */
const n = (x: number) => x.toLocaleString("en-US");
const space = (id: string) => footprintText(spaceFigure(id)!.middle);
const height = (id: string) => heightRange(heightFigure(id)!);
/** Side of a square with this area, to the nearest 5 ft: how people picture an area on a site. */
const side = (sqft: number) => Math.round(Math.sqrt(sqft) / 5) * 5;

export function dataGuides(): Guide[] {
  const f = rideFigures();
  return [
    {
      id: "carnival-ride-space-requirements",
      published: "2026-12-31",
      updated: "2026-12-31",
      title: "How much space does a carnival ride need?",
      metaTitle: "How Much Space Does a Carnival Ride Need? Sizes by Ride",
      metaDescription: `Typical setup space for Ferris wheels, carousels, slides, swings and kiddie rides, from ${n(f.spaceListings)} ride listings, plus clearance, access and ground checks.`,
      answer: `Half of the ${n(f.spaceListings)} ride listings that state a size need between about ${side(f.allSpace.low)} × ${side(f.allSpace.low)} ft and ${side(f.allSpace.high)} × ${side(f.allSpace.high)} ft. The middle figure is ${space("carousel")} for a carousel, ${space("ferris-wheel")} for a Ferris wheel, ${space("giant-slide")} for a giant slide and ${space("kiddie-cars")} for a kiddie car ride. Allow extra room for clearance, fencing and the line.`,
      intro:
        "Measure your site before you call operators, because the space decides which rides can come. The table shows what operators state on the listings we hold. Units of the same type differ a lot, and some figures are the ride alone while others include clearance, so use these to shortlist rides, then ask for the exact figure for the unit you would get.",
      figures: {
        heading: "Space needed by ride type",
        columns: ["Ride", "Middle figure", "Middle half of listings", "Largest listed", "Listings"],
        rows: f.space.map((r) => [r.label, footprintText(r.middle), `${footprintText(r.low)} to ${footprintText(r.high)}`, footprintText(r.largest), String(r.listings)]),
        note: `Figures as operators state them, from ${n(f.spaceListings)} listings with a size. Ride types with too few figures are left out. “Middle” means half the listings are smaller and half are larger.`,
      },
      sections: [
        {
          id: "measure",
          heading: "How to measure your site",
          intro: "Write these down once and send the same numbers to every operator.",
          items: [
            "Length and width of the clear, level area, in feet",
            "Lowest thing overhead: branches, wires, lights, a tent or a roof line",
            "Distance from the area to buildings, fences, roads and water",
            "Surface: grass, asphalt, concrete, gravel or an indoor floor",
            "Slope: a phone level laid on a straight board is enough for a first answer",
          ],
        },
        {
          id: "extra-room",
          heading: "Room to add around the ride",
          intro: "The footprint is only part of what a ride takes up on the day.",
          items: [
            "How much clearance does the ride need on each side and overhead?",
            "Does the stated size include the fence, the steps and the operator’s booth?",
            "Where will the line form, and where do riders leave?",
            "Does a generator sit next to the ride, and how much room does it need?",
          ],
        },
        {
          id: "access",
          heading: "Getting the ride onto the site",
          intro: "A ride can fit the space and still not reach it. Many arrive on a truck and trailer.",
          items: [
            "How long, wide and tall are the truck and trailer?",
            "How wide must gates and turns be along the route?",
            "Can the ground carry the weight, including after rain?",
            "Where do trucks and trailers park during the event?",
          ],
        },
      ],
      checklistTitle: "Space questions for each operator",
      checklistIntro: "Ask about the exact unit you would get, not the ride type in general.",
      checklist: [
        { group: "The ride", questions: ["Exact length, width and height, set up?", "Clearance on each side and overhead?"] },
        { group: "The site", questions: ["Which surfaces can it stand on?", "How much slope can it be leveled for?"] },
        { group: "Arrival", questions: ["Truck and trailer size?", "Time needed for setup and teardown?"] },
      ],
      faq: [
        { q: "How much space does a Ferris wheel need?", a: `The middle figure on our listings is ${space("ferris-wheel")}. Mini wheels need less and the largest wheels need far more: one listing asks for ${footprintText(spaceFigure("ferris-wheel")!.largest)}. Check overhead clearance too.` },
        { q: "How much space does a carousel need?", a: `The middle figure on our listings is ${space("carousel")}, and the largest asks for ${footprintText(spaceFigure("carousel")!.largest)}. Kiddie carousels are smaller, with a middle figure of ${space("kiddie-carousel")}.` },
        { q: "Which carnival rides fit a small site?", a: `Kiddie rides are the usual starting point. Kiddie car rides have a middle figure of ${space("kiddie-cars")} and kiddie swing rides ${space("kiddie-swing-ride")}. Tell operators your measurements and ask what they would bring.` },
        { q: "Can carnival rides go on grass?", a: "Often, if the ground is firm and close to level. The operator decides for each unit, and wet ground can change the answer, so describe the surface and ask what happens if it rains." },
      ],
      related: [
        { id: "carnival-ride-height-requirements", text: "Planning for children? See the minimum rider heights operators set for each type of ride." },
        { id: "how-to-rent-carnival-rides", text: "Ready to call operators? How to rent carnival rides covers power, staffing, permits, weather and comparing quotes." },
      ],
    },
    {
      id: "carnival-ride-height-requirements",
      published: "2026-12-31",
      updated: "2026-12-31",
      title: "Carnival ride height requirements by ride",
      metaTitle: "Carnival Ride Height Requirements: Minimums by Ride",
      metaDescription: `Minimum rider heights for Ferris wheels, carousels, Zippers, slides and kiddie rides, from ${n(f.heightListings)} ride listings, and what to ask about riding with an adult.`,
      answer: `Most kiddie rides ask for about ${heightFigure("kiddie-cars")!.middle} inches. The usual minimum is ${height("carousel")} for a carousel, ${height("giant-slide")} for a giant slide, ${height("ferris-wheel")} for a Ferris wheel and ${height("zipper-style-ride")} for a Zipper-style ride. The operator sets the rule for each unit, and many let smaller children ride with an adult.`,
      intro:
        "Rider height decides who can enjoy what you rent, so it matters most for school, church and family events. The table shows the minimums operators state on the listings we hold. The rule posted at the ride on the day is the one that counts, and it can change with the unit, the manufacturer and the state.",
      figures: {
        heading: "Minimum rider height by ride type",
        columns: ["Ride", "Middle figure", "Middle half of listings", "Listings"],
        rows: f.height.map((r) => [r.label, `${r.middle} in`, r.low === r.high ? `${r.low} in` : `${r.low} to ${r.high} in`, String(r.listings)]),
        note: `Figures as operators state them, from ${n(f.heightListings)} listings with a minimum height. Some are the height to ride alone and some the height to ride with an adult. Ride types with too few figures are left out.`,
      },
      sections: [
        {
          id: "who-is-coming",
          heading: "Match the rides to your guests",
          intro: "Start from the ages you expect, then check heights before you shortlist rides.",
          items: [
            "Mostly under six: look at kiddie rides first, and check that grown-ups can stand close by",
            "Mixed ages: rides where a small child can sit with an adult keep families together",
            "Teens and adults: thrill rides usually have the highest minimums",
            "Ask how many of your guests would be turned away by the minimum before you book",
          ],
        },
        {
          id: "ask-the-operator",
          heading: "What to ask about height rules",
          intro: "One number rarely tells the whole story.",
          items: [
            "Is the minimum for riding alone, or for riding with an adult?",
            "Is there a maximum height or a weight limit?",
            "How old or tall must the accompanying adult be?",
            "Is there an extra charge or ticket for the adult?",
            "How do attendants measure riders, and who decides when it is close?",
          ],
        },
      ],
      checklistTitle: "Height questions for each operator",
      checklistIntro: "Get the answers in writing, so your flyer and the sign at the ride say the same thing.",
      checklist: [
        { group: "Minimums", questions: ["Minimum height to ride alone?", "Minimum height with an adult?"] },
        { group: "Limits", questions: ["Any maximum height?", "Any weight limit per seat or per ride?"] },
      ],
      faq: [
        { q: "How tall do you have to be to ride a Ferris wheel at a carnival?", a: `The middle half of the Ferris wheel listings we hold set a minimum of ${height("ferris-wheel")}. Many operators let smaller children ride with an adult, so ask which height applies to riding alone.` },
        { q: "How tall do you have to be to ride the Zipper?", a: `The middle half of the Zipper-style listings we hold set a minimum of ${height("zipper-style-ride")}, among the highest of any ride type we list.` },
        { q: "What rides can toddlers go on at a carnival?", a: `Kiddie rides and, with an adult, often a carousel. Kiddie rides usually ask for around ${heightFigure("kiddie-cars")!.middle} inches, and some operators accept shorter children with an adult or on certain seats. Ask before you promise a ride to very young guests.` },
        { q: "Who sets carnival ride height requirements?", a: "The operator applies the rule for each unit, usually starting from the manufacturer’s instructions and any state rules. That is why the same type of ride can have different minimums at two events." },
      ],
      related: [
        { id: "carnival-ride-space-requirements", text: "Checking your site too? How much space does a carnival ride need lists typical sizes by ride." },
        { id: "how-to-rent-carnival-rides", text: "Ready to call operators? How to rent carnival rides covers what to have ready and what to ask." },
      ],
    },
  ];
}
