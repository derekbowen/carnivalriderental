import { publicIndexingEnabled } from "../config";
import type { GateResult } from "../seo/publication";

/** For-sale pages are open to search engines while indexing is on (OPEN_INDEXING); an ended ad's page is not. */
export function saleGate(opts: { ended?: boolean; empty?: boolean } = {}): GateResult {
  const reasons = [...(publicIndexingEnabled() ? [] : ["public indexing is off"]), ...(opts.ended ? ["the ad has ended"] : []), ...(opts.empty ? ["no ads in this section"] : [])];
  return { indexable: reasons.length === 0, reasons };
}
