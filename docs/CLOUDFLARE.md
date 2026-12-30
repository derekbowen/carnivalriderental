# Hosting on Cloudflare

Founder decision 2026-12-30: the site moves from Vercel to Cloudflare Workers, because of the cost (Vercel was
about $55 in December, mostly bots; Workers Paid is $5 a month and includes 10 million requests).

**Status (2026-12-30):** built and tested locally in Cloudflare's own runtime; the repo is ready to connect. Not
deployed yet: R2 is not turned on in the Cloudflare account. `carnivalriderental.us` still points at Vercel. Update
this section when that changes.

## How it fits together

| Part | What it does | Where |
|---|---|---|
| Worker `carnivalriderental` | The Next.js site, converted by OpenNext | `open-next.config.ts`, `cloudflare/worker.ts` |
| Static files | Photos, scripts and styles, served without running the Worker (not billed) | `wrangler.jsonc` `assets`, `public/_headers` |
| R2 bucket `carnivalriderental-cache` | Stored pages. A page older than its `revalidate` time is refreshed in the background | `open-next.config.ts` |
| Durable Object `DOQueueHandler` | One refresh per page at a time | `wrangler.jsonc` |
| Hyperdrive `HYPERDRIVE` | Connection pool to the ledger (Supabase Postgres) | `src/lib/access/db.ts` |
| Rate limit `FORM_LIMITER` | 30 posts per visitor, form and minute, on every public form | `src/lib/access/flood.ts` |
| Cron, every 10 minutes | Runs `/api/lifecycle/run` with `CRON_SECRET` | `cloudflare/worker.ts` |

Rules that differ from an ordinary Node server:

- **No project files at run time.** The local SQLite request queue does not exist there; its pages answer 404. The
  ledger's tables are created by `npm run access:migrate -- --concierge`, never by the running site.
- **A database connection belongs to one request.** `db.ts` opens a pool per request; Hyperdrive keeps the real ones.
- **Hyperdrive query caching must be off.** With it on, a customer could see an old unlock count or pass status.
- **128 MB of memory in all**, for the program and its data. Never cache copies of rides per place or per page. The
  site used 112 MB and growing before `ridesNear` stopped caching, 40 MB after. `tests/cloudflare.test.ts` guards this.
- **Processor time is billed.** Pages that do not depend on the visitor need `revalidate` and `generateStaticParams`
  (an empty list is fine), or every visit, bots included, rebuilds them.
- **Visitor location** comes from Cloudflare. OpenNext passes it on under the `x-vercel-ip-*` names, which is what
  `visitor-place.ts` reads.
- **Request logs are off** (`invocation_logs: false`), because addresses such as `/pass/open?t=…` are private.

## Setting it up (once)

1. Cloudflare account: turn on **Workers Paid** ($5/month) and **R2** (free at this size; it asks for a card).
2. `npx wrangler r2 bucket create carnivalriderental-cache`. Pages are stored per build and old builds stay (a few
   hundred MB each at most; 10 GB is free). Delete old builds' folders by hand if it fills up; no expiry rule, because
   that would also delete the running build's pages.
3. The database login and Hyperdrive. The site signs in as `crr_site`, which has only the rights the site uses
   (`src/lib/access/site-login.sql`, applied to the live database 2026-12-30; **locked: no password and no right to log
   in yet**). To activate it, once the Cloudflare token has Account → Hyperdrive → Edit: make a random password, set it
   with `ALTER ROLE crr_site LOGIN PASSWORD '…'` (give the database the SCRAM verifier, not the password), and in the
   same sitting create the Hyperdrive config `carnivalriderental-ledger` with `--caching-disabled` and at most 15
   connections (the database allows 60 in all). Use Supabase's direct connection, or the session pooler (port 5432) if
   Hyperdrive cannot reach that. Put the id in `wrangler.jsonc` as `"hyperdrive": [{ "binding": "HYPERDRIVE", "id": "…" }]`.
   The password exists only in Hyperdrive; if it is ever needed again, set a new one.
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

**Going live** (needs the founder's yes): in `wrangler.jsonc` set `SITE_URL` to `https://carnivalriderental.us`,
`PUBLIC_INDEXING` to `"true"`, `EMAIL_MODE` to `"live"`, `crons` to `["*/10 * * * *"]`, `workers_dev` to `false`, and add
`"routes": [{ "pattern": "carnivalriderental.us", "custom_domain": true }, { "pattern": "www.carnivalriderental.us", "custom_domain": true }]`.
Then push, and check the release, a Stripe webhook delivery and the first scheduled run. The domain's DNS is
already at Cloudflare; its records for Vercel have to be removed first. Email (MX, SPF, DKIM) records stay.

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
