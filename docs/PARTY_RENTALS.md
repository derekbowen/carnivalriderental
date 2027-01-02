# Party rentals

28,244 items that are not carnival rides (bounce houses, water slides, games, tents, photo booths, concession machines)
from 225 rental companies in 38 states, imported from the founder's handoff of 2026-12-31:

- 10,448 rows marked **Ready** in `carnival_inventory_handoff.xlsx`;
- 17,789 more (`scripts/party-more.py`): the "Needs facts" rows, the "Hold" rows whose name clearly says what they are,
  and the two Party Works sheets (`imports/party-rentals/extra/*.csv`). The rows without facts were looked up on the
  operator's own product page.
- 7 from an operator already in the ride directory, read from its own website on 2027-01-01 on the founder's word
  (`imports/party-rentals/source/added.json`, private, same columns as the sheet: put later single companies there too).

**Short** items (16,506, fewer than two facts) are listed and have a page, and since 2027-01-02 (founder: "all the pages go for Google") that page is
in search engines and the sitemap too. `TRIM_THIN_PAGES` in `pilot.ts` takes them and the thin kind and state pages out again. Still held: rows with a brand or character name, without a
clear kind, packages, and companies the sheet says to check first.

## What is where

| Part | Where | Public? |
|---|---|---|
| The workbook and everything derived from it with names in it | `imports/party-rentals/` (gitignored) | never |
| Wording and counts per kind | `src/lib/party/types.json` | yes |
| Which opaque operator key lists which kinds, in which town (0.1°) | `src/lib/party/operators.json` | server only |
| The items | Cloudflare KV `carnivalriderental-party-items`, binding `PARTY_ITEMS` | through the pages, without the operator key |
| Company names, phones, websites | `operator_directory` in the ledger database | after the qualifying form only |
| Names of kinds | `src/lib/party/names.ts` | yes |
| Which photo stands for which kind | `src/lib/party/photos.ts` (photos: `src/lib/photos`) | yes |
| Copy of the eleven new categories | `src/lib/party/categories.ts` | yes |

Private columns, never on a page, in code sent to the browser, JSON-LD, metadata, alt text, sitemaps or logs:
`company_name, location_name, city, zip_code, business_address, service_area, latitude, longitude, business_phone,
company_website, original_product_name, original_product_url, source_url, source_domain, primary_image_url,
rental_price_usd, pricing_unit, product_id, company_id, notes`. `pack.ts` copies a fixed list of public columns by name,
so a new column in the sheet stays private until someone adds it there. Prices in the sheet are for planning; the form
shows a range only for kinds with checked prices in `published-prices.ts`, and says so for the others. No photos from
`primary_image_url`.

## Photos

Every item shows a real, free photo and the page says it is not the item (`src/lib/party/photos.ts`): "Same kind",
"Similar", or "Not this one" for a photo from an event where such things are used. No drawings (founder, 2026-12-31).
For kinds that mix many things (food machines, furniture, tents, games) the item's name decides, so popcorn bags don't
get a popcorn machine. On 2026-12-31 about 21,000 of the 28,237 items had a photo of their own kind or something close;
the rest show an event. The photos come from the Library of Congress, army.mil (one request every five seconds, as its
robots.txt asks; no photos credited as "courtesy") and, since the founder's yes on 2026-12-31 to give them our name,
Wikimedia Commons. Wikimedia's rules: say who is asking (the site's name, nothing personal), at most three requests at
once, wait as long as a 429 says, and take a ready-made width, never the original. `/photo-credits` names everyone whose
photo we show. On 2026-12-31 a second reviewer went over all of them twice: about 50 were dropped, and names,
plates and children's faces were cropped out or blurred. Short on photos of our own: water slides (4), slip-and-slides,
photo booths, folding and round tables (1 each); big kinds therefore also borrow the closest kind's photos, tagged
"Similar" (`ALSO` in `photos.ts`), and `apart()` keeps cards with the same photo from ending up next to each other.

## Pages

- `/rentals`: every kind, by category. `/categories/{category}`: eleven new ones; the ride categories list their kinds too.
- `/rentals/{type}`: wording and questions from the sheet, states, a mix of items.
- `/rentals/{type}/{state}`: every item of a kind from companies based in that state.
- `/rentals/{type}/{item}`: one item. Links to its kind, category and state and to six similar items, so every item is
  linked from others. Addresses come from the sheet's `page_url` and never change.

Item, kind and kind-by-state pages are made on the first visit and kept for a week. All of them are in the sitemap:
the items in `/sitemap-rental-items.xml` (from the KV keys `v2/ids` and `v2/ids-short`), the rest in `/sitemap-rentals.xml`. The
floors (`PARTY_FLOORS` in `routes.ts`) hold only while `TRIM_THIN_PAGES` is on. A sitemap file holds at most 50,000 addresses;
`tests/party.test.ts` checks the total. Each item and kind page says how many are out there, and a price only for kinds
`published-prices.ts` has one for.

## Who gets shown

Companies within **50 miles** of the event (`PARTY_RADIUS_MILES`; carnival rides use 200). This number is a proposal: the
founder decides. Nobody there: 100, then 200 miles are offered. If the search started from an item's page, the company
that lists it comes first, up to 200 miles away. Five companies give only their state; they are offered to events in that
state with "ask how far they travel" instead of a distance.

## Loading a new version of the sheet

```bash
python3 -I scripts/party-items-extract.py <workbook.xlsx>   # into imports/party-rentals/source/
python3 -I scripts/party-pages.py                           # reads product pages of rows without facts, slowly; optional
python3 -I scripts/party-more.py                            # more.json: the Ready and Short rows described above
npm run party:items                                         # checks every row, writes the committed files and out/
```

`party_facts.py` takes size, space, power, staff and ages only where the page labels them. On 364 pages the sheet already
had facts for, it agreed with the sheet for about 95% of the facts. A size that a website repeats on most of its pages is dropped, and so is one that can't
be right, such as a folding chair 18 ft long: some operators type inches as feet (`tooBig` in `pack.ts`, for every row).

`source/existing.json` (operator key, phone, website of the companies already in `operator_directory`) is what keeps a
company we already know from being added twice; refresh it first.

Then, in this order: contacts first (`out/directory.json`, on `/internal/contacts`), the items second (`out/store.json` is
in the format of Cloudflare's bulk upload, at most 10,000 keys a call), the code last. Bump `v2/` in `pack.ts` and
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
