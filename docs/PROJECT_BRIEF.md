# Project brief: Carnival Ride Rental (carnivalriderental.us)

Owner and operator: **10000 Solutions LLC** (founder Derek Bowen). This repository is separate from Pool Rental Near Me and must never touch PRNM code, infrastructure, its Sharetribe marketplace, its Stripe account or any other business.

## The business model (founder decision 2026-12-31; this supersedes every earlier model)

**Carnival Ride Rental is a free directory of carnival rides and equipment, and a record of who is looking for what, and where.**

The founder's reasoning: nobody has all of it in one place, so list everything we can find; let people use it for free to get traffic; and collect who wants which ride, where and when, because that is what a business can be built on later. How to charge is decided later.

1. Anyone browses for free: every ride and piece of equipment has its own page, with a plain-English explanation for people outside the carnival business (`src/lib/explain`).
2. To get an operator's phone number a visitor fills in the form at `/connect`: the event, what a ride really costs, their budget, who they are, and "are you ready?". **Contacts are free but only for people who qualify** (`src/lib/access/qualify.ts`): a real event with a place to put it, a budget that fits the ride, and a yes. The others see "You're not ready for this yet" and what to settle first. The server decides, from the saved answers.
3. Every entry is saved either way, sent to the team by email, added to our own Emailit lists, one for each reason people come (`src/lib/leads/emailit-sync.ts`; `docs/EMAIL.md`) and shown on `/internal/leads` and `/internal/demand` (with a file for Excel).
4. The customer and the operator deal directly. We are not a party to the rental.

**Rides for sale is a separate side of the site** (`/rides-for-sale`: own tab, menu, footer, data and form; never mixed with rentals). A daily scan (`src/lib/sale/scan.ts`) reads the ads other websites list. We keep facts only (title, price, date, link), write our own explanation, and send the visitor to the ad. No seller contacts, descriptions or photos are copied.

The cost figures shown to renters (`src/lib/pricing/published-prices.ts`) are the founder's own ranges of 2027-01-02 for what each kind really goes for, and prices U.S. rental companies publish for the kinds the founder gave none for. They are a guide, never a quote, and stand at the top of ride and category pages with how many are listed.

**Paid Event Access is switched off, not removed:** `DIRECTORY_MODE=paid` brings back everything in the next section. Passes bought before this date keep their terms.

**Industry directory (founder, 2027-01-01):** the site also lists amusement parks by state, companies that insure portable
rides, ride manufacturers and game suppliers, free, as its own side of the site (`docs/INDUSTRY_DIRECTORY.md`).

## The paid model (founder decision 2026-10-06; off since 2026-12-31)

**Carnival Ride Rental is a national carnival ride discovery and operator-access platform.**

Independent carnival operators manage or claim their own inventory. Visitors browse ride inventory, photos, specifications, service areas, city, state and event information for free. Customers may purchase **Event Access**: direct contact information for matching independent carnival operators. Carnival Ride Rental keeps the access fee. Operators do not receive rental payments through Carnival Ride Rental. Pricing, scheduling, availability, contracts, insurance requirements and payment for the actual carnival rental are handled directly between the customer and the operator.

What we sell is **access and discovery**, not the ride rental. The public internet problem we solve: carnival ride inventory is fragmented across hundreds of small operators, poor websites, PDFs, Facebook pages and outdated directories. We aggregate and normalise it.

The funnel is **Find → Evaluate → Connect**:

1. A visitor lands on a ride, city, city × ride, state, event or directory page from Google, or searches `/s`.
2. They evaluate rides for free: title, type, class, photo, verified facts, approximate location, home state, service states, distance, event fit, related rides.
3. They start Event Access with their event (date, city, state, ride type). Before any payment the server counts the unique, contactable, relevant operators and says so honestly.
4. They pay Carnival Ride Rental through our own standard Stripe account (Checkout; no Stripe Connect; no operator payout).
5. A server-verified payment creates a durable **access pass** (two products, founder decision 2026-10-12: **Event Access $19.99** ($99 until 2026-12-30) and **Ferris Wheel Event Access $199** for requests whose resolved ride type is any Ferris wheel variant; each covers one event, up to 5 distinct operators, 30 days; all figures live in `access_products`, the tier is resolved server-side by `src/lib/access/pricing.ts` from the same validated ride requirement that drives matching).
6. On the pass page they unlock operators one at a time. The server retrieves the operator's contact details from our private operator directory and records exactly what was revealed.
7. The customer and operator deal directly. We are not a party to the rental.

