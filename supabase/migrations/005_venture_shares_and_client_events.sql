-- ============================================================
-- Migration 005: Share links and first-party usage metrics
--   * venture_shares - read-only links to a venture brief (only a hash of the token is stored)
--   * client_events  - anonymous page-performance and funnel events (no names, emails or content)
-- Both are server-only: RLS on, no policies, no grants to anon/authenticated.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.venture_shares (
  token_hash  text PRIMARY KEY,
  venture_id  uuid NOT NULL REFERENCES public.ventures(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL,
  revoked_at  timestamptz
);
CREATE INDEX IF NOT EXISTS idx_venture_shares_venture ON public.venture_shares(venture_id, user_id);

CREATE TABLE IF NOT EXISTS public.client_events (
  id          bigserial PRIMARY KEY,
  name        text NOT NULL,
  stage       text,
  value       double precision,
  props       jsonb NOT NULL DEFAULT '{}'::jsonb,
  anon_id     text,
  user_id     uuid REFERENCES public.app_users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_client_events_name_time ON public.client_events(name, created_at DESC);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['venture_shares', 'client_events'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;

-- Useful views for reading the metrics in the Supabase SQL editor.
CREATE OR REPLACE VIEW public.genesis_funnel_daily AS
  SELECT date_trunc('day', created_at) AS day, name, stage, count(*) AS events, count(DISTINCT anon_id) AS visitors
  FROM public.client_events
  WHERE name IN ('stage_view', 'venture_built', 'signup_completed', 'payment_completed')
  GROUP BY 1, 2, 3;

-- Units: milliseconds, except CLS which is stored x1000 (a CLS of 0.1 is 100).
CREATE OR REPLACE VIEW public.genesis_web_vitals_daily AS
  SELECT date_trunc('day', created_at) AS day, name AS metric,
         percentile_cont(0.75) WITHIN GROUP (ORDER BY value) AS p75,
         count(*) AS samples
  FROM public.client_events
  WHERE name IN ('LCP', 'CLS', 'INP', 'FCP', 'TTFB')
  GROUP BY 1, 2;

REVOKE ALL ON public.genesis_funnel_daily, public.genesis_web_vitals_daily FROM anon, authenticated;
