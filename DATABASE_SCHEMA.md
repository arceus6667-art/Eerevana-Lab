# Eerevna Labs — PostgreSQL Database Schema

All application state is persisted in normalized PostgreSQL tables defined declaratively in `src/db/schema.ts` and audited via non-destructive SQL migrations in `/migrations/`.

## Core Entity Groups (35 Normalized Tables)

1. **Identity, Permanent Roles & Consent**:
   - `users`: Single identity store with `users_single_admin_idx` partial unique index (`WHERE role = 'admin'`), `role_locked_at`, `email_verified`, academic profile URLs (`orcid_url`, `zenodo_url`, `research_gate_url`, `academia_url`, `google_scholar_url`, `arxiv_url`, `github_url`, `linkedin_url`), verification statuses, Hall of Excellence consent, and account status (`Active | Restricted | Suspended`).
   - `consent_records`: Timestamped immutable consent ledger (Role Permanence, Programme Policy, Confidentiality, Authorship Policy, Hall of Excellence, External AI Transmission, Data Privacy).
2. **Research Projects, Tenancy & Collaboration**:
   - `research_projects`, `project_workspace_records`, `project_collaborators`, `credit_contributions`, `book_projects`, `book_chapters`, `research_ideas`, `shared_resources`.
3. **Internship Programmes, Applications, Tasks & Sessions**:
   - `internship_cohorts`, `internship_applications`, `intern_tasks`, `workspace_items`, `intern_contributions`, `research_journal_entries`, `cohort_sessions`, `session_attendance`.
4. **Credentials, Editorial & Public Records**:
   - `publications_and_books`, `live_discussions`, `credentials` (unique verification code, expiration, revocation reason, audit history), `credential_recommendations`, `contact_inquiries`.
5. **Security Vault, Governance, Integrity, AI Audit & SaaS Billing**:
   - `_internal_staff_auth_vault` (singleton sole-admin scrypt hash + AES-256-GCM encrypted TOTP seed + lockout counters)
   - `_internal_staff_recovery_codes` (10 scrypt-hashed single-use recovery codes)
   - `_internal_staff_sessions` (SHA-256 hashed bearer tokens, MFA verified flag, `last_reauth_at`, expiration & revocation)
   - `audit_logs` (append-only SHA-256 hash-chained ledger)
   - `platform_policies`, `cms_content_blocks`, `finance_records`, `complaints_and_disputes`, `ethics_reviews`, `research_integrity_records`, `ai_assistance_logs`, `privacy_requests`, `protected_documents`, `billing_plans`, `billing_subscriptions`, `billing_webhook_events`, `integration_delivery_logs`, `notifications`, `support_tickets`.

## Database Migrations (`/migrations/`)

- `0001_baseline_schema.sql`: Single-admin partial unique index, singleton vault index, and high-traffic composite indexes.
- `0002_security_role_immutability_and_rls.sql`: `prevent_user_role_reassignment()` trigger blocking role mutations once `role_locked_at` is set, plus Row-Level Security (RLS) policies on sensitive tables.
- `0003_research_intelligence_integrity_and_billing.sql`: Consent records, Research Integrity records, AI assistance audit logs, billing plans/subscriptions/idempotent webhooks, and integration delivery logs.
