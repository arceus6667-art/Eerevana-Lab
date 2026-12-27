-- Eerevna Labs Migration 0001: Baseline Schema & Single-Administrator Invariant
-- Non-destructive idempotent reference migration for PostgreSQL 15+ (Cloud SQL / Supabase compatible).
-- Core tables are managed declaratively via Drizzle ORM (`src/db/schema.ts`).

-- Single-Administrator Partial Unique Index:
-- Guarantees at the PostgreSQL storage layer that at most ONE user row may hold role = 'admin'.
CREATE UNIQUE INDEX IF NOT EXISTS users_single_admin_idx
  ON public.users (role)
  WHERE (role = 'admin');

-- Singleton Primary Staff Vault Constraint:
-- Ensures `_internal_staff_auth_vault` can never store more than one active staff credential record.
CREATE UNIQUE INDEX IF NOT EXISTS staff_vault_singleton_idx
  ON public._internal_staff_auth_vault (singleton_key);

-- High-frequency operational lookup indexes (non-destructive)
CREATE INDEX IF NOT EXISTS research_projects_visibility_approval_idx
  ON public.research_projects (visibility, approval_status);

CREATE INDEX IF NOT EXISTS internship_applications_user_project_idx
  ON public.internship_applications (user_id, project_id, status);

CREATE INDEX IF NOT EXISTS intern_tasks_intern_status_idx
  ON public.intern_tasks (intern_user_id, status);

CREATE INDEX IF NOT EXISTS session_attendance_session_user_idx
  ON public.session_attendance (session_id, user_id);

CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx
  ON public.audit_logs (created_at DESC);
