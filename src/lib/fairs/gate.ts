import { publicIndexingEnabled } from "../config";
import type { GateResult } from "../seo/publication";
import { paths } from "../seo/routes";
import { fairs, fairStates, stateOfFair } from "./index";

/** Every page about fairs is for search engines (founder, 2027-01-02: "all the pages go for Google"). */
export const fairGate = (): GateResult => (publicIndexingEnabled() ? { indexable: true, reasons: [] } : { indexable: false, reasons: ["public indexing is off"] });

export const fairRoutes = (): { path: string; family: string; gate: GateResult }[] => {
  const gate = fairGate();
  return [
    { path: paths.fairs(), family: "fairs", gate },
    ...fairStates().map((s) => ({ path: paths.fairsIn(s.slug), family: "fairs-state", gate })),
    ...fairs.map((f) => ({ path: paths.fair(stateOfFair(f).slug, f.slug), family: "fair", gate })),
  ];
};
