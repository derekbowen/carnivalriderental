/**
 * Fairs and carnivals across the U.S. (founder, 2027-01-02: "add all the carnival fairs across the country"): state,
 * county and town fairs, and festivals with a carnival. Names, towns, dates and websites come from each state's own list
 * or the fair's own page (`source`); what nobody published stays out. Made by scripts/fairs-build.py. docs/FAIRS.md.
 */
import { US_STATES } from "../taxonomy/states";
import { milesBetween } from "../catalog/operator-search";
import DATA from "./fairs.json";

export type FairKind = "state" | "county" | "regional" | "festival";
/** First and last day, YYYY-MM-DD. */
export type Days = [start: string, end: string];
export interface Fair {
  slug: string;
  name: string;
  kind: FairKind;
  /** Two letters, lower case. */
  state: string;
  city?: string;
  /** Without the word County. */
  county?: string;
  venue?: string;
  /** Dates published for this year's fair. */
  next?: Days;
  /** Last year's. */
  last?: Days;
  website?: string;
  /** Only when a page we read says there are carnival rides or a midway. */
  rides?: true;
  /** The page the entry was found on. */
  source: string;
  /** The town's middle, or the county's when the town isn't in the census list. */
  lat?: number;
  lng?: number;
}

/** The year `next` stands for. Move it on together with the data, every autumn. */
export const FAIR_YEAR = (DATA as { year: number }).year;
export const CHECKED = (DATA as { checked: string }).checked;
export const fairs = (DATA as unknown as { fairs: Fair[] }).fairs;

const byState = new Map<string, Fair[]>();
for (const f of fairs) byState.set(f.state, [...(byState.get(f.state) ?? []), f]);
export const fairsIn = (code: string): readonly Fair[] => byState.get(code) ?? [];
export const fairStates = () => US_STATES.filter((s) => fairsIn(s.code).length > 0);
export const fairBySlug = (code: string, slug: string): Fair | undefined => fairsIn(code).find((f) => f.slug === slug);
export const stateOfFair = (f: Fair) => US_STATES.find((s) => s.code === f.state)!;

// ------------------------------------------------------------------------------ dates
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const part = (d: string) => ({ y: Number(d.slice(0, 4)), m: Number(d.slice(5, 7)) - 1, d: Number(d.slice(8, 10)) });
/** "August 20 to 28, 2027", "June 28 to July 5, 2027", "July 4, 2027". */
export function daysText([a, b]: Days, year = true): string {
  const s = part(a), e = part(b), y = year ? `, ${e.y}` : "";
  if (a === b) return `${MONTHS[s.m]} ${s.d}${y}`;
  return s.m === e.m ? `${MONTHS[s.m]} ${s.d} to ${e.d}${y}` : `${MONTHS[s.m]} ${s.d} to ${MONTHS[e.m]} ${e.d}${y}`;
}
export type Phase = "coming" | "on" | "over" | "last-year" | "unknown";
/** Where a fair stands on a day: this year's dates ahead, on now, or past; only last year's known; or none. */
export function phaseOf(f: Pick<Fair, "next" | "last">, today: string): Phase {
  if (f.next) return today < f.next[0] ? "coming" : today <= f.next[1] ? "on" : "over";
  return f.last ? "last-year" : "unknown";
}
/** The days to sort and show a fair by. */
export const shownDays = (f: Pick<Fair, "next" | "last">): Days | null => f.next ?? f.last ?? null;
export const monthOf = (f: Pick<Fair, "next" | "last">): number | null => { const d = shownDays(f); return d ? part(d[0]).m : null; };
export const monthName = (m: number) => MONTHS[m];
export const tile = (d: Days) => ({ month: MONTHS[part(d[0]).m].slice(0, 3), day: part(d[0]).d });

const inYear = (f: Fair) => shownDays(f)?.[0].slice(5) ?? "99";
/** By the day of the year it starts; the ones without any dates last, by name. */
export const byDay = (list: readonly Fair[]): Fair[] => [...list].sort((a, b) => inYear(a).localeCompare(inYear(b)) || a.name.localeCompare(b.name));
/** The next ones to open (or open now), for the front page. */
export const comingUp = (today: string, n: number, list: readonly Fair[] = fairs): Fair[] =>
  list.filter((f) => f.next && f.next[1] >= today).sort((a, b) => a.next![0].localeCompare(b.next![0]) || a.name.localeCompare(b.name)).slice(0, n);

// ------------------------------------------------------------------------------ places
/** "Darke County"; Louisiana has parishes, Alaska boroughs, and some Virginia and Maryland entries are cities of their own. */
export const countyText = (f: Fair): string | null => (!f.county ? null : / (city|borough|area)$/i.test(f.county) ? f.county : `${f.county} ${f.state === "la" ? "Parish" : f.state === "ak" ? "Borough" : "County"}`);
export const placeOf = (f: Fair): string => [f.city ?? countyText(f), stateOfFair(f).name].filter(Boolean).join(", ");
export interface Nearby { fair: Fair; miles: number }
/** The closest other fairs, in any state. */
export function nearbyFairs(f: Fair, n: number, within = 120): Nearby[] {
  if (f.lat === undefined || f.lng === undefined) return [];
  const here = { lat: f.lat, lng: f.lng };
  return fairs
    .filter((o) => o !== f && o.lat !== undefined && Math.abs(o.lat! - here.lat) < 2.5)
    .map((fair) => ({ fair, miles: Math.round(milesBetween(here, { lat: fair.lat!, lng: fair.lng! })) }))
    .filter((x) => x.miles <= within)
    .sort((a, b) => a.miles - b.miles || a.fair.name.localeCompare(b.fair.name))
    .slice(0, n);
}
