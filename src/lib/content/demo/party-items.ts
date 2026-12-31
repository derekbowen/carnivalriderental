/**
 * Made-up party rental items for local runs and tests (the real ones are in storage, lib/party/store.ts). The operator
 * keys are real opaque keys from party/operators.json, so a search from one of these pages works end to end; the
 * contacts behind them are fixtures (ACCESS_OPERATOR_SOURCE).
 */
import OPERATORS from "../../party/operators.json";
import { packItems, readRows, type SheetRow } from "../../party/pack";
import { US_STATES } from "../../taxonomy";

const KINDS: [type: string, one: string, use: string, names: string[]][] = [
  ["bounce-houses", "an air-filled room with netted walls where children jump", "backyard birthdays, school field days and church picnics", ["Sample Castle Bouncer", "Sample Dragon Bouncer", "Sample Rocket Bouncer", "Sample Farm Bouncer", "Sample Pirate Bouncer", "Sample Safari Bouncer", "Sample Circus Bouncer", "Sample Ocean Bouncer"]],
  ["water-slides", "a tall inflatable slide with running water", "summer birthdays and school field days", ["Sample Blue Wave Slide", "Sample Palm Tree Slide", "Sample Volcano Slide"]],
  ["dunk-tanks", "a seat over a tank of water that drops when a ball hits the target", "fundraisers and company picnics", ["Sample Dunk Tank"]],
];

const rows = (): SheetRow[] =>
  KINDS.flatMap(([type, what, use, names]) =>
    ["tx", "ca"].flatMap((code) => {
      const state = US_STATES.find((s) => s.code === code)!;
      const op = OPERATORS.find((o) => o.state === code && type in o.types);
      return op
        ? names.map((name, i): SheetRow => ({
            company_id: op.key,
            page_url: `/rentals/${type}/${name.toLowerCase().replace(/ /g, "-")}-${state.slug}`,
            product_name: name,
            state: code.toUpperCase(),
            directory_description: `An operator based in ${state.name} lists ${name} for rent. It is ${what}. A good fit for ${use}. Ask about space, power and who watches the kids.`,
            party_rental_use_cases: use,
            seo_title: `${name} Rental in ${state.name}`,
            meta_description: `${name} for rent in ${state.name}. See the listed details and find operators near your event.`,
            h1_heading: `${name} rental in ${state.name}`,
            dimensions: i % 2 ? null : "13 ft long x 13 ft wide x 14 ft tall",
            power_requirements: "1 outlet",
            age_requirements: i % 3 ? null : "Ages 3 and up",
          }))
        : [];
    }),
  );

let store: Map<string, string> | null = null;
/** `__partyItems`: the real store, put there by the privacy crawl before the server starts (docs/PARTY_RENTALS.md). */
export function demoStore<T>(key: string): T | null {
  store ??= (globalThis as { __partyItems?: Map<string, string> }).__partyItems ?? new Map(packItems(readRows(rows(), (id) => id)).map((e) => [e.key, e.value]));
  const v = store.get(key);
  return v ? (JSON.parse(v) as T) : null;
}
