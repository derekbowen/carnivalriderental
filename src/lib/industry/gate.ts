import { publicIndexingEnabled } from "../config";
import { thinPagesHeldBack } from "../inventory/pilot";
import type { GateResult } from "../seo/publication";
import { paths } from "../seo/routes";
import { COVERS } from "./covers";
import { insuranceStates, insurers, insurersFor, insurersIn, LISTS, parks, parksIn, parkStates, rideLaw, type Insurer } from "./index";

/**
 * A list shorter than this has too little to find in it for a search engine to send people to. This and the two rules
 * below it hold only while thin pages are held back (inventory/pilot.ts).
 */
export const INDUSTRY_FLOOR = 3;
export function industryGate(entries: number): GateResult {
  const reasons = [...(publicIndexingEnabled() ? [] : ["public indexing is off"]), ...(thinPagesHeldBack() && entries < INDUSTRY_FLOOR ? [`only ${entries} in the list`] : [])];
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
  return own || !thinPagesHeldBack() ? gate : { indexable: false, reasons: [...gate.reasons, "only 0 facts of this state (need 1)"] };
}

/**
 * A company's page needs something only it says: many local agencies use the same ready-made website, with the same event
 * customers and the same policies, and a hundred pages that read alike help nobody. Those stay listed, with a page for
 * visitors, but out of search engines.
 */
export function insurerGate(i: Insurer): GateResult {
  const p = i.profile;
  const own = [!i.readyMade && i.covers.length > 2, !i.readyMade && p.equipment.length > 2, p.notCovered.length, p.limits ?? p.priceFrom, p.turnaround ?? p.certificates, p.founded, p.carriers.length, p.members.length, p.goodToKnow.length].filter(Boolean).length;
  const reach = !!(i.phone ?? p.quoteUrl ?? i.place ?? i.states);
  const gate = industryGate(INDUSTRY_FLOOR);
  return (own >= 1 && reach) || !thinPagesHeldBack() ? gate : { indexable: false, reasons: [...gate.reasons, own ? "only 0 ways to reach them (need 1)" : "only 0 facts of its own (need 1)"] };
}

/** Every page of the industry directory, for the sitemap and the release check. */
export const industryRoutes = (): { path: string; family: string; gate: GateResult }[] => [
  { path: paths.industry(), family: "industry", gate: industryGate(parks.length) },
  { path: paths.industryList("amusement-parks"), family: "industry", gate: industryGate(parks.length) },
  ...LISTS.map((l) => ({ path: paths.industryList(l.id), family: "industry", gate: industryGate(l.companies.length) })),
  ...parkStates().map((s) => ({ path: paths.industryParks(s.slug), family: "industry-parks", gate: industryGate(parksIn(s.code).length) })),
  ...insuranceStates().map((s) => ({ path: paths.industryInsurance(s.slug), family: "industry-insurance", gate: insuranceGate(s.code) })),
  ...COVERS.filter((c) => insurersFor(c.id).length > 0).map((c) => ({ path: paths.insuranceFor(c.id), family: "industry-insurance", gate: industryGate(insurersFor(c.id).length) })),
  ...insurers.map((i) => ({ path: paths.insurer(i.slug), family: "industry-insurer", gate: insurerGate(i) })),
];
