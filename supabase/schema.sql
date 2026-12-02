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
