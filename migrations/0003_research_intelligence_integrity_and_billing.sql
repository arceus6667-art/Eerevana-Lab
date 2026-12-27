-- Eerevna Labs Migration 0003: Consent Ledger, Research Integrity, AI Assistance Audit, Billing & Integration Logs
-- Applied via Drizzle schema push (`src/db/schema.ts`); preserved here as auditable SQL DDL.

CREATE TABLE IF NOT EXISTS public.consent_records (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL,
  consent_version TEXT NOT NULL DEFAULT '1.0',
  granted BOOLEAN NOT NULL DEFAULT TRUE,
  context_label TEXT,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS consent_records_user_idx ON public.consent_records(user_id);

CREATE TABLE IF NOT EXISTS public.research_integrity_records (
  id SERIAL PRIMARY KEY,
  project_id INTEGER REFERENCES public.research_projects(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  record_type TEXT NOT NULL,
  title TEXT NOT NULL,
  declaration_text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Submitted',
  requires_human_subjects_clearance BOOLEAN NOT NULL DEFAULT FALSE,
  requires_sensitive_data_clearance BOOLEAN NOT NULL DEFAULT FALSE,
  plagiarism_similarity_pct INTEGER,
  reviewer_notes TEXT,
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS research_integrity_project_idx ON public.research_integrity_records(project_id);
CREATE INDEX IF NOT EXISTS research_integrity_user_idx ON public.research_integrity_records(user_id);

CREATE TABLE IF NOT EXISTS public.ai_assistance_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  project_id INTEGER REFERENCES public.research_projects(id) ON DELETE SET NULL,
  mode TEXT NOT NULL,
  model_name TEXT NOT NULL,
  external_ai_consent_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  confidentiality_tier_at_run TEXT NOT NULL DEFAULT 'Public Open Science',
  untrusted_document_included BOOLEAN NOT NULL DEFAULT FALSE,
  prompt_injection_signal_detected BOOLEAN NOT NULL DEFAULT FALSE,
  source_validation_required BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ai_assistance_logs_user_idx ON public.ai_assistance_logs(user_id);

CREATE TABLE IF NOT EXISTS public.billing_plans (
  id SERIAL PRIMARY KEY,
  plan_key TEXT NOT NULL UNIQUE,
  audience TEXT NOT NULL DEFAULT 'Intern',
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  amount_label TEXT NOT NULL DEFAULT 'Pending Admin Approval',
  currency TEXT NOT NULL DEFAULT 'INR',
  billing_period TEXT NOT NULL DEFAULT 'Per Cohort',
  entitlements_json TEXT NOT NULL DEFAULT '[]',
  is_free BOOLEAN NOT NULL DEFAULT TRUE,
  is_approved_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.billing_subscriptions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  plan_id INTEGER NOT NULL REFERENCES public.billing_plans(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'Pending Configuration',
  provider_name TEXT NOT NULL DEFAULT 'Not Configured',
  provider_subscription_id TEXT,
  exemption_reason TEXT,
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS billing_subscriptions_user_idx ON public.billing_subscriptions(user_id);

CREATE TABLE IF NOT EXISTS public.billing_webhook_events (
  id SERIAL PRIMARY KEY,
  provider_name TEXT NOT NULL,
  external_event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
  processing_status TEXT NOT NULL DEFAULT 'Received',
  payload_summary TEXT,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.integration_delivery_logs (
  id SERIAL PRIMARY KEY,
  integration_type TEXT NOT NULL,
  recipient_or_target TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Not Configured',
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS integration_delivery_type_idx ON public.integration_delivery_logs(integration_type);
