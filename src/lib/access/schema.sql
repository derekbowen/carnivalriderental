-- Event Access ledger. Portable SQL: runs unchanged on Postgres (production) and SQLite (local, e2e).
-- Text ids, ISO-8601 text timestamps, integer flags, JSON as text. References listings by id only;
-- never a copy of listing content. See docs/PAID_ACCESS_ARCHITECTURE.md.

CREATE TABLE IF NOT EXISTS access_products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  stripe_price_id TEXT,
  -- 0 since 2026-12-31: the free directory's own product (config.ts, FREE_PRODUCT).
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  currency TEXT NOT NULL,
  unlock_limit INTEGER NOT NULL CHECK (unlock_limit > 0),
  validity_days INTEGER NOT NULL CHECK (validity_days > 0),
  minimum_matches INTEGER NOT NULL CHECK (minimum_matches >= 1),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS access_event_requests (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  -- YYYY-MM-DD, or NULL when the customer left it blank (optional since 2026-10-18; db.ts PG_ALTERS).
  event_date TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  zip TEXT,
  event_type TEXT,
  ride_type TEXT,
  ride_class TEXT,
  listing_id TEXT,
  attendance INTEGER,
  budget_cents INTEGER,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  -- Anonymised match snapshot (operators, their matching rides, distance). No identity, no contact.
  match_json TEXT NOT NULL,
  matched_operators INTEGER NOT NULL,
  product_id TEXT NOT NULL REFERENCES access_products(id),
  status TEXT NOT NULL CHECK (status IN ('matched', 'insufficient')),
  source_path TEXT,
  created_at TEXT NOT NULL,
  -- The qualifying questions (founder decision 2026-12-31, qualify.ts). ready: 1 may see contacts, 0 was stopped,
  -- NULL never answered them. crm_synced_at: when the person was added to the Emailit audience (email/audience.ts).
  contact_name TEXT,
  phone TEXT,
  organization TEXT,
  answers_json TEXT,
  ready INTEGER,
  crm_synced_at TEXT
);
CREATE INDEX IF NOT EXISTS access_event_requests_email ON access_event_requests (email);

CREATE TABLE IF NOT EXISTS access_purchases (
  id TEXT PRIMARY KEY,
  event_request_id TEXT NOT NULL REFERENCES access_event_requests(id),
  product_id TEXT NOT NULL REFERENCES access_products(id),
  email TEXT NOT NULL,
  -- Terms copied at purchase time so later product changes never alter old purchases.
  unlock_limit INTEGER NOT NULL,
  validity_days INTEGER NOT NULL,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL,
  stripe_checkout_session_id TEXT UNIQUE,
  stripe_payment_intent_id TEXT UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'failed', 'expired', 'refunded', 'partially_refunded', 'disputed')),
  refund_cents INTEGER NOT NULL DEFAULT 0,
  paid_at TEXT,
  refunded_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS access_purchases_email ON access_purchases (email);

CREATE TABLE IF NOT EXISTS access_stripe_events (
  stripe_event_id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  purchase_id TEXT,
  received_at TEXT NOT NULL,
  processed_at TEXT,
  result TEXT
);

CREATE TABLE IF NOT EXISTS access_passes (
  id TEXT PRIMARY KEY,
  purchase_id TEXT NOT NULL UNIQUE REFERENCES access_purchases(id),
  event_request_id TEXT NOT NULL REFERENCES access_event_requests(id),
  email TEXT NOT NULL,
  unlock_limit INTEGER NOT NULL CHECK (unlock_limit > 0),
  unlocked_count INTEGER NOT NULL DEFAULT 0 CHECK (unlocked_count >= 0 AND unlocked_count <= unlock_limit),
  status TEXT NOT NULL CHECK (status IN ('active', 'revoked', 'expired')),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  revoked_at TEXT,
  revoke_reason TEXT
);
CREATE INDEX IF NOT EXISTS access_passes_email ON access_passes (email);

