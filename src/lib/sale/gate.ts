import { publicIndexingEnabled } from "../config";
import { thinPagesHeldBack } from "../inventory/pilot";
import type { GateResult } from "../seo/publication";

/** For-sale pages are open to search engines while indexing is on (OPEN_INDEXING); an ended ad's page is not, nor an empty section while thin pages are held back (inventory/pilot.ts). */
export function saleGate(opts: { ended?: boolean; empty?: boolean } = {}): GateResult {
  const reasons = [...(publicIndexingEnabled() ? [] : ["public indexing is off"]), ...(opts.ended ? ["the ad has ended"] : []), ...(opts.empty && thinPagesHeldBack() ? ["no ads in this section"] : [])];
  return { indexable: reasons.length === 0, reasons };
}
