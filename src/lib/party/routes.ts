import { approvedForIndexing, thinPagesHeldBack } from "../inventory/pilot";
import { publicIndexingEnabled } from "../config";
import type { GateResult } from "../seo/publication";
import { paths } from "../seo/routes";
import { PARTY_TYPES, statesOf, typesInCategory, withFacts, type PartyType } from "./index";
import { PARTY_CATEGORIES } from "./categories";
import { allItemIds, shortItemIds, storeReady } from "./store";

/** Fewer items with facts than this is a thin page: out of search engines while those are held back (inventory/pilot.ts). */
export const PARTY_FLOORS = { type: 3, typeState: 8, category: 3 } as const;

export function partyGate(path: string, supply?: { items: number; floor: number }): GateResult {
  const reasons = [
    ...(publicIndexingEnabled() ? [] : ["public indexing disabled in this environment"]),
    ...(approvedForIndexing(path) ? [] : ["not in the approved indexing cohort"]),
    ...(supply && thinPagesHeldBack() && supply.items < supply.floor ? [`only ${supply.items} items with facts`] : []),
  ];
  return { indexable: reasons.length === 0, reasons };
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const typeGate = (t: PartyType) => partyGate(paths.rentalType(t.id), { items: withFacts(t), floor: PARTY_FLOORS.type });
export const typeStateGate = (t: PartyType, s: { code: string; slug: string }) => partyGate(paths.rental(`${t.id}/${s.slug}`), { items: withFacts(t, s.code), floor: PARTY_FLOORS.typeState });
export const categoryGate = (id: string) => partyGate(paths.category(id), { items: sum(typesInCategory(id).map((t) => withFacts(t))), floor: PARTY_FLOORS.category });
/** One item's page. "Short": the operator publishes next to nothing about it, so it counts as a thin page. */
export const itemGate = (item: { id: string; short: boolean }): GateResult => {
  const gate = partyGate(paths.rental(item.id));
  return item.short && thinPagesHeldBack() ? { indexable: false, reasons: [...gate.reasons, "fewer than two facts"] } : gate;
};

/** Every party rental page except the items, for the sitemap and the release check. */
export function partyRoutes(): { path: string; family: string; gate: GateResult }[] {
  return [
    { path: paths.rentals(), family: "party", gate: partyGate(paths.rentals()) },
    ...PARTY_CATEGORIES.map((c) => ({ path: paths.category(c.id), family: "party-category", gate: categoryGate(c.id) })),
    ...PARTY_TYPES.flatMap((t) => [
      { path: paths.rentalType(t.id), family: "party-type", gate: typeGate(t) },
      ...statesOf(t).map((s) => ({ path: paths.rental(`${t.id}/${s.slug}`), family: "party-type-state", gate: typeStateGate(t, s) })),
    ]),
  ];
}
/** The items search engines may have, from storage. None while the site is being built; they join at the first refresh. */
export async function partyItemRoutes(): Promise<{ path: string; family: string; gate: GateResult }[]> {
  if (!storeReady()) return [];
  const ids = [...(await allItemIds()), ...(thinPagesHeldBack() ? [] : await shortItemIds())];
  return ids.map((id) => { const path = paths.rental(id); return { path, family: "party-item", gate: partyGate(path) }; });
}