### What Carnival Ride Rental does not do

- collect the carnival rental payment, pay operators, hold funds, charge a commission, or act as seller of record for operator rentals;
- require Stripe Connect, payout onboarding or marketplace transaction acceptance from operators;
- guarantee a booking, availability, a quote or a response from any operator;
- synchronise operator calendars (first version);
- show operator identity or contact details to anyone who has not been through the qualifying form (in paid mode: without a valid access pass).

### Infrastructure roles

| System | Role |
|---|---|
| **Inventory snapshot (this repo)** | the public ride catalog: `src/lib/inventory/rides.json` and photos in `public/ride-photos/`. No operator identity. |
| **Our Next.js app** | SEO pages, search, discovery, matching, the Event Access funnel, contact reveal. |
| **Stripe (our standard account)** | the customer's access-fee payment. No Connect, no payouts, no commission. |
| **Access ledger (Postgres, Supabase)** | product configuration, event requests, purchases, passes, unlock limit and count, unlocked operators with an immutable reveal snapshot, expiration, refund and revocation, Stripe webhook idempotency, audit. Since 2026-12-26 also the private operator directory (company name and contact). References operators by our opaque operator key. See `docs/PAID_ACCESS_ARCHITECTURE.md`. |

**Future sessions must not reintroduce Stripe Connect, marketplace checkout, operator payouts, booking transactions or Sharetribe without a new, explicit founder decision recorded here.**

**Founder decision 2026-12-26:** the site runs without Sharetribe. The Sharetribe marketplace was shut off and its credentials are refused, so the committed inventory snapshot, our own copies of the ride photos and the private `operator_directory` table replaced it. The product is unchanged: free browsing, then Event Access through our own Stripe checkout.

## Non-negotiable product rules

- **Locked data** (operator company name where it identifies the supplier, contact person, phone, email, direct website, exact address, direct booking instructions) is never in HTML, hydration data, JSON-LD, metadata, Open Graph, image alt text, API responses, static exports, sitemaps, analytics or logs before a server-side entitlement check. Paid pages are `private, no-store` and noindex.
- **Public data** may include: ride title and type, class, manufacturer and model when verified, specifications when verified, photos we are entitled to display, approximate location, home state, service states, approximate distance, event suitability, related rides.
- Operator access is given per **operator**, not per listing: five rides from one company are one operator. Operators with no usable contact channel are never counted or shown as reachable.
- Never claim availability, a price for the rental, a guaranteed response, reviews, ratings, supplier counts, insurance or certifications. Unknown stays unknown.
- Pricing and limits for Event Access live in configuration (`access_products`), never hard-coded in copy or logic. Old purchases keep the terms they were bought with.
- Payments are server-verified (Stripe webhook or server-side session retrieval). A success redirect alone proves nothing. Idempotent processing; concurrency-safe unlock counting.
- Inventory ingestion (company import, listing import, photo provenance, validation, anonymisation, claim) is a first-class capability and must keep its controls: deduplication, source provenance, operator identity resolution, image rights, taxonomy consistency.
- SEO: existing canonical URLs never change; the indexing gates in `src/lib/inventory` and `src/lib/seo/publication.ts` stay; nothing is mass-indexed because of this pivot. Later, separately: every public page with enough supply was opened to indexing (founder decision 2026-10-27, `docs/PSEO_INDEXING_PLAN.md` §10).

## Economics (paid mode; nothing is charged since 2026-12-31)

| Amount | Owner |
|---|---|
| Event Access fee | Carnival Ride Rental (100%) |
| Rental price, delivery, crew, permits, insurance | agreed directly between customer and operator; never shown as ours |
| Stripe processing on the access fee | Carnival Ride Rental |

## Entities

```
Equipment (ride, inventory snapshot)  ──listed by──►  Operator (operator directory)       
      │                                                     │
      └──located/serves──► Geography (home state, service states, approximate base)
      └──fits──► Event type (taxonomy)
Customer ──► Event request ──► Purchase ──► Access pass ──► Unlocks (operator, snapshot, time)
```

The taxonomy (`src/lib/taxonomy`, `src/lib/inventory/match.ts`) is ride-first but not ride-only: equipment classes beyond rides (inflatables, games, concessions, generators, tents, stages) can be added as classes and types without changing the page templates or the access model. Carnival rides remain the wedge.

## Origin

A single Ferris wheel rental sold from a WordPress site out-earned a full year of PRNM. The hard part was never the transaction; it was finding who actually owns the ride. This product sells that answer.
