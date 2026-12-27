# Eerevna Labs — Known Limitations & Configuration Boundaries

This document transparently lists every remaining limitation, unverified runtime surface, and external configuration dependency observed during the 2026-12-27 audit.

---

## 1. Environment-Blocked Integrations (Intentional Fail-Closed Behavior)
- **Initial Sole Administrator Not Yet Provisioned:** Live status endpoint `/api/staff-auth/status` reports `provisioned: false` and `setupTokenRequired: false` in the sandbox environment. Production requires setting `ADMIN_SETUP_TOKEN` and `STAFF_AUTH_SECRET` before first setup.
- **Eerevna Research Intelligence (AI Workspace):** Prompt-injection defense and policy guardrails are active and tested, but live Gemini API calls require setting `GEMINI_API_KEY` on the server.
- **Outbound Email Notifications:** Notification records persist in PostgreSQL and display in-portal, while external SMTP email delivery requires `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS`.
- **Payment Processing & Webhooks:** Live payment collection is locked off by default (`HTTP 503 PAYMENT_WEBHOOK_NOT_CONFIGURED` on `POST /api/billing/webhook`) until pricing is approved and `PAYMENT_WEBHOOK_SECRET` is configured.

---

## 2. Verification Boundaries
- **Interactive Browser E2E (Playwright) & Lighthouse:** Automated headless browser E2E flows requiring interactive Firebase Google OAuth popup login and automated Lighthouse audits were **not executed** inside this container. Backend APIs, HTTP headers, auth gates, TypeScript compilation, Vite production builds, and 26 automated unit + live Cloud SQL integration tests were executed and verified directly.
- **Manual Staging Smoke Test Recommended:** Before full public marketing launch, perform one interactive sign-in pass with real browser accounts for Intern, Researcher, and MFA Admin roles across desktop and mobile screen widths.

---

## 3. Technical & Performance Advisories (Non-Blocking)
- **Frontend Single-Chunk Bundle Size:** `vite build` currently emits a single JavaScript bundle (`dist/assets/index-CmcapatJ.js`, `4.5 MB` uncompressed; CSS `52 KB`). Implementing `React.lazy()` route splitting for `AdminPortalPage`, `ResearcherPortalPage`, `InternPortalPage`, and Recharts views is recommended as a follow-up optimization to improve first-load mobile bandwidth.
- **Vite 8 Config Loader Warning in Vitest:** Running `npm test` prints a non-fatal deprecation warning from Vitest/Vite about `__dirname` in `vite.config.ts:22` (recommend migrating to `import.meta.dirname` in a future maintenance cycle).
- **Dev-Only Transitive Audit Notice:** `bun audit` flags 1 moderate advisory in `drizzle-kit > esbuild@0.18.20` (development CLI dependency only; not imported or shipped in runtime builds).
- **Reverse-Proxy TLS / HSTS:** Express sets `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy`, but `Strict-Transport-Security` (HSTS) and `Content-Security-Policy` tailored to your final production domain/CDN must be enforced at the edge reverse proxy.
