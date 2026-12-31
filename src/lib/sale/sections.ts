/**
 * The for-sale side of the site: its own sections, kept apart from the rental directory (founder, 2026-12-31:
 * "Carnival Rides for sale … different sections. Don't commingle"). Pure data, safe in the browser.
 */
export interface SaleSection {
  id: string;
  name: string;
  /** Short name for the menu. */
  menu: string;
  /** "carnival rides", inside a sentence. */
  noun: string;
  intro: string;
}

export const SALE_SECTIONS: SaleSection[] = [
  { id: "carnival-rides", name: "Carnival rides", menu: "Rides", noun: "carnival rides", intro: "Family and adult rides that travel or stand in a park: carousels, Ferris wheels, swings, coasters, slides and more." },
  { id: "kiddie-rides", name: "Kiddie rides", menu: "Kiddie rides", noun: "kiddie rides", intro: "Small rides made for young children, from merry-go-rounds and trains to little planes, cars and boats." },
  { id: "thrill-rides", name: "Big thrill rides", menu: "Thrill rides", noun: "big thrill rides", intro: "The large, fast rides at the back of the midway. Sellers call them spectaculars. They need big sites, heavy trucks and trained crews." },
  { id: "inflatables", name: "Inflatables and party equipment", menu: "Inflatables", noun: "inflatables and party equipment", intro: "Bounce houses, inflatable slides, bungee trampolines and other attractions for party and event rental." },
  { id: "games", name: "Carnival games", menu: "Games", noun: "carnival games", intro: "Midway games, game trailers and arcade equipment that people play for a prize." },
  { id: "food-stands", name: "Food stands and trailers", menu: "Food stands", noun: "food stands and trailers", intro: "Concession trailers, stands and the machines that go in them: funnel cake, lemonade, popcorn, corn dogs and more." },
  { id: "generators", name: "Generators and power", menu: "Generators", noun: "generators and power equipment", intro: "Generators, cable and the boxes that spread power across a lot." },
  { id: "bunkhouses-and-rvs", name: "Bunkhouses and RVs", menu: "Bunkhouses", noun: "bunkhouses and RVs", intro: "Housing on wheels for show owners and crews who live on the road during the season." },
  { id: "trucks-and-trailers", name: "Trucks and trailers", menu: "Trucks", noun: "trucks and trailers", intro: "The trucks and trailers that move a show from town to town." },
  { id: "other-equipment", name: "Other carnival equipment", menu: "Everything else", noun: "other carnival equipment", intro: "Ticket boxes, tents, lights, restrooms, whole businesses and everything that fits nowhere else." },
];

export const sectionById = (id: string): SaleSection | undefined => SALE_SECTIONS.find((s) => s.id === id);
