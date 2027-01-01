import type { Metadata } from "next";
import { BRAND } from "../config";
import type { GateResult } from "./publication";
import { canonicalUrl } from "./routes";

/** One place that turns a canonical path + gate into page metadata. */
export function seoMetadata(opts: { path: string; title: string; description: string; gate: GateResult }): Metadata {
  // A near copy has real content: out of search results, but its links still count. Anything else held back: neither.
  const nearCopy = !opts.gate.indexable && opts.gate.reasons.every((r) => r.startsWith("near-duplicate"));
  return {
    // The brand suffix only when the whole title still fits the ~60 characters search results show.
    title: `${opts.title} | ${BRAND.name}`.length <= 60 ? `${opts.title} | ${BRAND.name}` : opts.title,
    description: opts.description,
    alternates: { canonical: canonicalUrl(opts.path) },
    robots: opts.gate.indexable ? { index: true, follow: true } : { index: false, follow: nearCopy },
  };
}
