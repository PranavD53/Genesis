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