CREATE TABLE IF NOT EXISTS access_unlocks (
  id TEXT PRIMARY KEY,
  pass_id TEXT NOT NULL REFERENCES access_passes(id),
  sharetribe_operator_id TEXT NOT NULL,
  first_revealed_at TEXT NOT NULL,
  -- Immutable: exactly the fields shown to the customer at reveal time.
  contact_snapshot TEXT NOT NULL,
  ip_hash TEXT,
  user_agent TEXT,
  reported_dead_at TEXT,
  credit_restored_at TEXT,
  UNIQUE (pass_id, sharetribe_operator_id)
);
-- How many searches one visitor opened today (service.ts, FREE_LIMITS).
CREATE INDEX IF NOT EXISTS access_unlocks_visitor ON access_unlocks (ip_hash, first_revealed_at);

CREATE TABLE IF NOT EXISTS access_magic_links (
  token_hash TEXT PRIMARY KEY,
  pass_id TEXT NOT NULL REFERENCES access_passes(id),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_used_at TEXT
);

-- Operator contacts: the locked data Event Access sells (founder decision 2026-12-26: our own database
-- instead of Sharetribe). Keyed by the opaque operator key of src/lib/inventory/operators.json. On Postgres
-- it was created by a migration with row-level security, no policies and no anon grants (directory.ts).
CREATE TABLE IF NOT EXISTS operator_directory (
  operator_key TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  company_name TEXT,
  contact_name TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  hq_city TEXT,
  hq_state TEXT,
  claimed INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Cache of "does this operator have a usable contact channel" for the pre-payment count. Flags only,
-- never contact values. Here and in access_unlocks the column sharetribe_operator_id holds the operator
-- key (it held a Sharetribe id until 2026-12-26; the column name is kept).
CREATE TABLE IF NOT EXISTS operator_contact_status (
  sharetribe_operator_id TEXT PRIMARY KEY,
  has_phone INTEGER NOT NULL,
  has_email INTEGER NOT NULL,
  has_website INTEGER NOT NULL,
  claimed INTEGER NOT NULL,
  checked_at TEXT NOT NULL
);

-- Zero-match funnel (founder decision 2026-10-14, src/lib/access/fallback.ts). One row per event:
-- zero_exact_match        the exact search couldn't be sold (fewer contactable operators than the minimum)
-- fallback_match_shown    alternatives were offered; detail_json holds the offers (counts and distances only)
-- fallback_match_clicked  the customer picked one; result_event_request_id is the request it created
-- manual_search_requested the customer asked us to search by hand
-- No identity or contact data: offers are anonymous counts, and the customer's details stay on the request.
CREATE TABLE IF NOT EXISTS access_funnel_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (name IN ('zero_exact_match', 'fallback_match_shown', 'fallback_match_clicked', 'manual_search_requested')),
  event_request_id TEXT NOT NULL REFERENCES access_event_requests(id),
  result_event_request_id TEXT REFERENCES access_event_requests(id),
  requested_ride_type TEXT,
  requested_ride_class TEXT,
  fallback_kind TEXT,
  fallback_ride_type TEXT,
  radius_miles INTEGER,
  detail_json TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS access_funnel_events_request ON access_funnel_events (event_request_id);
CREATE INDEX IF NOT EXISTS access_funnel_events_result ON access_funnel_events (result_event_request_id);
CREATE INDEX IF NOT EXISTS access_funnel_events_name ON access_funnel_events (name, created_at);

-- Lifecycle email (founder decision 2026-10-14, src/lib/lifecycle). One row per logical email:
-- dedupe_key makes each one at most once (a 'blocked' or 'failed' row is retried while still due).
-- Holds the customer's own address and which template went out; never operator data.
CREATE TABLE IF NOT EXISTS access_lifecycle_emails (
  id TEXT PRIMARY KEY,
  template TEXT NOT NULL CHECK (template IN ('saved_search', 'search_abandonment_1h', 'search_abandonment_24h', 'checkout_abandonment_1h', 'purchased_no_unlock_2h')),
  dedupe_key TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  event_request_id TEXT REFERENCES access_event_requests(id),
  purchase_id TEXT REFERENCES access_purchases(id),
  pass_id TEXT REFERENCES access_passes(id),
  status TEXT NOT NULL CHECK (status IN ('sending', 'sent', 'blocked', 'suppressed', 'failed')),
  reason TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  subject TEXT,
  personalized INTEGER NOT NULL DEFAULT 0,
  delivered_to TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS access_lifecycle_emails_email ON access_lifecycle_emails (email, updated_at);

-- Unsubscribed addresses (durable; the app's SQLite suppression list exists only on a development machine).
CREATE TABLE IF NOT EXISTS access_email_suppressions (
  email TEXT PRIMARY KEY,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- Scheduled jobs: last start per job, so overlapping or too-frequent runs are skipped.
CREATE TABLE IF NOT EXISTS access_job_runs (
  name TEXT PRIMARY KEY,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  result TEXT
);

-- "List your rides" applications (one row per email; resubmits update it). Until 2026-12-30 they went to the
-- app's SQLite file, which the live host threw away.
CREATE TABLE IF NOT EXISTS operator_applications (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL,
  submissions INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Rides for sale (founder decision 2026-12-31, src/lib/sale): ads on other websites, one page of ours each. Facts
-- only (title, price, date, link); never a description, a photo or a seller's details. A separate world from the
-- rental directory: nothing here refers to a rental listing or an operator.
CREATE TABLE IF NOT EXISTS sale_listings (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  section TEXT NOT NULL,
  -- BIGINT: a ride can cost more than 21 million dollars in cents.
  price_cents BIGINT,
  posted_on TEXT,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  ended_at TEXT,
  UNIQUE (source, source_ref)
);
CREATE INDEX IF NOT EXISTS sale_listings_open ON sale_listings (ended_at, section);

-- What buyers told us they want (the form on the for-sale pages).
CREATE TABLE IF NOT EXISTS sale_inquiries (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  organization TEXT,
  wants TEXT NOT NULL,
  listing_id TEXT,
  section TEXT,
  state TEXT,
  budget TEXT NOT NULL,
  timing TEXT NOT NULL,
  experience TEXT NOT NULL,
  paying TEXT,
  details TEXT,
  source_path TEXT,
  crm_synced_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sale_inquiries_created ON sale_inquiries (created_at);

-- The sign-up box at the bottom of every page and the form everybody fills in (src/lib/leads/signup.ts): who is here for what.
CREATE TABLE IF NOT EXISTS email_signups (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  kind TEXT NOT NULL,
  state TEXT,
  source_path TEXT,
  name TEXT,
  phone TEXT,
  crm_synced_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (email, kind)
);
CREATE INDEX IF NOT EXISTS email_signups_created ON email_signups (created_at);

-- Ads people place with us (/rides-for-sale/place-an-ad, src/lib/sale/own.ts). Nothing is public until a person on the
-- team puts it up; the seller's name, phone and email never are. A copy of the public part goes to sale_listings.
CREATE TABLE IF NOT EXISTS sale_own_ads (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  condition TEXT NOT NULL,
  title TEXT NOT NULL,
  section TEXT NOT NULL,
  details TEXT NOT NULL,
  price_cents BIGINT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  video_url TEXT,
  photos INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  organization TEXT,
  crm_synced_at TEXT,
  decided_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sale_own_ads_status ON sale_own_ads (status);

-- Carnival jobs (src/lib/jobs): official job orders and ads placed with us. All of it may be shown once status is 'up'.
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  status TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  details TEXT,
  company TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  travels INTEGER NOT NULL DEFAULT 0,
  housing INTEGER NOT NULL DEFAULT 0,
  pay_from_cents BIGINT,
  pay_to_cents BIGINT,
  pay_per TEXT NOT NULL,
  openings INTEGER,
  hours INTEGER,
  experience_months INTEGER,
  starts_on TEXT,
  ends_on TEXT,
  apply_by TEXT NOT NULL,
  url TEXT,
  posted_on TEXT NOT NULL,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  ended_at TEXT
);
CREATE INDEX IF NOT EXISTS jobs_open ON jobs (status, apply_by);

-- Who placed a job ad with us. Never on a page: people apply with the form on the ad and the answers go to this address.
CREATE TABLE IF NOT EXISTS job_posters (
  job_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  decided_at TEXT,
  created_at TEXT NOT NULL
);

-- Who applied for a job placed with us.
CREATE TABLE IF NOT EXISTS job_applications (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  state TEXT,
  adult TEXT NOT NULL,
  experience TEXT NOT NULL,
  start_when TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS job_applications_created ON job_applications (created_at);

-- One row each time a visitor opens an ad's own page: which equipment people want, and roughly where they are.
CREATE TABLE IF NOT EXISTS sale_clicks (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL,
  state TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sale_clicks_created ON sale_clicks (created_at);
