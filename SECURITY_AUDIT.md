# Eerevna Labs — Security Audit Report

**Audit Date:** 2026-12-27  
**Scope:** Express backend (`server.ts`, `src/server/*`), authentication & MFA middleware (`src/middleware/auth.ts`, `src/lib/staffCrypto.ts`), domain validation (`src/lib/researchDomainLogic.ts`), PostgreSQL schema (`src/db/schema.ts`), and dependency supply chain (`bun audit`).

---

## 1. Executive Security Summary

An adversarial code and architecture review identified **18 security-relevant findings** across authorization, multi-tenant isolation, privilege boundaries, authentication lockout, URL injection defense, webhook signature verification, and HTTP response hardening. All 18 findings were remediated in code, verified via automated tests and live HTTP inspection, and logged in `DEFECT_REGISTER.md`.

### Critical & High-Severity Fixes Implemented
1. **Multi-Tenant Project & Application Isolation (`DEF-001`, `DEF-002`):**
   - `PATCH` and `DELETE /api/projects/:id` now verify the caller is the project's `leadResearcherId` or an MFA-verified administrator, and strip privileged fields (`filledSeats`, `isFounderProject`, `isDraft: false`) from non-admin payloads.
   - `GET /api/applications`, `PATCH /api/applications/:id`, and `PATCH /api/mentor/applications/:id` now scope visibility and mutations strictly to the researcher's own projects or assigned mentees, enforce valid application transitions, and reserve direct `Enrolled` promotion exclusively for administrators.
2. **Credential Ownership Isolation (`DEF-003`):**
   - `GET /api/credentials/mine` previously matched on mutable `holderName` in addition to `userId`, risking cross-user credential exposure via name collision. It now queries strictly by `credentials.userId = req.dbUser.id`.
   - `GET /api/verify/:code` no longer returns internal `userId` or private administrative `notes` (`DEF-019`).
3. **Mentor Tasks, Resources, Contributions, Ideas & Integrity Review Scoping (`DEF-004`, `DEF-005`, `DEF-006`, `DEF-007`, `DEF-008`):**
   - Introduced `getResearcherScope(user)` in `src/server/internshipRoutes.ts` to bind every researcher/mentor query and write (tasks, resources, user directory, CRediT contributions, intern ideas, session attendance, and Hall of Excellence recommendations) exclusively to the researcher's led/collaborating projects and mentees.
   - `PATCH /api/integrity/records/:id` now forbids self-review, restricts `Misconduct Report` resolution to administrators, and enforces project-lead ownership.
4. **Administrator MFA Enforcement on Shared Routes (`DEF-009`):**
   - `requireRoles` in `src/middleware/auth.ts` previously bypassed `requireAdminMfa` when a route permitted multiple roles (e.g., `['researcher', 'admin']`). It now unconditionally enforces a valid MFA-verified staff session whenever `req.dbUser.role === 'admin'`.
5. **Permanent Role Immutability & Single-Administrator Policy (`DEF-010`):**
   - Blocked locked accounts from switching between `intern` and `researcher` across `POST /api/researcher/register`, `PATCH /api/admin/users/:id`, and `PATCH /api/admin/researcher-verifications/:userId`.
   - Verified database-enforced singleton administrator constraint (`users_single_admin_idx`) via rolled-back PostgreSQL integration test asserting unique violation `23505` on any second admin insert.
6. **Staff Recovery Brute-Force Lockout & Constant-Time Setup Token Check (`DEF-016`):**
   - `POST /api/staff-auth/recover` now enforces `vault.lockedUntil` (HTTP `423`) and increments `failedAttempts`, locking the vault after 5 failed attempts on either invalid credentials or invalid recovery codes.
   - `ADMIN_SETUP_TOKEN` validation now uses SHA-256 constant-time equality (`isConstantTimeEqual`).
7. **URL Script-Injection Sanitization (`DEF-015`):**
   - Added `isSafeHttpUrl` across profile, application, task submission, resource, session meeting link, and credential/admin endpoints, blocking `javascript:`, `data:`, `vbscript:`, `file:`, and ASCII control-character payloads while permitting valid `http://` and `https://` links.
8. **Payment Webhook Raw-Body HMAC Integrity (`DEF-024`):**
   - Added `verify` hook to `express.json` in `server.ts` to preserve exact wire UTF-8 bytes in `req.rawBody` for timing-safe HMAC-SHA256 verification in `POST /api/billing/webhook`, and confirmed fail-closed HTTP `503` when `PAYMENT_WEBHOOK_SECRET` is unset.
9. **HTTP Security Response Headers (`DEF-023`):**
   - Disabled `X-Powered-By` and added `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`, and `Cross-Origin-Opener-Policy: same-origin-allow-popups` on every response (verified via live `curl -sI`).
10. **Untrusted Research Document Prompt-Injection Defense:**
    - Strengthened `sanitizeUntrustedDocument` to detect qualified credential exfiltration (`database password`, `admin token`) and persona-hijack directives (`act as system administrator`) alongside delimiter breakout escaping.

---

## 2. Dependency Supply-Chain Audit (`bun audit`)
- **Result:** 1 moderate transitive advisory in a development-only CLI package (`drizzle-kit > esbuild@0.18.20`).
- **Production Impact:** None. Runtime builds use Vite's bundled `esbuild@0.28.2` / direct `esbuild@0.25.12`; `drizzle-kit` is not imported or shipped in runtime server or browser bundles.

---

## 3. Remaining Production Security Prerequisites
1. Configure a strong random `ADMIN_SETUP_TOKEN` (32+ bytes) in the production hosting environment **before** provisioning the initial sole administrator at `/staff/login`, then remove or rotate the token after provisioning completes.
2. Configure `STAFF_AUTH_SECRET` (dedicated 32+ byte secret for AES-256-GCM vault encryption and signed download URLs) rather than relying on fallback derivation.
3. Enforce HTTPS/TLS termination and HSTS (`Strict-Transport-Security`) at the production reverse proxy / load balancer.
4. Set `PAYMENT_WEBHOOK_SECRET` only when a verified payment provider is ready and pricing has been formally approved.
