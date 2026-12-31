# Party rentals

10,448 items that are not carnival rides (bounce houses, water slides, games, tents, photo booths, concession machines)
from 127 rental companies in 34 states, imported from the founder's handoff of 2026-12-31: the rows marked **Ready** in
`carnival_inventory_handoff.xlsx`. The other 27,060 rows (16,221 "Needs facts", 10,839 "Hold") are not imported.

## What is where

| Part | Where | Public? |
|---|---|---|
| The workbook and everything derived from it with names in it | `imports/party-rentals/` (gitignored) | never |
| Wording and counts per kind | `src/lib/party/types.json` | yes |
| Which opaque operator key lists which kinds, in which town (0.1°) | `src/lib/party/operators.json` | server only |
| The items | Cloudflare KV `carnivalriderental-party-items`, binding `PARTY_ITEMS` | through the pages, without the operator key |
| Company names, phones, websites | `operator_directory` in the ledger database | after the qualifying form only |
| Names of kinds, our drawings | `src/lib/party/names.ts` | yes |
| Copy of the eleven new categories | `src/lib/party/categories.ts` | yes |

Private columns, never on a page, in code sent to the browser, JSON-LD, metadata, alt text, sitemaps or logs:
`company_name, location_name, city, zip_code, business_address, service_area, latitude, longitude, business_phone,
company_website, original_product_name, original_product_url, source_url, source_domain, primary_image_url,
rental_price_usd, pricing_unit, product_id, company_id, notes`. `pack.ts` copies a fixed list of public columns by name,
so a new column in the sheet stays private until someone adds it there. Prices in the sheet are for planning; the form
shows a range only for kinds with checked prices in `published-prices.ts`, and says so for the others. No photos from
`primary_image_url`; the pages use our own drawings and say so.

## Pages

- `/rentals`: every kind, by category. `/categories/{category}`: eleven new ones; the ride categories list their kinds too.
- `/rentals/{type}`: wording and questions from the sheet, states, a mix of items.
- `/rentals/{type}/{state}`: every item of a kind from companies based in that state.
- `/rentals/{type}/{item}`: one item. Links to its kind, category and state and to six similar items, so every item is
  linked from others. Addresses come from the sheet's `page_url` and never change.

Item, kind and kind-by-state pages are made on the first visit and kept for a week. In the sitemap: every item, kinds
with 3 or more items, kind-by-state pages with 8 or more (`PARTY_FLOORS` in `routes.ts`); thinner ones are noindex.

## Who gets shown

Companies within **50 miles** of the event (`PARTY_RADIUS_MILES`; carnival rides use 200). This number is a proposal: the
founder decides. Nobody there: 100, then 200 miles are offered. If the search started from an item's page, the company
that lists it comes first, up to 200 miles away. Five companies give only their state; they are offered to events in that
state with "ask how far they travel" instead of a distance.

## Loading a new version of the sheet

```bash
python3 -I scripts/party-items-extract.py <workbook.xlsx>   # into imports/party-rentals/source/
npm run party:items                                         # checks every row, writes the committed files and out/
```

`source/existing.json` (operator key, phone, website of the companies already in `operator_directory`) is what keeps a
company we already know from being added twice; refresh it first.

Then, in this order: contacts first (`out/directory.json`, on `/internal/contacts`), the items second (`out/store.json` is
in the format of Cloudflare's bulk upload, at most 10,000 keys a call), the code last. Bump `v1/` in `pack.ts` and
`store.ts` when the shape of an item changes, so the running site keeps reading the old ones until the release.

Before a release, crawl the real pages for anything private:

```bash
npm run build
APP_ENV=development ACCESS_OPERATOR_SOURCE=fixture node -r ./scripts/party-real-items.cjs node_modules/next/dist/bin/next start -p 3300
npx tsx scripts/party-privacy-crawl.ts http://localhost:3300
```

It looks for every company name, phone, website and street address of the sheet and every operator key, in the text,
attributes and script data of each page.

No email, call or message goes to these companies without an approved campaign.
