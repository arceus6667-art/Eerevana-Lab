# Eerevna Labs — Sole Administrator Recovery Guide

Eerevna Labs enforces a **Zero-Bypass, Single-Administrator Policy** at both the application layer and PostgreSQL database layer (`users_single_admin_idx`). There is no public admin sign-up, no self-service password reset email for staff, and no second active administrator account.

---

## Scenario 1: Lost Authenticator Device (Master Password + Unused Recovery Code Available)

1. Navigate to **`/staff/login`** and select **Account Recovery (One-Time Code)**.
2. Enter:
   - Your authorized administrator email
   - Your staff master password
   - One unused recovery code (`XXXX-XXXX-XXXX`)
3. **Security Controls Enforced by Server (`POST /api/staff-auth/recover`):**
   - Brute-force lockout triggers HTTP `423 Locked` after 5 failed attempts on either password or recovery code.
   - Upon valid verification, the recovery code is atomically marked consumed (cannot be reused), **all active staff sessions are immediately revoked**, a Critical audit log entry is appended to the hash chain, and fresh TOTP enrollment is initiated.
4. Scan the newly issued QR code / TOTP secret in your replacement authenticator app and confirm the 6-digit code to activate the new session.
5. Inside the Administrator Portal → **Security & Audit**, rotate your recovery codes if fewer than 3 remain.

---

## Scenario 2: Exhausted Recovery Codes OR Forgotten Master Password (Infrastructure-Level Recovery)

Because no web backdoor or secondary administrator exists, full recovery requires **direct infrastructure access** to both the Cloud SQL PostgreSQL instance and the production server environment variables.

### Step-by-Step Procedure
1. **Verify Ownership & Maintenance Window:** Confirm the request with the platform owner and record the incident timestamp for your governance audit trail.
2. **Revoke Active Sessions & Clear Staff Vault Singleton in Cloud SQL:**
   Connect directly to the Cloud SQL PostgreSQL instance with DBA privileges and execute inside a transaction:
   ```sql
   BEGIN;
   UPDATE staff_sessions
     SET revoked_at = NOW(), revoke_reason = 'Infrastructure owner recovery'
     WHERE revoked_at IS NULL;
   DELETE FROM _internal_staff_auth_vault;
   COMMIT;
   ```
   *(Do **not** delete the `users` row or audit logs; the hash-chained `security_audit_logs` table remains intact for compliance.)*
3. **Set a Fresh One-Time Provisioning Token:**
   Generate a 32-byte random hex token and set it as `ADMIN_SETUP_TOKEN` in the production hosting environment, then restart the server:
   ```bash
   openssl rand -hex 32
   ```
4. **Re-Provision Sole Administrator MFA:**
   - Open **`/staff/login`** (the server will detect the cleared vault and display initial provisioning requiring `ADMIN_SETUP_TOKEN`).
   - Enter the exact authorized administrator email, the new `ADMIN_SETUP_TOKEN`, and a new strong master password.
   - Enroll a fresh TOTP authenticator device and store the newly generated 10 single-use recovery codes offline.
5. **Remove the Setup Token:**
   Immediately unset `ADMIN_SETUP_TOKEN` from the production environment and restart the server so provisioning cannot be re-invoked.
6. **Verify Integrity:**
   Sign in at `/staff/login`, open **Security & Audit**, verify the hash chain reports intact, and confirm `SELECT count(*) FROM users WHERE role = 'admin';` equals `1`.
