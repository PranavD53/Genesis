-- ============================================================
-- GENESIS VENTURE OPERATING SYSTEM - STORAGE-ONLY SUPABASE SCHEMA
-- Supabase is used strictly for Storage (Postgres + Storage Bucket).
-- All OTP confirmation & email delivery uses Brevo exclusively.
-- Execute this script in your Supabase SQL Editor.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. STORAGE-BACKED IDENTITY, PROFILE, ORGANIZATION & AUDIT TABLES
-- ============================================================

-- Registered founders stored in Supabase Postgres (Auth verification handled via App + Brevo OTP)
CREATE TABLE IF NOT EXISTS public.app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  full_name text,
  otp_verified boolean NOT NULL DEFAULT true,
  last_otp_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Public & AES-256-GCM encrypted personal profile linked 1:1 to public.app_users
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES public.app_users(id) ON DELETE CASCADE,
  full_name text,
  avatar_url text,
  -- AES-256-GCM encrypted personal fields (enc_v1:iv:tag:cipher)
  encrypted_phone text,
  encrypted_country text,
  encrypted_personal_meta text,
  timezone text DEFAULT 'Asia/Kolkata',
  primary_role text NOT NULL DEFAULT 'founder',
  onboarding_completed boolean NOT NULL DEFAULT false,
  marketing_opt_in boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Multi-business / venture / incubator workspaces
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  organization_type text NOT NULL DEFAULT 'startup',
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Maps users to organizations and defines workspace role
CREATE TABLE IF NOT EXISTS public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'owner',
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

-- Optional global application roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Invitations to join an organization or cohort
CREATE TABLE IF NOT EXISTS public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'member',
  token text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  accepted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Security & compliance audit trail
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text,
  entity_id uuid,
  metadata jsonb DEFAULT '{}'::jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 2. MULTI-BUSINESS VENTURE OS & PRIVATE USER STORAGE TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS public.ventures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  name varchar(255) NOT NULL,
  idea text,
  description text,
  industry varchar(255),
  stage varchar(100) DEFAULT 'Concept',
  location varchar(255),

  -- AES-256-GCM encrypted sensitive founder personal/financial payload
  encrypted_sensitive_notes text,

  problem jsonb NOT NULL DEFAULT '{}'::jsonb,
  solution jsonb NOT NULL DEFAULT '{}'::jsonb,
  target_customers jsonb NOT NULL DEFAULT '{}'::jsonb,
  business_dna jsonb NOT NULL DEFAULT '{}'::jsonb,
  derived_insights jsonb NOT NULL DEFAULT '{}'::jsonb,
  market_analysis jsonb NOT NULL DEFAULT '{}'::jsonb,
  competitor_analysis jsonb NOT NULL DEFAULT '{}'::jsonb,
  business_model jsonb NOT NULL DEFAULT '{}'::jsonb,
  financial_profile jsonb NOT NULL DEFAULT '{}'::jsonb,
  risk_opportunity jsonb NOT NULL DEFAULT '{}'::jsonb,
  venture_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  signals jsonb NOT NULL DEFAULT '[]'::jsonb,

  verdict varchar(50) DEFAULT 'PROMISING',
  current_stage varchar(50) DEFAULT 'dna',
  is_demo_mode boolean DEFAULT false,
  ai_provider varchar(50) DEFAULT 'gemini',

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.venture_refinements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  venture_id uuid NOT NULL REFERENCES public.ventures(id) ON DELETE CASCADE,
  changed_field varchar(255) NOT NULL,
  previous_value text,
  new_value text NOT NULL,
  re_analysis_summary text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Strictly Private per-user AI Cofounder Chat History (AES-256-GCM encrypted)
