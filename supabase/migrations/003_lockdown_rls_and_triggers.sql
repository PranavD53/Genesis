-- ============================================================
-- Migration 003: Lock down direct client access + keep updated_at current
--
-- Genesis does not use Supabase Auth: the browser never talks to Supabase directly.
-- All reads/writes go through the Genesis server with the service-role key (which bypasses RLS)
-- and are scoped to the signed-in user there. Enabling RLS with NO policies therefore denies
-- every request made with the public anon key, including reads of app_users.password_hash.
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
