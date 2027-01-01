# Industry directory

Founder, 2027-01-01: list amusement parks across the U.S., the companies that insure portable rides, the ride
manufacturers and the companies that supply carnival games. It is its own side of the site (`/industry`, own tab and
menu), never mixed with renting or buying, and everything on it is free.

| Page | Data |
|---|---|
| `/industry/amusement-parks` and `/industry/amusement-parks/{state}` | `src/lib/industry/parks.json` |
| `/industry/ride-insurance` | `src/lib/industry/insurers.json` |
| `/industry/ride-manufacturers` | `src/lib/industry/makers.json` |
| `/industry/game-suppliers` | `src/lib/industry/game-suppliers.json` |

Wording, groups and questions to ask: `src/lib/industry/index.ts`. Pages: `src/components/industry/IndustryPages.tsx`.
Search engines and sitemap: `src/lib/industry/gate.ts` (a page needs three entries).

## Rules

- These businesses publish their own name, phone and website, and nobody rents a ride through these pages, so they are
  not locked data. What is locked stays locked: never say here that a listed business is one of our ride operators, and
  never copy anything from `operator_directory` into these files.
- Only what a business says about itself on its own website, with a link to the page that says it (the exceptions are below). No names of people, no
  email addresses, no ratings, no "best" or "trusted". Unknown stays `null`.
- We don't sell or arrange insurance and don't say a company's cover is enough or valid. Insurers that only say they
  cover inflatables are in their own group.
- Links out are `nofollow`: a listing is not a recommendation, and nobody pays for one.
- Nobody on these lists is contacted without an approved campaign.

## Where the lists come from (2027-01-01)

- **Parks:** names and towns from Wikidata (CC0) and the state lists on Wikipedia (facts only), then checked one by one
  against the park's own website. Left out: parks that closed, parks still being built, flea markets and farms without
  rides, and every park whose website is gone or now belongs to someone else (several old addresses lead to gambling
  sites), unless someone else confirms it runs; those have no link.
- **Insurers, ride makers, game suppliers:** web search, then the company's own page was opened for each one; the page that
  names the rides, games or cover is the "Where it says so" link.
  A few big names whose websites turn away automated visits (Eli Bridge, Larson, Majestic and others) are listed with
  facts from the IAAPA member directory, Coasterpedia, Wikipedia or the trade press, and link to that page. Old makers link
  to the page that tells their story (mostly Coasterpedia): "closed" is only as good as that page.

## Keeping it right

Check the links twice a year (spring, before parks open, and autumn): a website that is gone or changed hands loses its link
or its place. Requests to be added, corrected or taken down come to support@ and are honoured.