CREATE TABLE IF NOT EXISTS public.cofounder_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  venture_id uuid NOT NULL REFERENCES public.ventures(id) ON DELETE CASCADE,
  role varchar(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content text DEFAULT '[ENCRYPTED]',
  encrypted_content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Live In-App Notifications Queue
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  venture_id uuid REFERENCES public.ventures(id) ON DELETE CASCADE,
  business_name text,
  severity text NOT NULL DEFAULT 'watch',
  category text NOT NULL,
  headline text NOT NULL,
  relevance_impact text NOT NULL,
  suggested_action text NOT NULL,
  source_url text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Expert Bookings & Razorpay Payments
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  venture_id uuid REFERENCES public.ventures(id) ON DELETE SET NULL,
  expert_id text NOT NULL,
  expert_name text NOT NULL,
  specialty text NOT NULL,
  topic text,
  payment_id text,
  status text NOT NULL DEFAULT 'confirmed',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  razorpay_order_id text,
  razorpay_payment_id text,
  plan_or_item text NOT NULL,
  amount_inr numeric NOT NULL,
  status text NOT NULL DEFAULT 'paid',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_app_users_email ON public.app_users(email);
CREATE INDEX IF NOT EXISTS idx_ventures_user ON public.ventures(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_org_members_user ON public.organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_cofounder_private ON public.cofounder_messages(user_id, venture_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON public.audit_logs(user_id, created_at DESC);

-- ============================================================
-- 3. STORAGE BUCKET (PDF / JSON / Markdown Venture Artifacts)
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'venture-artifacts',
  'venture-artifacts',
  false,
  10485760,
  ARRAY['application/pdf', 'application/json', 'text/markdown', 'text/plain']
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- 4. SECURITY LOCKDOWN & TRIGGERS (same as migrations/003_lockdown_rls_and_triggers.sql)
-- ============================================================
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'app_users', 'profiles', 'organizations', 'organization_members', 'user_roles', 'invitations',
    'audit_logs', 'ventures', 'venture_refinements', 'cofounder_messages', 'notifications',
    'bookings', 'payments'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;

-- Remove any permissive policies that may have been added by hand while testing.
DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname FROM pg_policies
    WHERE schemaname = 'public' AND tablename IN (
      'app_users', 'profiles', 'organizations', 'organization_members', 'user_roles', 'invitations',
      'audit_logs', 'ventures', 'venture_refinements', 'cofounder_messages', 'notifications',
      'bookings', 'payments'
    )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- Keep updated_at accurate on every UPDATE.
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['app_users', 'profiles', 'organizations', 'ventures']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%I', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      t, t
    );
  END LOOP;
END $$;

-- Payment / booking lookups
CREATE INDEX IF NOT EXISTS idx_payments_user ON public.payments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON public.bookings(user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_razorpay_payment ON public.payments(razorpay_payment_id)
  WHERE razorpay_payment_id IS NOT NULL;

-- =====================================================================
-- 5. PERSISTENT AUTH CODES, PAYMENT ORDERS & RATE LIMITS
--    (same as migrations/004_persistent_auth_payments_ratelimits.sql)
-- =====================================================================
-- ============================================================
-- Migration 004: Persistent server state
--   * auth_otps          - pending email verification / password-reset codes
--   * payment_orders     - Razorpay orders created by the server (source of truth for plans)
--   * rate_limit_buckets - fixed-window request counters
-- All three are server-only: RLS on, no policies, no grants to anon/authenticated.
-- The functions are SECURITY DEFINER and executable only by service_role.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.auth_otps (
  email       text PRIMARY KEY,
  mode        text NOT NULL CHECK (mode IN ('register', 'signin', 'reset')),
  code_hash   text NOT NULL,
  payload     jsonb NOT NULL DEFAULT '{}'::jsonb,
  attempts    int  NOT NULL DEFAULT 0,
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_orders (
  order_id    text PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('plan', 'expert')),
  item_id     text NOT NULL,
  label       text NOT NULL,
  amount_inr  numeric NOT NULL,
  venture_id  uuid,
  topic       text,
  status      text NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid')),
  payment_id  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  paid_at     timestamptz
);
CREATE INDEX IF NOT EXISTS idx_payment_orders_user_paid ON public.payment_orders(user_id, kind, status, paid_at DESC);

CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  key          text NOT NULL,
  window_start timestamptz NOT NULL,
  hits         int NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['auth_otps', 'payment_orders', 'rate_limit_buckets'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;

-- Count one hit for `p_key` in the current fixed window; true while within `p_max`.
CREATE OR REPLACE FUNCTION public.genesis_rate_hit(p_key text, p_window_seconds int, p_max int)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start timestamptz := to_timestamp(floor(extract(epoch FROM now()) / p_window_seconds) * p_window_seconds);
  v_hits  int;
BEGIN
  INSERT INTO rate_limit_buckets (key, window_start, hits) VALUES (p_key, v_start, 1)
  ON CONFLICT (key, window_start) DO UPDATE SET hits = rate_limit_buckets.hits + 1
  RETURNING hits INTO v_hits;

  -- Opportunistic cleanup of old windows (about 1 call in 100).
  IF random() < 0.01 THEN
    DELETE FROM rate_limit_buckets WHERE window_start < now() - interval '2 days';
    DELETE FROM auth_otps WHERE expires_at < now() - interval '1 day';
  END IF;

  RETURN v_hits <= p_max;
END $$;

-- Atomically check a code: counts the attempt, deletes the row on success, expiry or lockout.
-- Returns {"status": "ok"|"missing"|"expired"|"invalid"|"locked", "mode": ..., "payload": ...}
CREATE OR REPLACE FUNCTION public.genesis_consume_otp(p_email text, p_code_hash text, p_max_attempts int)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r auth_otps%ROWTYPE;
BEGIN
  SELECT * INTO r FROM auth_otps WHERE email = p_email FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'missing');
  END IF;
  IF r.expires_at < now() THEN
    DELETE FROM auth_otps WHERE email = p_email;
    RETURN jsonb_build_object('status', 'expired');
  END IF;
  IF r.code_hash = p_code_hash THEN
    DELETE FROM auth_otps WHERE email = p_email;
    RETURN jsonb_build_object('status', 'ok', 'mode', r.mode, 'payload', r.payload);
  END IF;
  IF r.attempts + 1 >= p_max_attempts THEN
    DELETE FROM auth_otps WHERE email = p_email;
    RETURN jsonb_build_object('status', 'locked');
  END IF;
  UPDATE auth_otps SET attempts = attempts + 1 WHERE email = p_email;
  RETURN jsonb_build_object('status', 'invalid');
END $$;

REVOKE ALL ON FUNCTION public.genesis_rate_hit(text, int, int) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.genesis_consume_otp(text, text, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.genesis_rate_hit(text, int, int) TO service_role;
GRANT EXECUTE ON FUNCTION public.genesis_consume_otp(text, text, int) TO service_role;


-- =====================================================================
-- 6. SHARE LINKS & FIRST-PARTY USAGE METRICS (same as migrations/005)
-- =====================================================================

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
