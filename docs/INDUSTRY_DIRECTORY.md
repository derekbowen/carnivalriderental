# Industry directory

Founder, 2027-01-01: list amusement parks across the U.S., the companies that insure portable rides, the ride
manufacturers and the companies that supply carnival games. It is its own side of the site (`/industry`, own tab and
menu), never mixed with renting or buying, and everything on it is free.

| Page | Data |
|---|---|
| `/industry/amusement-parks` and `/industry/amusement-parks/{state}` | `src/lib/industry/parks.json` |
| `/industry/ride-insurance` | `src/lib/industry/insurers.json` |
| `/industry/ride-insurance/{state}`, 50 pages (`/insurance/ca` and `/insurance/california` lead there) | the same list, and `src/lib/industry/ride-laws.json` |
| `/industry/insurance-companies/{company}`, a page per insurer | its entry in `insurers.json` (`profile`) |
| `/industry/insurance-for/{what}`: bounce houses, carnival rides, food stands ... | `src/lib/industry/covers.ts` (our words) and the same list |
| `/industry/ride-manufacturers` | `src/lib/industry/makers.json` |
| `/industry/game-suppliers` | `src/lib/industry/game-suppliers.json` |

Wording, groups and questions to ask: `src/lib/industry/index.ts`. Pages: `src/components/industry/IndustryPages.tsx`.
Search engines and sitemap: `src/lib/industry/gate.ts`. Every page is in both since 2027-01-02 (founder: "all the pages go for
Google"); the floors below (three entries, something of its own) hold only while `TRIM_THIN_PAGES` in `pilot.ts` is on.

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

## Insurance by state (founder, 2027-01-01)

"Find all insurance companies, sort it by state." A state's page shows, in this order: what the state's own law asks for,
the companies based there, the ones whose website names the state, and the ones that say they work nationwide. A company is
never shown in a state on a guess: `states` is `"all"` only when its website says nationwide, a list of codes when it names
them, and `null` when it doesn't say (then it is only on the state page of its own office and on the full list).

`ride-laws.json` comes only from the law text or the state office's own page, with that link. `insurance` is `required`,
`not-in-law` (the ride law was read and has no such duty) or `null` (not confirmed; the page says so and names the state
office). An amount is shown only with `required`. Laws change: check all fifty every January, and change the date in
`StateLaw` (`IndustryPages.tsx`) only after doing so. While thin pages are
held back, a page with nothing of its own state is noindex (`insuranceGate`).

## A page per insurer (founder, 2027-01-01)

"Make like a nice profile for them ... basically like the best free advertising." Each company's page shows what it covers
(`covers`, from `covers.ts`), the equipment it names, what it says it doesn't take, where it works, policies, published
limits and prices, how to buy, and what to ask. Every fact comes from its own website; what it doesn't say is left out, not
guessed. An insurer is under "Carnival rides" only when it names carnivals or rides that travel; one that
names rides inside parks is under "Parks and fun centers". "Jumpers only" and the like (`specialty`) are worked out from `covers`. No people's names, no emails, no reviews or
ratings, nothing copied word for word. Many local agencies use the same ready-made website, so while thin pages
are held back, a page with nothing only that company says is noindex and out of the sitemap (`insurerGate`). Entries whose page is such
ready-made text carry `readyMade`: one line each on a state's page, under the ones that wrote their own. A company's
`slug` never changes once live. We don't sell or arrange insurance and nobody pays to be listed.

## Keeping it right

Check the links twice a year (spring, before parks open, and autumn): a website that is gone or changed hands loses its link
or its place. Requests to be added, corrected or taken down come to support@ and are honoured.
