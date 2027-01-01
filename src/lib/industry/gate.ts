import { publicIndexingEnabled } from "../config";
import type { GateResult } from "../seo/publication";
import { paths } from "../seo/routes";
import { LISTS, parks, parksIn, parkStates } from "./index";

/** A list shorter than this has too little to find in it for a search engine to send people to. */
export const INDUSTRY_FLOOR = 3;
export function industryGate(entries: number): GateResult {
  const reasons = [...(publicIndexingEnabled() ? [] : ["public indexing is off"]), ...(entries < INDUSTRY_FLOOR ? [`only ${entries} in the list`] : [])];
  return { indexable: reasons.length === 0, reasons };
}

/** Every page of the industry directory, for the sitemap and the release check. */
export const industryRoutes = (): { path: string; family: string; gate: GateResult }[] => [
  { path: paths.industry(), family: "industry", gate: industryGate(parks.length) },
  { path: paths.industryList("amusement-parks"), family: "industry", gate: industryGate(parks.length) },
  ...LISTS.map((l) => ({ path: paths.industryList(l.id), family: "industry", gate: industryGate(l.companies.length) })),
  ...parkStates().map((s) => ({ path: paths.industryParks(s.slug), family: "industry-parks", gate: industryGate(parksIn(s.code).length) })),
];
