# Eerevna Labs — Production Readiness Assessment

**Assessment Date:** 2026-12-27  
**Release Decision:** **CONDITIONAL GO**

---

## 1. Readiness Gate Breakdown

| Release Gate | Status | Basis / Required Action |
| --- | --- | --- |
| **Application Build & Type Safety** | **PASS** | `vite build` succeeds cleanly; `tsc --noEmit` passes with 0 errors. |
| **Automated Domain, Security & DB Tests** | **PASS** | `npm test` passes `26 / 26` tests (Vitest v5.1.2), including live Cloud SQL PostgreSQL constraint & 4-way concurrency seat-race tests. |
| **Authorization & Multi-Tenant Isolation** | **PASS** | All 24 verified defects (`DEF-001` through `DEF-024`) remediated and retested; all protected APIs verified returning `401` unauthenticated; admin MFA enforced across all admin and shared multi-role routes. |
| **Database Schema, Indexes & Data Safety** | **PASS** | All 24 indexes/constraints verified in Cloud SQL `pg_indexes`; existing rows preserved with 0 leftover QA records. |
| **HTTP Security Hardening** | **PASS** | `X-Powered-By` disabled; `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy` verified live via `curl -sI`. |
| **Sole Administrator Provisioning** | **CONDITIONAL (Action Required)** | `/api/staff-auth/status` currently reports `provisioned: false`, `setupTokenRequired: false`. Before public launch, set `ADMIN_SETUP_TOKEN` + `STAFF_AUTH_SECRET`, complete initial TOTP MFA provisioning at `/staff/login`, save the 10 recovery codes offline, and remove `ADMIN_SETUP_TOKEN`. |
| **Interactive Browser OAuth E2E Verification** | **CONDITIONAL (Action Required)** | Run a live browser smoke test in staging with real Firebase Google accounts (1 Intern, 1 Researcher, 1 MFA Admin) to verify end-to-end popup OAuth sign-in, onboarding role lock, and portal rendering across mobile/desktop viewports. |
| **External Provider Integrations (`GEMINI_API_KEY`, `SMTP_*`, `PAYMENT_WEBHOOK_SECRET`)** | **CONFIGURATION BLOCKED (Safe Fail-Closed)** | Optional AI Research Intelligence, outbound SMTP emails, and live payment webhooks fail closed cleanly (`503` / safe notices) until production keys are configured. |
| **Frontend Bundle Optimization** | **ADVISORY (Non-Blocking)** | Single production JS chunk (`dist/assets/index-CmcapatJ.js`, `4.5 MB` uncompressed) works reliably but should be split via `React.lazy()` per portal before high-traffic marketing campaigns. |

---

## 2. Go-Live Sign-Off Conditions
Eerevna Labs is approved for staging/controlled launch immediately, and for full public production launch **once the following 4 operational prerequisites are completed**:
1. Set `STAFF_AUTH_SECRET` and `ADMIN_SETUP_TOKEN` in production environment variables.
2. Provision the single authorized administrator account with TOTP MFA at `/staff/login` and store the 10 generated one-time recovery codes in an offline password manager/vault.
3. Configure HTTPS/TLS with `Strict-Transport-Security` at the edge reverse proxy and verify Firebase Authorized Domains match the production domain.
4. Execute one staging browser sign-in smoke test across Intern, Researcher, and Admin portals.
