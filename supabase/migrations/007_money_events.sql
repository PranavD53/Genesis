-- ============================================================
-- Migration 007: Money desk payment events
--   * money_events - Razorpay payments and refunds from a founder's own Razorpay account, received by the
--     webhook made for their money desk. The founder's browser copies them into the venture's desk;
--     the server drops them after 90 days.
-- Server-only: RLS on, no policies, no grants to anon/authenticated.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.money_events (
  hook_id      text NOT NULL,
  event_id     text NOT NULL,
  user_id      uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  kind         text NOT NULL CHECK (kind IN ('sale', 'expense')),
  amount       numeric(14, 2) NOT NULL CHECK (amount > 0),
  fee          numeric(14, 2) NOT NULL DEFAULT 0 CHECK (fee >= 0),
  happened_at  timestamptz NOT NULL,
  note         text NOT NULL DEFAULT '',
  received_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (hook_id, event_id)
);

CREATE INDEX IF NOT EXISTS money_events_by_desk ON public.money_events (user_id, hook_id, received_at);

ALTER TABLE public.money_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.money_events FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.money_events FROM anon, authenticated;
