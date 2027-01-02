# Fairs across the country

Founder, 2027-01-02: "add all the fucking carnival fairs across the country page". Code: `src/lib/fairs`, `src/components/fairs`, `src/app/fairs`. Tests: `tests/fairs.test.ts`, `e2e/fairs.spec.ts`.

- **What is in it:** state, county and town fairs and festivals with a carnival: name, town or county, this year's dates where they are published, last year's dates, the fair's website, the grounds, and whether a page we read mentions a carnival or rides.
- **Where it comes from:** each state's own list (department of agriculture, association of fairs) or the fair's own page. The address is kept in `source` and shown on the fair's page. Nothing from websites that refuse automated visits, and nothing from other carnival directories.
- **What stays out:** names of people, phone numbers, email addresses, ratings, and the carnival company that brings the rides (it may be one of our operators).
- **Dates:** only published ones. Without this year's, the page says they aren't out and shows last year's as last year's. Event data for Google only with this year's dates.
- **Making the data:** one file per state in `scripts/fairs-data/`, `xx.json`, a list of `{name, kind, city, county, venue, next, last, website, rides, source}`; then `python3 -I scripts/fairs-build.py scripts/fairs-data <gazetteer folder>` writes `src/lib/fairs/fairs.json`. The gazetteer folder holds the Census Bureau's 2024 files of places, counties and county subdivisions (public domain); they give the map point for "Other fairs close by". A fair nobody places in a town or county is left out.
- **Checking the websites:** old fair addresses get bought by gambling sites. `python3 -I scripts/fairs-links.py <cache file>` looks once at every address; the bad ones land in `scripts/fairs-dead-sites.json` and the build leaves them out (an address nobody could reach stays). The same look gives the fairs' own dates: `scripts/fairs-own-dates.py` prints where they differ from the state's list, `--write` takes them over. Then build again.
- **Every autumn:** collect the new year's dates, move `YEAR` and `CHECKED` in the script, run all three scripts, release.
- A fair writes to support@ to be added, corrected or taken out.
