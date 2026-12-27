# Eerevna Labs — Implementation Status & Production Readiness Report

## 1. Implemented & Verified Subsystems

| Subsystem | Status | Persistence & Authorization |
|---|---|---|
| Public Scientific Website (12+ Pages, SEO, `sitemap.xml`, `robots.txt`, JSON-LD) | Implemented | PostgreSQL `Public + Approved` queries only; zero invented statistics |
| Permanent Role Onboarding (`Option A: Intern`, `Option B: Researcher`, immutable `role_locked_at`) | Implemented | Server-side transaction (`POST /api/auth/confirm-role`) + `consent_records` + SQL trigger migration |
| Dedicated Sole-Admin MFA Portal (`/staff/login` + `/staff-login`) | Implemented | `scrypt` + AES-256-GCM TOTP + replay guard + 10 recovery codes + in-memory Bearer + CSRF + Fresh Re-Auth (`428`) |
| Intern Portal (18 Workspace Tabs) | Implemented | Firebase Auth + `intern` role isolation + project enrollment checks |
| Researcher Portal (19 Workspace Tabs) | Implemented | Firebase Auth + `researcher` role isolation + independent vs. organization-affiliated conditional workflows |
| Administrator Command Centre (20 Governance Sections) | Implemented | Strict Staff MFA + Fresh Re-Auth on sensitive mutations + hash-chained `audit_logs` |
| Eerevna Research Intelligence (11 AI Assistance Modes) | Implemented | Server-side `@google/genai` (`gemini-helium`, `store: false`), confidentiality tier block, untrusted-doc prompt-injection isolation, unverified reference warnings |
| Interactive Research Knowledge Graph | Implemented | Authorization-scoped `/api/knowledge-graph` (public vs. authorized workspace scope) |
| Programme Automation & Completion Eligibility | Implemented | `Asia/Kolkata` Fri/Sun 7–9 PM session generator, RFC 5545 `.ics` export, deterministic eligibility report (never auto-issues credentials) |
| Research Integrity Workspace & Ethics Gating | Implemented | `research_integrity_records` + human-subject/sensitive-data ethics clearance checks + misconduct reporting |
| Protected Storage Vault & Privacy Data Rights | Implemented | `.protected_storage/` confined path, 5 MB limit, allowlisted MIME, 120s HMAC signed URLs, JSON data export, deletion request queue |
| SaaS Billing & Webhook Architecture | Implemented (Policy Locked) | `billing_plans`, `billing_subscriptions`, `billing_webhook_events` (HMAC + idempotency); live payments strictly locked off until admin approval + provider configuration |

## 2. Architecture Alignment Notes (Transparent Disclosure)

- **Framework & Database Runtime**: This workspace runs on **React 19 + Vite + Express + TypeScript + Cloud SQL PostgreSQL + Drizzle ORM + Firebase Authentication + Custom Staff MFA Vault** (configured and provisioned in this environment), preserving all working public pages, portals, and PostgreSQL tables without destructive resets rather than rewriting to Next.js/Supabase. All functional, multi-tenant, security, migration, and SaaS requirements are implemented directly on this stack.
- **Draft Seed Records**: Editable draft seed projects (including the AFPI founder draft explicitly requested in Phase 1) remain transparently labeled `Draft` and are editable/removable by the sole administrator. All user/researcher/intern/credential tables contain zero fabricated accounts or statistics.

## 3. External Configuration Required Before Live Public Launch

1. **Sole Administrator Provisioning**: Set `ADMIN_SETUP_TOKEN` and `STAFF_VAULT_SECRET` in environment secrets, then complete first-run provisioning and TOTP enrollment at `/staff/login`.
2. **Optional Research Intelligence AI**: Ensure `GEMINI_API_KEY` is attached in server secrets (`Settings > Secrets`); otherwise Research Intelligence truthfully reports `Not Configured`.
3. **Optional Transactional Email**: Configure `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` to enable external email dispatch (in-app notifications are active by default).
4. **Optional Payment Collection**: Configure `PAYMENT_WEBHOOK_SECRET`, approve pricing plans, and explicitly toggle `livePaymentsEnabled` with fresh MFA re-authentication.
5. **Apply SQL RLS/Trigger Migration on Production DB Role**: Apply `migrations/0002_security_role_immutability_and_rls.sql` under your deployment's non-superuser PostgreSQL role if deploying outside AI Studio preview.
