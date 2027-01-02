-- The live site's own database login, `crr_site` (docs/CLOUDFLARE.md). It can do what the site does and no more:
-- no table changes, no price changes, no deleting of customers, purchases, passes or contacts.
-- Safe to run again; it leaves the password and the right to log in as they are. A new role cannot log in until
-- a password is set (never in this file):  ALTER ROLE crr_site LOGIN PASSWORD '…';
-- A new table must be added here, or the live site cannot read it (tests/cloudflare.test.ts checks).

DO $$
DECLARE
  t text;
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'crr_site') THEN
    CREATE ROLE crr_site NOLOGIN;
  END IF;
  ALTER ROLE crr_site CONNECTION LIMIT 25;
  ALTER ROLE crr_site SET statement_timeout = '20s';
  ALTER ROLE crr_site SET idle_in_transaction_session_timeout = '60s';
  GRANT USAGE ON SCHEMA public TO crr_site;

  FOREACH t IN ARRAY ARRAY[
    'access_attribution', 'access_email_suppressions', 'access_event_requests', 'access_funnel_events',
    'access_job_runs', 'access_lifecycle_emails', 'access_lifecycle_events', 'access_magic_links',
    'access_passes', 'access_products', 'access_purchases', 'access_stripe_events', 'access_unlocks',
    'concierge_requests', 'concierge_sessions', 'email_signups',
    'job_applications', 'job_posters', 'jobs',
    'operator_applications', 'operator_contact_status', 'operator_directory',
    'sale_clicks', 'sale_inquiries', 'sale_listings', 'sale_own_ads'
  ] LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM crr_site', t);
    EXECUTE format('GRANT SELECT, INSERT ON public.%I TO crr_site', t);
    -- Prices and limits are changed by a person, not by the site.
    IF t <> 'access_products' THEN
      EXECUTE format('GRANT UPDATE ON public.%I TO crr_site', t);
    END IF;
    -- Row-level security stays on for everyone else; this policy is for this login only.
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS site_server ON public.%I', t);
    EXECUTE format('CREATE POLICY site_server ON public.%I FOR ALL TO crr_site USING (true) WITH CHECK (true)', t);
  END LOOP;

  -- A cache of "does this operator have a phone, email, website", rebuilt when contacts change.
  GRANT DELETE ON public.operator_contact_status TO crr_site;
END
$$;
