-- ============================================================
-- Migration 008: Always-on monitoring
--   * monitor_watches  - the ventures Genesis checks once a day for funding openings, government schemes and
--     news, and the links each has already looked at. A row ends when the founder turns the check off, the
--     venture is removed or the account is deleted.
--   * monitor_findings - what a check found, waiting for the founder's browser to add it to the venture's
--     alerts. The server drops them after 30 days.
-- Server-only: RLS on, no policies, no grants to anon/authenticated.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.monitor_watches (
  user_id       uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  venture_id    text NOT NULL,
  venture_name  text NOT NULL,
  industry      text NOT NULL DEFAULT '',
  location      text NOT NULL DEFAULT '',
  focus         text NOT NULL DEFAULT '',
  checked_at    timestamptz,
  seen          text[] NOT NULL DEFAULT '{}',
  updated_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, venture_id)
);

CREATE INDEX IF NOT EXISTS monitor_watches_due ON public.monitor_watches (checked_at NULLS FIRST);

CREATE TABLE IF NOT EXISTS public.monitor_findings (
  user_id     uuid NOT NULL,
  venture_id  text NOT NULL,
  finding_id  text NOT NULL,
  kind        text NOT NULL CHECK (kind IN ('funding', 'scheme', 'news')),
  severity    text NOT NULL CHECK (severity IN ('critical', 'opportunity', 'watch')),
  headline    text NOT NULL,
  impact      text NOT NULL DEFAULT '',
  action      text NOT NULL DEFAULT '',
  url         text NOT NULL,
  found_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, venture_id, finding_id),
  FOREIGN KEY (user_id, venture_id) REFERENCES public.monitor_watches (user_id, venture_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS monitor_findings_by_watch ON public.monitor_findings (user_id, venture_id, found_at);

ALTER TABLE public.monitor_watches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitor_watches FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.monitor_watches FROM anon, authenticated;

ALTER TABLE public.monitor_findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitor_findings FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.monitor_findings FROM anon, authenticated;
