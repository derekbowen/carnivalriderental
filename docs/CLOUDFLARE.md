# Hosting on Cloudflare

Founder decision 2026-12-30: the site moves from Vercel to Cloudflare Workers, because of the cost (Vercel was
about $55 in December, mostly bots; Workers Paid is $5 a month and includes 10 million requests).

**Status (2026-12-30):** the trial runs at `https://carnivalriderental.derekbowencorp.workers.dev`, released by pushes to
`main`. Set: page store, database login, and the generated secrets `ACCESS_SESSION_SECRET`, `REQUEST_TOKEN_SECRET` and
`CRON_SECRET`. Still to set: Stripe, email, the console password and the postal address (table below).
`carnivalriderental.us` still points at Vercel. Update this section when that changes.

## How it fits together

| Part | What it does | Where |
|---|---|---|
| Worker `carnivalriderental` | The Next.js site, converted by OpenNext | `open-next.config.ts`, `cloudflare/worker.ts` |
| Static files | Photos, scripts and styles, served without running the Worker (not billed) | `wrangler.jsonc` `assets`, `public/_headers` |
| KV namespace `carnivalriderental-cache` | Stored pages. A page older than its `revalidate` time is refreshed in the background | `open-next.config.ts` |
| Durable Object `DOQueueHandler` | One refresh per page at a time | `wrangler.jsonc` |
| Hyperdrive `HYPERDRIVE` | Connection pool to the ledger (Supabase Postgres) | `src/lib/access/db.ts` |
| Rate limit `FORM_LIMITER` | 30 posts per visitor, form and minute, on every public form | `src/lib/access/flood.ts` |
| Cron, every 10 minutes | Runs `/api/lifecycle/run` with `CRON_SECRET` | `cloudflare/worker.ts` |

Rules that differ from an ordinary Node server:

- **No project files at run time.** The local SQLite request queue does not exist there; its pages answer 404. The
  ledger's tables are created by `npm run access:migrate -- --concierge`, never by the running site.
- **A database connection belongs to one request.** `db.ts` opens a pool per request; Hyperdrive keeps the real ones.
- **Hyperdrive refuses TLS**; it encrypts the way to the database itself. `db.ts` decides by where the address came from,
  never by its host name, which differs between Cloudflare and a local run.
- **Hyperdrive query caching must be off.** With it on, a customer could see an old unlock count or pass status.
- **128 MB of memory in all**, for the program and its data. Never cache copies of rides per place or per page. The
  site used 112 MB and growing before `ridesNear` stopped caching, 40 MB after. `tests/cloudflare.test.ts` guards this.
- **Processor time is billed.** Pages that do not depend on the visitor need `revalidate` and `generateStaticParams`
  (an empty list is fine), or every visit, bots included, rebuilds them.
- **Visitor location** comes from Cloudflare. OpenNext passes it on under the `x-vercel-ip-*` names, which is what
  `visitor-place.ts` reads.
- **Request logs are off** (`invocation_logs: false`), because addresses such as `/pass/open?t=…` are private.

## Setting it up (once)

1. Cloudflare account: turn on **Workers Paid** ($5/month).
2. The KV namespace `carnivalriderental-cache` for stored pages (done 2026-12-30; its id is in `wrangler.jsonc`). A
   release writes about 200 pages, 50 MB; 1 GB and a million writes a month are included. Pages are stored per build and
   old builds stay: delete keys of old builds if it fills up, with no expiry, because that would also delete the running
   build's pages. KV was chosen over R2, which OpenNext prefers, because R2 would not turn on in this account. The one
   difference is that KV may serve the old copy of a page for about a minute after a refresh.
3. The database login and Hyperdrive (done 2026-12-30). The site signs in as `crr_site`, which has only the rights the
   site uses (`src/lib/access/site-login.sql`), through the Hyperdrive config `carnivalriderental-ledger`: Supabase's
   direct connection, query caching off, at most 15 connections (the database allows 60 in all). Its id is in
   `wrangler.jsonc`. The password exists only in Hyperdrive; if it is ever needed again, set a new one with
   `ALTER ROLE crr_site PASSWORD '…'` (give the database the SCRAM verifier, not the password) and save it there.
