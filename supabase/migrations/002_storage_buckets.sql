-- ============================================================
-- Migration 002: Supabase Storage Bucket for Venture Artifacts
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
