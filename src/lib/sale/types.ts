/** One ad as a source shows it. Facts only: no description, photo or seller details are ever read. */
export interface SourceAd {
  /** The source's own ad number, or one made from the ad's address (read.ts → numberFor). Digits only, 12 at most. */
  ref: string;
  url: string;
  title: string;
  /** Our section id. */
  section: string;
  priceCents: number | null;
  /** YYYY-MM-DD */
  postedOn: string | null;
}

/** A website we list ads from. Add one to SOURCES (scan.ts) and the daily scan, pages and counts include it. */
export interface SaleSource {
  id: string;
  /** Ad ids are prefix + ref, so two sources can't clash: "u234556". One lower-case letter, never reused. */
  prefix: string;
  name: string;
  /** `ref` is the number the website itself shows, so a buyer can quote it. */
  adNumbers?: boolean;
  /** The seller's contact is behind the website's login. */
  signIn?: boolean;
  /** Every ad the source has now. Throws when it can't read all of them, so a half list never ends ads. */
  read(get: (url: string) => Promise<string>): Promise<SourceAd[]>;
}

export interface SaleListing {
  id: string;
  source: string;
  url: string;
  title: string;
  section: string;
  priceCents: number | null;
  postedOn: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  /** When the ad was gone from its source; null while it is up. */
  endedAt: string | null;
  /** Ads placed with us only: "Ocala, FL" and how many photos the seller sent. */
  place?: string;
  photos?: number;
}