4. Connect the repo: Workers & Pages → Create → Import a repository → `carnivalriderental`. Project name
   `carnivalriderental` (it must match `wrangler.jsonc`), branch `main`, build command `npm run cf:build`, deploy
   command `npm run cf:deploy`, builds for other branches off.
5. The ledger needs every table in `src/lib/access/schema.sql`. A new table also needs a line in
   `site-login.sql`, run again on the live database, or the site cannot read it. The live database has them all, including
   `operator_applications` (added 2026-12-30).
6. Secrets, in the dashboard (Worker → Settings → Variables and Secrets) or with `npx wrangler secret put NAME`. Choose the type "Secret":
   a plain variable added there is removed by the next release.

| Secret | Needed for |
|---|---|
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | The checkout (Carnival Ride Rental's account only). Without the key Event Access says "opening soon" |
| `ACCESS_SESSION_SECRET`, `REQUEST_TOKEN_SECRET` | Signing pass cookies and unsubscribe links. New values sign everyone out; "Lost my link" lets buyers back in |
| `CRON_SECRET` | The email schedule |
| `EMAILIT_API_KEY`, `BUSINESS_POSTAL_ADDRESS` | Email; the address is required in follow-up emails |
| `INTERNAL_USER`, `INTERNAL_PASSWORD` | The team console |
| `AI_GATEWAY_API_KEY` | AI in the chat and emails. Optional: without it both use their no-AI path |

## Releasing

**A push to `main` releases**, once the repo is connected: Cloudflare builds it with the public settings in
`wrangler.jsonc` and deploys it. Before pushing, run it here with `npm run cf:build && npm run cf:preview`. Afterwards:
`npx tsx scripts/verify-release.ts https://carnivalriderental.us --sample 25`. To go back: Worker → Deployments → roll
back, or `npx wrangler rollback`.

`npm run cf:deploy` also works from an ordinary computer, but not from a Claude cloud session: the session's proxy puts
the saved API token on every request, and the file upload needs its own one-time token (answer: 401).

**Trial first.** `wrangler.jsonc` is set for a trial on the Worker's `workers.dev` address: not indexable, no
schedule, all email to the test inbox. `SITE_URL` is that address during the trial, so Stripe returns to it.

**The domain** (moved with the founder's yes, 2026-12-30): `routes` in `wrangler.jsonc` names `carnivalriderental.us` and
its `www`; a release points both at the site, replacing any older web record for them. Email (MX, SPF, DKIM) records
stay. `www` and plain http are sent to the main address by `cloudflare/home-address.ts`. The records it replaced, for a
way back to Vercel: `carnivalriderental.us` A `216.150.1.1` and `216.150.16.1`; `www` CNAME
`04a1d810912a99d1.vercel-dns-017.com`.

**Opening checkout** (needs the founder's yes): with a live Stripe key the site keeps saying "opening soon" until all of
this is there (`accessAvailability()`): `STRIPE_SECRET_KEY` (live) and `STRIPE_WEBHOOK_SECRET` (endpoint
`https://carnivalriderental.us/api/access/webhook`), `EMAILIT_API_KEY`, and `EMAIL_MODE` `"live"` in `wrangler.jsonc`.
Set `crons` to `["*/10 * * * *"]` in the same release. Then check a webhook delivery and the first scheduled run.

## Testing

`npm run test:e2e:cloudflare` runs the browser tests against the Cloudflare build with a Postgres ledger. It needs a
throwaway local Postgres, prepared once:

```
export E2E_POSTGRES_URL=postgres://postgres:x@localhost:5432/e2e
APP_ENV=development ACCESS_DATABASE_URL=$E2E_POSTGRES_URL npm run access:migrate -- --concierge
```

Specs that need local files (the harness catalog, the old request queue) or that fake the visitor's location are
skipped there; `npm run test:e2e` runs them.

## What replaced Vercel's services

| Vercel | Now |
|---|---|
| BotID on the forms | `FORM_LIMITER` per visitor plus the existing limits. Turnstile can be added if bots get through |
| Web Analytics, Speed Insights | Cloudflare's own dashboard. The funnel stays on `/internal/funnel` |
| Vercel Cron (`vercel.json`) | Cron trigger |
| OIDC sign-in to AI Gateway | `AI_GATEWAY_API_KEY` |
