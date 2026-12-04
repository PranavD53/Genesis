-- ============================================================
-- Migration 006: Daily check-in reminders
--   * checkin_reminders - when to email a founder their daily check-in reminder, one row per venture.
--     The check-in plan itself lives in the venture; this is the copy the server's scheduler reads.
-- Server-only: RLS on, no policies, no grants to anon/authenticated.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.checkin_reminders (
  user_id       uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  venture_id    text NOT NULL,
  venture_name  text NOT NULL,
  email         text NOT NULL,
  founder_name  text NOT NULL DEFAULT '',
  remind_at     text NOT NULL CHECK (remind_at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  days          smallint[] NOT NULL,
  end_date      date,
  time_zone     text NOT NULL,
  last_day      date,
  updated_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, venture_id)
);

ALTER TABLE public.checkin_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkin_reminders FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.checkin_reminders FROM anon, authenticated;
