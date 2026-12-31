/**
 * Plain-English explanations of carnival rides and equipment, for someone who has never worked a carnival
 * (founder, 2026-12-31). Used by the rental ride pages (/s/{id}) and by the pages of the rides-for-sale section.
 *
 * Rules for the text: how a thing works and what to ask, never figures (rider heights, capacities, dimensions
 * and prices come from the listing or not at all), never a claim about one listing's condition, owner, safety
 * papers or availability. Maker names appear only where they are part of what the name means.
 */
export interface Kind {
  id: string;
  /** "Carousel": used in headings and links. */
  name: string;
  /** Plural noun inside a sentence: "carousels". */
  many: string;
  /** Rental ride types this kind explains (taxonomy ids). */
  types?: string[];
  /** Titles this kind explains. Tested on the lower-cased title; the first match wins, so order matters. */
  match?: RegExp;
  /** The section a for-sale ad of this kind belongs in, whatever heading the ad was placed under. */
  section?: string;
  /** What it is. */
  what: string;
  /** What riding or using it is like. */
  how: string;
  /** Who it suits. */
  who: string;
  /** What it needs on the ground. */
  needs: string;
  /** What a buyer checks on this kind of thing, on top of the general checks. */
  buy: string[];
}
