import { publicIndexingEnabled } from "../config";
import type { GateResult } from "../seo/publication";
import { paths } from "../seo/routes";
import { insuranceStates, insurersIn, LISTS, parks, parksIn, parkStates, rideLaw } from "./index";

/** A list shorter than this has too little to find in it for a search engine to send people to. */
export const INDUSTRY_FLOOR = 3;
export function industryGate(entries: number): GateResult {
  const reasons = [...(publicIndexingEnabled() ? [] : ["public indexing is off"]), ...(entries < INDUSTRY_FLOOR ? [`only ${entries} in the list`] : [])];
  return { indexable: reasons.length === 0, reasons };
}

/**
 * A state's insurance page needs something of that state: its ride law, or a company based there or naming it. The
 * nationwide companies are the same on all fifty.
 */
export function insuranceGate(code: string): GateResult {
  const { based, named, nationwide } = insurersIn(code);
  const own = based.length + named.length > 0 || !!rideLaw(code)?.insurance;
  const gate = industryGate(based.length + named.length + nationwide.length);
  return own ? gate : { indexable: false, reasons: [...gate.reasons, "nothing of its own state"] };
}

/** Every page of the industry directory, for the sitemap and the release check. */
export const industryRoutes = (): { path: string; family: string; gate: GateResult }[] => [
  { path: paths.industry(), family: "industry", gate: industryGate(parks.length) },
  { path: paths.industryList("amusement-parks"), family: "industry", gate: industryGate(parks.length) },
  ...LISTS.map((l) => ({ path: paths.industryList(l.id), family: "industry", gate: industryGate(l.companies.length) })),
  ...parkStates().map((s) => ({ path: paths.industryParks(s.slug), family: "industry-parks", gate: industryGate(parksIn(s.code).length) })),
  ...insuranceStates().map((s) => ({ path: paths.industryInsurance(s.slug), family: "industry-insurance", gate: insuranceGate(s.code) })),
];
