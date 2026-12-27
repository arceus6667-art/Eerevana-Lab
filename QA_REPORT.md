# Eerevna Labs — Quality Assurance & Independent Audit Report

**Audit Date:** 2026-12-27  
**Auditor Role:** Principal SaaS Quality Engineer, Cybersecurity Auditor, Database Reliability Engineer & Release Lead  
**Target Stack:** React 19 + TypeScript (Vite) · Express (`server.ts`) · Drizzle ORM · Cloud SQL PostgreSQL (`asia-south1`) · Firebase Auth + Dedicated Staff TOTP MFA  
**Overall Release Status:** **CONDITIONAL** (All 24 verified code, authorization, concurrency, and database defects resolved and retested; production deployment remains gated on environment secrets, initial sole-administrator MFA provisioning, and live browser OAuth sign-in verification.)

---

## 1. Feature Inventory & Verification Matrix

| Module / Subsystem | Classification | Verification Evidence |
| --- | --- | --- |
| Public Research Discovery (`/`, `/explore`, `/projects/:slug`, `/publications`, `/discussions`, `/hall-of-excellence`, `/researchers`, `/knowledge-graph`, `/verify`) | **Fully functional and tested** | Live HTTP 200 on all public APIs (`/api/projects`, `/api/cohorts`, `/api/publications`, `/api/researchers`, `/api/interns/featured`, `/api/discussions`, `/api/knowledge-graph`, `/sitemap.xml`, `/robots.txt`), `404` on invalid `/api/verify/INVALID-CODE`, zero leaked private credentials/userIds. |
| Internship Enrollment & Application Workflow (`/apply`, `/api/applications`, `/api/intern/applications`, `/api/mentor/applications/:id`, `/api/admin/applications/:id`, `/api/admin/enrollment-requests/:appId`) | **Fully functional and tested** | Enforced strict application state machine, role-lock eligibility checks, duplicate active application prevention, atomic PostgreSQL conditional seat reservation (`WHERE filled_seats < capacity`), and atomic seat release on withdrawal. Verified under 4-way parallel concurrency test against Cloud SQL. |
| Permanent Role Immutability (`intern` vs `researcher` vs sole `admin`) | **Fully functional and tested** | Enforced in `canConfirmInitialRole`, `POST /api/researcher/register`, `PATCH /api/admin/users/:id`, `PATCH /api/admin/researcher-verifications/:userId`, and PostgreSQL partial unique index `users_single_admin_idx`. |
| Single-Administrator Staff MFA & Recovery (`/staff/login`, `/api/staff-auth/*`, `requireRoles`) | **Fully functional and tested (Provisioning Pending)** | Cryptographic scrypt password hashing, AES-256-GCM TOTP seed encryption, RFC 6238 replay protection, 5-attempt lockout on `/recover`, constant-time `ADMIN_SETUP_TOKEN` check, and automatic MFA enforcement on shared multi-role routes (`['researcher', 'admin']`). Initial admin account has not yet been provisioned (`provisioned: false`). |
| Multi-Tenant Authorization & Data Isolation (Projects, Tasks, Resources, Credits, Integrity Records, Credentials, Mentor Directory) | **Fully functional and tested** | All 8 cross-tenant authorization gaps (`DEF-001` to `DEF-008`) remediated via `getResearcherScope`, strict ownership checks, and `credentials.userId`-only lookup; unauthenticated requests to all protected endpoints verified returning `HTTP 401`. |
| IST Live Sessions, Calendar & Eligibility Engine (`Friday & Sunday`, `7:00 PM – 9:00 PM Asia/Kolkata`) | **Fully functional and tested** | Verified 13-week (26-session) & 6-month/26-week (52-session) generation, month-end, year-end (`2026-12-25` → `2027-01-03`), leap-year (`2028-02-25` → `2028-03-03`), rollover rejection (`2027-02-29`), cancelled session exclusion from attendance %, and RFC 5545 `.ics` export (`TZID:Asia/Kolkata`, `UTC+05:30`). |
| Database Schema, Constraints & Indexing (Cloud SQL PostgreSQL) | **Fully functional and tested** | 17 new production indexes and unique constraints applied non-destructively (`session_attendance_sess_user_uq`, `project_collaborators_proj_email_uq`, composite lookup indexes); all 24 indexes verified in `pg_indexes`; existing live data preserved (`users: 1`, `projects: 7`, `apps: 1`, `cohorts: 2`, `publications: 3`, `discussions: 2`, `notifications: 1`). |
| Untrusted Document Sanitization & Research Intelligence Guardrails | **Fully functional and tested (AI Key Config-Blocked)** | Prompt-injection detection (instruction override, role spoofing, credential exfiltration, external action hijack, delimiter escape) verified via unit tests. Live Gemini responses require `GEMINI_API_KEY`. |
| Billing & Payment Webhook Receiver (`/api/billing/webhook`) | **Configuration blocked** | Raw-body HMAC-SHA256 verification and idempotency guard implemented and fail-closed (`HTTP 503 PAYMENT_WEBHOOK_NOT_CONFIGURED` when `PAYMENT_WEBHOOK_SECRET` is unset). Live payment processing intentionally locked until pricing approval and provider key configuration. |
| Transactional Email & External Notifications (`SMTP_*`) | **Configuration blocked** | Delivery logging and safe degradation implemented; live outbound SMTP delivery requires host environment credentials (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`). |
| Authenticated Browser E2E Flows (Firebase Popup OAuth + Interactive Portal Clicking) | **Implemented but unverified in headless browser** | Server middleware, APIs, TypeScript types, and React components verified; full interactive headless Playwright browser runs against live Firebase Google sign-in were not executed in this container due to interactive OAuth credentials. |

---

## 2. Live Execution Verification Evidence

### Automated Test Suite (`npm test` — Vitest v5.1.2)
- **Result:** **26 / 26 tests passed** across 2 test suites (`tests/eerevna.domain.test.ts`: 11 passed; `tests/eerevna.security-and-integration.test.ts`: 15 passed, including 4 live PostgreSQL Cloud SQL integration & concurrency tests).
- **Duration:** `4.34s`
- **Database Teardown Hygiene:** Confirmed `0` leftover QA test records (`leftover_qa_projects: 0`), with all original rows intact.

### Build & TypeScript Verification
- `compile_applet` (`vite build`): **Succeeded** (`dist/assets/index-1JkrKGsB.css` 52 KB, `dist/assets/index-CmcapatJ.js` 4.5 MB — see `KNOWN_LIMITATIONS.md` regarding route-level code splitting).
- `lint_applet` (`tsc --noEmit`): **Succeeded with 0 errors**.

### Live HTTP Endpoint & Latency Sampling (`http://127.0.0.1:3000`)
| Endpoint | Method | HTTP Status | Measured Latency | Verification Notes |
| --- | --- | --- | --- | --- |
| `/` | GET | `200` | `58.2 ms` | SPA entry served cleanly |
| `/api/projects` | GET | `200` | `856.1 ms` (cold) | Returned 7 projects with draft labels preserved |
| `/api/cohorts` | GET | `200` | `66.7 ms` | Active 3M/6M remote IST cohorts |
| `/api/publications` | GET | `200` | `64.1 ms` | Seeded publications & books |
| `/api/researchers` | GET | `200` | `66.6 ms` | Filtered strictly to verified, consented, active researchers |
| `/api/interns/featured` | GET | `200` | `65.3 ms` | Hall of Excellence consented records |
| `/api/discussions` | GET | `200` | `63.9 ms` | Public seminar listings |
| `/api/knowledge-graph` | GET | `200` | `136.3 ms` | Graph nodes/edges from authorized records |
| `/api/calendar/export.ics` | GET | `200` | `73.6 ms` | Valid RFC 5545 `VCALENDAR` (`TZID:Asia/Kolkata`) |
| `/api/staff-auth/status` | GET | `200` | `75.8 ms` | `singleAdminEnforced: true`, `provisioned: false` |
| `/sitemap.xml` / `/robots.txt` | GET | `200` | `2.6 ms` / `2.0 ms` | SEO discovery assets served |
| `/api/verify/INVALID-CODE` | GET | `404` | `68.1 ms` | Properly rejects unknown verification codes |
| `/api/auth/me` | GET | `401` | `1.8 ms` | Auth gate enforced |
| `/api/credentials/mine` | GET | `401` | `2.1 ms` | Auth gate enforced |
| `/api/applications` | GET | `401` | `1.6 ms` | Auth gate enforced |
| `/api/mentor/tasks` | GET | `401` | `1.8 ms` | Auth gate enforced |
| `/api/mentor/users-directory` | GET | `401` | `1.9 ms` | Auth gate enforced |
| `/api/admin/command-centre` | GET | `401` | `1.8 ms` | Staff MFA gate enforced |
| `/api/admin/users` | GET | `401` | `1.5 ms` | Staff MFA gate enforced |
| `/api/integrations/status` | GET | `401` | `1.6 ms` | Staff MFA gate enforced |
| `/api/billing/webhook` | POST | `503` | `< 20 ms` | Fail-closed when `PAYMENT_WEBHOOK_SECRET` unset |

---

## 3. UI/UX, Accessibility & Code Hygiene Verification
- Verified zero dead click handlers (`onClick={() => {}}`), zero placeholder links (`href="#"`), zero browser `alert()`/`window.open()` dialogs, and zero leftover `TODO`/`FIXME` or debug `console.log` statements in `src/`.
- Verified all 6 portal data tables wrap in `overflow-x-auto` to prevent mobile horizontal overflow.
- Verified ARIA labels and modal semantics (`aria-labelledby`, close button `aria-label`, filter/nav `aria-label`) across public pages and portals.
- Normalized legacy `/staff-login` UI references to canonical `/staff/login` (`DEF-022`), retaining route aliasing for backward compatibility.
