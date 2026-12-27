-- Eerevna Labs Migration 0002: Immutable Role Enforcement Trigger & Row-Level Security (RLS)
-- Non-destructive migration enforcing permanent role selection and tenant isolation at the PostgreSQL layer.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS arxiv_url TEXT,
  ADD COLUMN IF NOT EXISTS role_locked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE;

-- Permanent Role Immutability Trigger:
-- Once `role_locked_at` is set on a user row, changing `role` between 'intern' and 'researcher'
-- or escalating to 'admin' is rejected at the database engine level unless an explicit server-side
-- owner-recovery maintenance session variable (`eerevna.allow_owner_migration = 'on'`) is active.
CREATE OR REPLACE FUNCTION public.prevent_user_role_reassignment()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.role_locked_at IS NOT NULL AND NEW.role IS DISTINCT FROM OLD.role THEN
    IF current_setting('eerevna.allow_owner_migration', true) IS DISTINCT FROM 'on' THEN
      RAISE EXCEPTION 'EEREVNA_ROLE_IMMUTABLE: Account role is permanently locked and cannot be reassigned from % to %.', OLD.role, NEW.role
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_user_role_reassignment ON public.users;
CREATE TRIGGER trg_prevent_user_role_reassignment
  BEFORE UPDATE OF role ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_user_role_reassignment();

-- Row-Level Security (RLS) Enablement & Explicit Tenant Isolation Policies
-- When queries execute under a non-superuser application role with `app.current_user_id` and
-- `app.current_user_role` session parameters set per transaction, PostgreSQL enforces row boundaries.
ALTER TABLE public.research_journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.protected_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_integrity_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public._internal_staff_auth_vault ENABLE ROW LEVEL SECURITY;
ALTER TABLE public._internal_staff_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS rls_journal_owner_isolation ON public.research_journal_entries;
CREATE POLICY rls_journal_owner_isolation ON public.research_journal_entries
  USING (
    current_setting('app.current_user_role', true) = 'admin'
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
    OR (mentor_shared = TRUE AND current_setting('app.current_user_role', true) = 'researcher')
  );

DROP POLICY IF EXISTS rls_protected_docs_owner_isolation ON public.protected_documents;
CREATE POLICY rls_protected_docs_owner_isolation ON public.protected_documents
  USING (
    current_setting('app.current_user_role', true) = 'admin'
    OR owner_user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
  );

DROP POLICY IF EXISTS rls_consent_owner_isolation ON public.consent_records;
CREATE POLICY rls_consent_owner_isolation ON public.consent_records
  USING (
    current_setting('app.current_user_role', true) = 'admin'
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
  );

DROP POLICY IF EXISTS rls_integrity_owner_or_admin ON public.research_integrity_records;
CREATE POLICY rls_integrity_owner_or_admin ON public.research_integrity_records
  USING (
    current_setting('app.current_user_role', true) IN ('admin', 'researcher')
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
  );

DROP POLICY IF EXISTS rls_staff_vault_admin_only ON public._internal_staff_auth_vault;
CREATE POLICY rls_staff_vault_admin_only ON public._internal_staff_auth_vault
  USING (current_setting('app.current_user_role', true) = 'admin');

DROP POLICY IF EXISTS rls_staff_sessions_admin_only ON public._internal_staff_sessions;
CREATE POLICY rls_staff_sessions_admin_only ON public._internal_staff_sessions
  USING (current_setting('app.current_user_role', true) = 'admin');
