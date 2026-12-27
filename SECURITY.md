# Eerevna Labs — Security & Owner Recovery Architecture

## 1. Core Security Guarantees

- **Single-Administrator Invariant**: Enforced at both PostgreSQL (`users_single_admin_idx` partial unique index `WHERE role = 'admin'` + `_internal_staff_auth_vault.singleton_key`) and Express middleware layers. Zero public admin registration or automatic role promotion.
- **Dedicated Staff MFA Vault (`/staff/login`)**:
  - Passwords hashed with Node `crypto.scryptSync` + per-record random salts (`timingSafeEqual` verification).
  - Mandatory RFC 6238 6-digit TOTP with AES-256-GCM encrypted seed and replay protection (`lastTotpStep`).
  - 10 single-use `scrypt`-hashed recovery codes shown exactly once upon enrollment.
  - IP + DB rate limiting & temporary account lockout after 5 consecutive failures.
  - Staff bearer tokens (`Bearer staff.<token>`) are stored strictly in React memory (never `localStorage`/`sessionStorage`) and require `X-Requested-With` + same-host `Origin` CSRF validation on mutations.
  - Sensitive mutations enforce fresh MFA re-authentication (`428 FRESH_REAUTH_REQUIRED`).
- **Permanent Role Immutability**: Once confirmed via `POST /api/auth/confirm-role`, `role_locked_at` locks the account role (`intern` or `researcher`) permanently at the application and database trigger layers.
- **Untrusted Research Document & AI Controls**:
  - Eerevna Research Intelligence runs exclusively server-side (`store: false`, `gemini-helium`), never exposes `GEMINI_API_KEY` to browsers, blocks `Confidential / Restricted` and `Embargoed Pre-Publication` projects, logs explicit user consent, and isolates untrusted document excerpts inside `<UNTRUSTED_RESEARCH_DOCUMENT>` fences with prompt-injection pattern detection and delimiter escaping.
- **Append-Only Tamper-Evident Audit Chain**: Every auth event, role lock, ethics review, credential issuance/revocation, and policy update appends a SHA-256 hash-chained row to `audit_logs`.
- **Payment & Webhook Safety**: Live payment collection is locked off (`livePaymentsEnabled = false`) until both admin pricing approval and provider configuration are recorded with fresh MFA re-auth. Webhooks verify timing-safe HMAC-SHA256 signatures and deduplicate via `billing_webhook_events.external_event_id`.

## 2. Documented Owner Recovery Procedure (No Auth Bypass, No Second Admin)

1. **Lost Authenticator Device (Have Recovery Code)**: Use `/staff/login` → **Owner Recovery**, provide the authorized administrator email, master password, and one unused recovery code (`XXXX-XXXX`). The server consumes the recovery code, rotates the encrypted TOTP seed, revokes all prior staff sessions, and requires immediate re-enrollment of a new TOTP authenticator app.
2. **Lost Both Authenticator & All Recovery Codes**: No web bypass exists. The infrastructure owner with direct PostgreSQL console access executes a documented maintenance transaction revoking `_internal_staff_sessions`, clearing `_internal_staff_auth_vault`, setting `ADMIN_SETUP_TOKEN` in server secrets, restarting the service, and immediately re-provisioning the sole administrator account at `/staff/login` with fresh MFA enrollment.
3. **Account Deletion & Re-Registration Policy**: Users submit deletion requests inside their portal Privacy Controls; public Hall of Excellence consent is revoked immediately, while audit-critical academic credentials remain retained under the configured `dataRetentionDays` policy. Identity uniqueness is enforced per authenticated provider UID/email (the platform does not claim biometric or government-ID person-level duplicate prevention).
