-- ============================================================
-- Migration 009: Document vault and activity log
--   * vault_documents - the documents in each venture's vault: what Genesis filed each one as, and the next day
--     to remind the founder to renew it. The files themselves are in the private "vault" storage bucket,
--     encrypted with the founder's own key before they leave the server.
--   * audit_logs (from 001) is now also read back as the founder's activity log: an index for paging it.
-- Server-only: RLS on, no policies, no grants to anon/authenticated.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.vault_documents (
  id            text PRIMARY KEY,
  user_id       uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  venture_id    text NOT NULL,
  venture_name  text NOT NULL DEFAULT '',
  file_name     text NOT NULL,
  mime_type     text NOT NULL,
  size          integer NOT NULL CHECK (size > 0),
  category      text NOT NULL CHECK (category IN ('registration', 'tax', 'bank', 'bills', 'contracts', 'people', 'insurance', 'other')),
  title         text NOT NULL,
  summary       text NOT NULL DEFAULT '',
  issued_on     date,
  expires_on    date,
  remind_on     date,
  uploaded_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS vault_documents_by_venture ON public.vault_documents (user_id, venture_id, uploaded_at DESC);
CREATE INDEX IF NOT EXISTS vault_documents_reminders ON public.vault_documents (remind_on) WHERE remind_on IS NOT NULL;

ALTER TABLE public.vault_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_documents FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.vault_documents FROM anon, authenticated;

-- Only ciphertext goes in, so the bucket takes one type. 6 MB: a 5 MB file plus its encryption header.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('vault', 'vault', false, 6291456, ARRAY['application/octet-stream'])
ON CONFLICT (id) DO NOTHING;

CREATE INDEX IF NOT EXISTS audit_logs_by_user_id ON public.audit_logs (user_id, id DESC);
