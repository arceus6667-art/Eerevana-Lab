# Eerevna Labs — Production Deployment Guide

## 1. Architecture Overview
- **Frontend:** React 19 + TypeScript + Tailwind CSS (built to `dist/` via Vite)
- **Backend Server:** Node.js + Express (`server.ts`, started via `npm start` / `tsx server.ts` on port `3000`)
- **Database:** Cloud SQL PostgreSQL (`asia-south1`, managed via Drizzle ORM schema `src/db/schema.ts`)
- **Authentication:** Firebase Authentication (Intern & Researcher accounts) + Dedicated TOTP MFA Staff Vault (Sole Administrator at `/staff/login`)

---

## 2. Required Environment Variables

Configure these in your hosting platform secret manager (never commit `.env` secrets to Git):

### Mandatory Core Variables
| Variable | Purpose |
| --- | --- |
| `SQL_HOST` | Cloud SQL PostgreSQL host / Unix socket path |
| `SQL_USER` | PostgreSQL application user |
| `SQL_PASSWORD` | PostgreSQL application password |
| `SQL_DB_NAME` | Target PostgreSQL database name |
| `STAFF_AUTH_SECRET` | 32+ byte random secret for AES-256-GCM TOTP vault encryption & HMAC signed file download URLs |
| `ADMIN_SETUP_TOKEN` | One-time 32+ byte provisioning token required during initial `/staff/login` sole-admin setup (unset after provisioning) |
| `APP_URL` | Canonical production base URL (e.g., `https://eerevnalabs.org`) used for sitemaps and verification links |

### Optional Feature Variables (Fail-Closed When Unset)
| Variable | Feature Unlocked |
| --- | --- |
| `GEMINI_API_KEY` | Eerevna Research Intelligence (AI workspace) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Outbound transactional email notifications |
| `PAYMENT_WEBHOOK_SECRET` | Signed raw-body HMAC-SHA256 verification on `POST /api/billing/webhook` |

---

## 3. Build, Migration & Startup Steps

1. **Install dependencies:**
   ```bash
   npm ci
   ```
2. **Apply non-destructive database schema & indexes:**
   - Ensure `migrations/0004_qa_audit_indexes_and_constraints.sql` (or Drizzle push) is applied to PostgreSQL.
   - Verify indexes exist (`users_single_admin_idx`, `session_attendance_sess_user_uq`, `project_collaborators_proj_email_uq`, etc.).
3. **Run automated test suite & typecheck:**
   ```bash
   npm run lint
   npm test
   ```
4. **Build production bundle:**
   ```bash
   npm run build
   ```
5. **Start production server on port 3000:**
   ```bash
   NODE_ENV=production npm start
   ```

---

## 4. Post-Deployment Verification Checklist
1. Verify `GET /api/projects`, `GET /api/cohorts`, `GET /api/calendar/export.ics`, `/sitemap.xml`, and `/robots.txt` return `200 OK`.
2. Verify unauthenticated `GET /api/auth/me`, `GET /api/admin/command-centre`, and `GET /api/credentials/mine` return `401 Unauthorized`.
3. Confirm `X-Powered-By` is absent and `X-Content-Type-Options: nosniff` + `Referrer-Policy` headers are present.
4. Visit `/staff/login` with your `ADMIN_SETUP_TOKEN`, enroll your TOTP authenticator app, download/store the 10 single-use recovery codes offline, then remove `ADMIN_SETUP_TOKEN` from the runtime environment and restart.
5. Verify your production domain is added to **Firebase Console → Authentication → Settings → Authorized domains**.
6. Configure edge TLS/HTTPS with `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
