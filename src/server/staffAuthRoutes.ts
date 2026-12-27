import type { Express, Request, Response } from 'express';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  platformPolicies,
  staffAuthVault,
  staffRecoveryCodes,
  staffSessions,
  users,
} from '../db/schema.ts';
import {
  appendAuditLog,
  buildOtpAuthUri,
  decryptVaultValue,
  encryptVaultValue,
  extractClientIp,
  generateBase32Secret,
  generateRandomToken,
  generateRecoveryCodes,
  hashSecret,
  normalizeRecoveryCode,
  sha256Hex,
  validateStrongPassword,
  verifySecret,
  verifyTotpCode,
} from '../lib/staffCrypto.ts';
import {
  requireAdminMfa,
  requireAuth,
  requireFreshAdminReauth,
  type AuthRequest,
} from '../middleware/auth.ts';
import { isConstantTimeEqual } from '../lib/researchDomainLogic.ts';

// In-memory sliding-window rate limiter for staff auth endpoints (per IP)
interface RateBucket {
  count: number;
  resetAt: number;
}
const authRateMap = new Map<string, RateBucket>();

function checkStaffRateLimit(
  ip: string,
  bucketKey: string,
  maxAttempts = 12,
  windowMs = 15 * 60 * 1000,
): { allowed: boolean; retryAfterSec: number } {
  const key = `${bucketKey}:${ip}`;
  const now = Date.now();
  const existing = authRateMap.get(key);
  if (!existing || existing.resetAt <= now) {
    authRateMap.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxAttempts) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

// Short-lived in-memory challenge tokens for initial MFA enrollment / recovery re-enrollment
interface EnrollmentChallenge {
  vaultId: number;
  adminUserId: number;
  email: string;
  expiresAt: number;
  mode: 'initial_setup' | 'recovery_reenroll';
}
const enrollmentChallenges = new Map<string, EnrollmentChallenge>();

function createEnrollmentChallenge(data: Omit<EnrollmentChallenge, 'expiresAt'>): string {
  // Clean expired challenges
  const now = Date.now();
  for (const [k, v] of enrollmentChallenges.entries()) {
    if (v.expiresAt <= now) enrollmentChallenges.delete(k);
  }
  const token = generateRandomToken(24);
  enrollmentChallenges.set(token, {
    ...data,
    expiresAt: now + 15 * 60 * 1000,
  });
  return token;
}

async function getSessionHours(): Promise<number> {
  try {
    const [p] = await db
      .select({ sessionMaxHours: platformPolicies.sessionMaxHours })
      .from(platformPolicies)
      .limit(1);
    return p?.sessionMaxHours && p.sessionMaxHours >= 1 ? p.sessionMaxHours : 8;
  } catch {
    return 8;
  }
}

async function getReauthWindowMinutes(): Promise<number> {
  try {
    const [p] = await db
      .select({ reauthWindowMinutes: platformPolicies.reauthWindowMinutes })
      .from(platformPolicies)
      .limit(1);
    return p?.reauthWindowMinutes && p.reauthWindowMinutes >= 2
      ? p.reauthWindowMinutes
      : 10;
  } catch {
    return 10;
  }
}

function formatSessionRow(
  row: typeof staffSessions.$inferSelect,
  currentSessionId?: number,
) {
  return {
    id: row.id,
    mfaVerified: row.mfaVerified,
    lastReauthAt: row.lastReauthAt?.toISOString() ?? null,
    ipAddress: row.ipAddress,
    userAgent: row.userAgent,
    expiresAt: row.expiresAt.toISOString(),
    revokedAt: row.revokedAt?.toISOString() ?? null,
    lastActiveAt: row.lastActiveAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    isCurrent: currentSessionId === row.id,
  };
}

export function registerStaffAuthRoutes(app: Express): void {
  /**
   * Public status endpoint: reveals ONLY whether the sole administrator is provisioned
   * and whether an ADMIN_SETUP_TOKEN environment secret is required. Never exposes emails or secrets.
   */
  app.get('/api/staff-auth/status', async (_req: Request, res: Response) => {
    try {
      const [vault] = await db
        .select({
          id: staffAuthVault.id,
          mfaEnrolled: staffAuthVault.mfaEnrolled,
        })
        .from(staffAuthVault)
        .where(eq(staffAuthVault.singletonKey, 'PRIMARY_ADMIN'))
        .limit(1);

      const setupTokenConfigured = Boolean(
        process.env.ADMIN_SETUP_TOKEN &&
          process.env.ADMIN_SETUP_TOKEN.trim().length > 0,
      );

      res.json({
        provisioned: Boolean(vault && vault.mfaEnrolled),
        enrollmentPending: Boolean(vault && !vault.mfaEnrolled),
        setupTokenRequired: setupTokenConfigured,
        singleAdminEnforced: true,
      });
    } catch (error) {
      console.error('Failed to check staff auth status:', error);
      res.status(500).json({ error: 'Unable to check staff authentication status.' });
    }
  });

  const setupSchema = z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(180),
    password: z.string().min(12).max(128),
    setupToken: z.string().trim().max(256).optional(),
  });

  /**
   * Secure Server-Side Initial Provisioning for the Single Platform Administrator.
   * Permanently locked once MFA enrollment is completed; enforces single-admin invariant
   * at both database (partial unique index + singleton vault) and service layers.
   */
  app.post('/api/staff-auth/setup', async (req: Request, res: Response) => {
    const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
    const rl = checkStaffRateLimit(ip, 'setup', 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({
        error: `Too many setup attempts. Try again in ${rl.retryAfterSec} seconds.`,
      });
      return;
    }

    try {
      const parsed = setupSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error:
            'Provide full name, valid authorized administrator email, and a strong password (12+ chars).',
        });
        return;
      }

      const pwErr = validateStrongPassword(parsed.data.password);
      if (pwErr) {
        res.status(400).json({ error: pwErr });
        return;
      }

      const requiredSetupToken = process.env.ADMIN_SETUP_TOKEN?.trim();
      if (requiredSetupToken) {
        const provided = parsed.data.setupToken?.trim() ?? '';
        if (!provided || !isConstantTimeEqual(provided, requiredSetupToken)) {
          await appendAuditLog({
            actorEmail: parsed.data.email.toLowerCase(),
            actorRole: 'anonymous',
            action: 'ADMIN_SETUP_INVALID_TOKEN',
            severity: 'critical',
            ipAddress: ip,
          });
          res.status(403).json({
            error: 'Invalid server setup token. Administrator provisioning denied.',
          });
          return;
        }
      }

      const normalizedEmail = parsed.data.email.toLowerCase();

      // Check existing vault or existing admin user
      const existingVault = await db
        .select()
        .from(staffAuthVault)
        .where(eq(staffAuthVault.singletonKey, 'PRIMARY_ADMIN'))
        .limit(1);

      if (existingVault.length > 0 && existingVault[0].mfaEnrolled) {
        res.status(403).json({
          error:
            'Single-administrator policy active: an authorized administrator is already provisioned and enrolled.',
        });
        return;
      }

      const totpSecret = generateBase32Secret(20);
      const totpSecretEnc = encryptVaultValue(totpSecret);
      const passwordHash = hashSecret(parsed.data.password);

      const provisioned = await db.transaction(async (tx) => {
        if (existingVault.length > 0 && !existingVault[0].mfaEnrolled) {
          // Allow completing unfinished initial setup safely without creating a 2nd admin
          const [updatedUser] = await tx
            .update(users)
            .set({
              fullName: parsed.data.fullName,
              email: normalizedEmail,
              role: 'admin',
              accountStatus: 'Active',
            })
            .where(eq(users.id, existingVault[0].adminUserId))
            .returning();

          const [updatedVault] = await tx
            .update(staffAuthVault)
            .set({
              authorizedEmail: normalizedEmail,
              passwordHash,
              totpSecretEnc,
              mfaEnrolled: false,
              failedAttempts: 0,
              lockedUntil: null,
              updatedAt: new Date(),
            })
            .where(eq(staffAuthVault.id, existingVault[0].id))
            .returning();

          return { adminUser: updatedUser, vault: updatedVault };
        }

        // Verify no admin row exists anywhere in users table
        const existingAdmins = await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.role, 'admin'))
          .limit(1);

        if (existingAdmins.length > 0) {
          throw new Error('SINGLE_ADMIN_VIOLATION');
        }

        // Reuse existing non-admin user record if email matches, otherwise create dedicated staff admin user
        const matchingUsers = await tx
          .select()
          .from(users)
          .where(eq(users.email, normalizedEmail))
          .limit(1);

        let adminUser: typeof users.$inferSelect;
        if (matchingUsers.length > 0) {
          const [promoted] = await tx
            .update(users)
            .set({
              fullName: parsed.data.fullName,
              role: 'admin',
              isVerifiedResearcher: true,
              accountStatus: 'Active',
            })
            .where(eq(users.id, matchingUsers[0].id))
            .returning();
          adminUser = promoted;
        } else {
          const [created] = await tx
            .insert(users)
            .values({
              uid: `staff-admin-${generateRandomToken(12)}`,
              email: normalizedEmail,
              fullName: parsed.data.fullName,
              role: 'admin',
              isVerifiedResearcher: true,
              accountStatus: 'Active',
            })
            .returning();
          adminUser = created;
        }

        const [createdVault] = await tx
          .insert(staffAuthVault)
          .values({
            singletonKey: 'PRIMARY_ADMIN',
            adminUserId: adminUser.id,
            authorizedEmail: normalizedEmail,
            passwordHash,
            totpSecretEnc,
            mfaEnrolled: false,
          })
          .returning();

        return { adminUser, vault: createdVault };
      });

      const challengeToken = createEnrollmentChallenge({
        vaultId: provisioned.vault.id,
        adminUserId: provisioned.adminUser.id,
        email: normalizedEmail,
        mode: 'initial_setup',
      });

      await appendAuditLog({
        actorUserId: provisioned.adminUser.id,
        actorEmail: normalizedEmail,
        actorRole: 'admin',
        action: 'ADMIN_SETUP_INITIATED',
        targetType: 'staff_vault',
        targetId: String(provisioned.vault.id),
        severity: 'warning',
        ipAddress: ip,
      });

      res.status(201).json({
        challengeToken,
        email: normalizedEmail,
        manualKey: totpSecret,
        otpauthUri: buildOtpAuthUri(normalizedEmail, totpSecret),
        message:
          'Scan the QR code in Google Authenticator, Authy, or 1Password and enter the 6-digit code to finalize enrollment.',
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'SINGLE_ADMIN_VIOLATION') {
        res.status(409).json({
          error: 'Single-administrator constraint violated: an administrator already exists.',
        });
        return;
      }
      console.error('Staff setup error:', error);
      res.status(500).json({ error: 'Unable to initialize administrator provisioning.' });
    }
  });

  const confirmMfaSchema = z.object({
    challengeToken: z.string().trim().min(16).max(200),
    totpCode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit authenticator code.'),
  });

  /**
   * Confirms live 6-digit TOTP enrollment, locks setup permanently,
   * generates 10 single-use recovery codes (shown ONCE), and opens an MFA-verified session.
   */
  app.post('/api/staff-auth/confirm-mfa', async (req: Request, res: Response) => {
    const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
    const rl = checkStaffRateLimit(ip, 'confirm_mfa', 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({
        error: `Too many MFA confirmation attempts. Try again in ${rl.retryAfterSec}s.`,
      });
      return;
    }

    try {
      const parsed = confirmMfaSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Provide a valid 6-digit authenticator code.' });
        return;
      }

      const challenge = enrollmentChallenges.get(parsed.data.challengeToken);
      if (!challenge || challenge.expiresAt <= Date.now()) {
        res.status(400).json({
          error: 'MFA enrollment session expired. Please restart setup or recovery.',
        });
        return;
      }

      const [vault] = await db
        .select()
        .from(staffAuthVault)
        .where(eq(staffAuthVault.id, challenge.vaultId))
        .limit(1);

      if (!vault) {
        res.status(404).json({ error: 'Administrator vault record not found.' });
        return;
      }

      const secretBase32 = decryptVaultValue(vault.totpSecretEnc);
      const check = verifyTotpCode(secretBase32, parsed.data.totpCode, vault.lastTotpStep);
      if (!check.valid) {
        res.status(401).json({
          error: 'Invalid 6-digit authenticator code. Verify your device clock and try again.',
        });
        return;
      }

      const recoveryCodes = generateRecoveryCodes(10);
      const rawSessionToken = generateRandomToken(32);
      const tokenHash = sha256Hex(rawSessionToken);
      const sessionHours = await getSessionHours();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + sessionHours * 60 * 60 * 1000);
      const userAgent =
        typeof req.headers['user-agent'] === 'string'
          ? req.headers['user-agent'].slice(0, 240)
          : 'Unknown';

      const result = await db.transaction(async (tx) => {
        await tx
          .update(staffAuthVault)
          .set({
            mfaEnrolled: true,
            lastTotpStep: check.step,
            failedAttempts: 0,
            lockedUntil: null,
            lastLoginAt: now,
            updatedAt: now,
          })
          .where(eq(staffAuthVault.id, vault.id));

        // Replace recovery codes with fresh scrypt-hashed set
        await tx
          .delete(staffRecoveryCodes)
          .where(eq(staffRecoveryCodes.vaultId, vault.id));

        await tx.insert(staffRecoveryCodes).values(
          recoveryCodes.map((code) => ({
            vaultId: vault.id,
            codeHash: hashSecret(normalizeRecoveryCode(code)),
          })),
        );

        const [session] = await tx
          .insert(staffSessions)
          .values({
            vaultId: vault.id,
            adminUserId: vault.adminUserId,
            tokenHash,
            mfaVerified: true,
            lastReauthAt: now,
            ipAddress: ip,
            userAgent,
            expiresAt,
            lastActiveAt: now,
          })
          .returning();

        const [adminUser] = await tx
          .select()
          .from(users)
          .where(eq(users.id, vault.adminUserId))
          .limit(1);

        return { session, adminUser };
      });

      enrollmentChallenges.delete(parsed.data.challengeToken);

      await appendAuditLog({
        actorUserId: result.adminUser.id,
        actorEmail: result.adminUser.email,
        actorRole: 'admin',
        action:
          challenge.mode === 'recovery_reenroll'
            ? 'ADMIN_MFA_REENROLLED_AFTER_RECOVERY'
            : 'ADMIN_PROVISIONED_AND_MFA_ENROLLED',
        targetType: 'staff_vault',
        targetId: String(vault.id),
        severity: 'critical',
        ipAddress: ip,
      });

      res.json({
        token: `staff.${rawSessionToken}`,
        session: formatSessionRow(result.session, result.session.id),
        admin: {
          id: result.adminUser.id,
          email: result.adminUser.email,
          fullName: result.adminUser.fullName,
          role: result.adminUser.role,
        },
        recoveryCodes,
      });
    } catch (error) {
      console.error('MFA confirmation failed:', error);
      res.status(500).json({ error: 'Unable to complete MFA enrollment.' });
    }
  });

  const loginSchema = z.object({
    email: z.string().trim().email().max(180),
    password: z.string().min(1).max(128),
    totpCode: z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit authenticator code.'),
  });

  /**
   * Dedicated Staff Sign-In: requires Authorized Administrator Email + Password + Mandatory 6-digit TOTP.
   * Enforces rate limiting, DB lockout on consecutive failures, and TOTP replay protection.
   */
  app.post('/api/staff-auth/login', async (req: Request, res: Response) => {
    const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
    const rl = checkStaffRateLimit(ip, 'login', 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({
        error: `Rate limit exceeded. Wait ${rl.retryAfterSec} seconds before retrying.`,
      });
      return;
    }

    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error:
            'Authorized administrator email, password, and 6-digit TOTP authenticator code are required.',
        });
        return;
      }

      const [vault] = await db
        .select()
        .from(staffAuthVault)
        .where(eq(staffAuthVault.singletonKey, 'PRIMARY_ADMIN'))
        .limit(1);

      if (!vault || !vault.mfaEnrolled) {
        res.status(403).json({
          error:
            'Administrator account has not completed initial provisioning and MFA enrollment.',
        });
        return;
      }

      const now = new Date();
      if (vault.lockedUntil && vault.lockedUntil > now) {
        const remainingSec = Math.ceil(
          (vault.lockedUntil.getTime() - now.getTime()) / 1000,
        );
        res.status(423).json({
          error: `Staff sign-in temporarily locked after repeated failures. Retry in ${remainingSec} seconds.`,
        });
        return;
      }

      const emailMatch =
        parsed.data.email.toLowerCase() === vault.authorizedEmail.toLowerCase();
      const passwordMatch = verifySecret(parsed.data.password, vault.passwordHash);
      const totpSecret = decryptVaultValue(vault.totpSecretEnc);
      const totpCheck = verifyTotpCode(
        totpSecret,
        parsed.data.totpCode,
        vault.lastTotpStep,
      );

      if (!emailMatch || !passwordMatch || !totpCheck.valid) {
        const nextAttempts = vault.failedAttempts + 1;
        const lockUntil =
          nextAttempts >= 5 ? new Date(now.getTime() + 15 * 60 * 1000) : null;

        await db
          .update(staffAuthVault)
          .set({
            failedAttempts: nextAttempts,
            lockedUntil: lockUntil,
            updatedAt: now,
          })
          .where(eq(staffAuthVault.id, vault.id));

        await appendAuditLog({
          actorEmail: parsed.data.email.toLowerCase(),
          actorRole: 'staff_attempt',
          action: 'STAFF_LOGIN_FAILED',
          targetType: 'staff_vault',
          targetId: String(vault.id),
          severity: nextAttempts >= 5 ? 'critical' : 'warning',
          ipAddress: ip,
          metadata: {
            failedAttempts: nextAttempts,
            locked: Boolean(lockUntil),
          },
        });

        res.status(401).json({
          error: 'Invalid administrator credentials or authenticator code.',
        });
        return;
      }

      const rawSessionToken = generateRandomToken(32);
      const tokenHash = sha256Hex(rawSessionToken);
      const sessionHours = await getSessionHours();
      const expiresAt = new Date(now.getTime() + sessionHours * 60 * 60 * 1000);
      const userAgent =
        typeof req.headers['user-agent'] === 'string'
          ? req.headers['user-agent'].slice(0, 240)
          : 'Unknown';

      const [session] = await db.transaction(async (tx) => {
        await tx
          .update(staffAuthVault)
          .set({
            failedAttempts: 0,
            lockedUntil: null,
            lastTotpStep: totpCheck.step,
            lastLoginAt: now,
            updatedAt: now,
          })
          .where(eq(staffAuthVault.id, vault.id));

        return tx
          .insert(staffSessions)
          .values({
            vaultId: vault.id,
            adminUserId: vault.adminUserId,
            tokenHash,
            mfaVerified: true,
            lastReauthAt: now,
            ipAddress: ip,
            userAgent,
            expiresAt,
            lastActiveAt: now,
          })
          .returning();
      });

      const [adminUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, vault.adminUserId))
        .limit(1);

      await appendAuditLog({
        actorUserId: adminUser.id,
        actorEmail: adminUser.email,
        actorRole: 'admin',
        action: 'STAFF_LOGIN_SUCCESS',
        targetType: 'staff_session',
        targetId: String(session.id),
        severity: 'info',
        ipAddress: ip,
      });

      res.json({
        token: `staff.${rawSessionToken}`,
        session: formatSessionRow(session, session.id),
        admin: {
          id: adminUser.id,
          email: adminUser.email,
          fullName: adminUser.fullName,
          role: adminUser.role,
        },
      });
    } catch (error) {
      console.error('Staff login error:', error);
      res.status(500).json({ error: 'Unable to complete staff sign-in.' });
    }
  });

  const recoverSchema = z.object({
    email: z.string().trim().email().max(180),
    password: z.string().min(1).max(128),
    recoveryCode: z.string().trim().min(8).max(32),
  });

  /**
   * Documented Owner Recovery Flow (NO authentication bypass, NO second admin):
   * Consumes one single-use recovery code atomically, revokes all prior staff sessions,
   * rotates the TOTP secret, and mandates immediate re-enrollment via /confirm-mfa.
   */
  app.post('/api/staff-auth/recover', async (req: Request, res: Response) => {
    const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
    const rl = checkStaffRateLimit(ip, 'recover', 6, 30 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({
        error: `Too many recovery attempts. Wait ${rl.retryAfterSec} seconds.`,
      });
      return;
    }

    try {
      const parsed = recoverSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error:
            'Authorized administrator email, password, and one-time recovery code are required.',
        });
        return;
      }

      const [vault] = await db
        .select()
        .from(staffAuthVault)
        .where(eq(staffAuthVault.singletonKey, 'PRIMARY_ADMIN'))
        .limit(1);

      if (!vault || !vault.mfaEnrolled) {
        res.status(403).json({ error: 'Administrator recovery unavailable.' });
        return;
      }

      const nowCheck = new Date();
      if (vault.lockedUntil && vault.lockedUntil > nowCheck) {
        const remainingSec = Math.ceil(
          (vault.lockedUntil.getTime() - nowCheck.getTime()) / 1000,
        );
        res.status(423).json({
          error: `Administrator account temporarily locked after repeated failures. Retry in ${remainingSec} seconds.`,
        });
        return;
      }

      const emailMatch =
        parsed.data.email.toLowerCase() === vault.authorizedEmail.toLowerCase();
      const passwordMatch = verifySecret(parsed.data.password, vault.passwordHash);
      if (!emailMatch || !passwordMatch) {
        const nextAttempts = vault.failedAttempts + 1;
        const lockUntil =
          nextAttempts >= 5
            ? new Date(nowCheck.getTime() + 15 * 60 * 1000)
            : null;
        await db
          .update(staffAuthVault)
          .set({
            failedAttempts: nextAttempts,
            lockedUntil: lockUntil,
            updatedAt: nowCheck,
          })
          .where(eq(staffAuthVault.id, vault.id));

        await appendAuditLog({
          actorEmail: parsed.data.email.toLowerCase(),
          actorRole: 'staff_recovery_attempt',
          action: 'ADMIN_RECOVERY_FAILED_CREDENTIALS',
          severity: 'critical',
          ipAddress: ip,
          metadata: { failedAttempts: nextAttempts, locked: Boolean(lockUntil) },
        });
        res.status(401).json({ error: 'Invalid administrator credentials or recovery code.' });
        return;
      }

      const unusedCodes = await db
        .select()
        .from(staffRecoveryCodes)
        .where(
          and(
            eq(staffRecoveryCodes.vaultId, vault.id),
            isNull(staffRecoveryCodes.usedAt),
          ),
        );

      const normalizedInput = normalizeRecoveryCode(parsed.data.recoveryCode);
      const matchedCode = unusedCodes.find((row) =>
        verifySecret(normalizedInput, row.codeHash),
      );

      if (!matchedCode) {
        const nextAttempts = vault.failedAttempts + 1;
        const lockUntil =
          nextAttempts >= 5
            ? new Date(nowCheck.getTime() + 15 * 60 * 1000)
            : null;
        await db
          .update(staffAuthVault)
          .set({
            failedAttempts: nextAttempts,
            lockedUntil: lockUntil,
            updatedAt: nowCheck,
          })
          .where(eq(staffAuthVault.id, vault.id));

        await appendAuditLog({
          actorUserId: vault.adminUserId,
          actorEmail: vault.authorizedEmail,
          actorRole: 'admin',
          action: 'ADMIN_RECOVERY_FAILED_CODE',
          severity: 'critical',
          ipAddress: ip,
          metadata: { failedAttempts: nextAttempts, locked: Boolean(lockUntil) },
        });
        res.status(401).json({ error: 'Invalid or already consumed recovery code.' });
        return;
      }

      const newTotpSecret = generateBase32Secret(20);
      const newTotpSecretEnc = encryptVaultValue(newTotpSecret);
      const now = new Date();

      await db.transaction(async (tx) => {
        await tx
          .update(staffRecoveryCodes)
          .set({ usedAt: now })
          .where(eq(staffRecoveryCodes.id, matchedCode.id));

        await tx
          .update(staffSessions)
          .set({ revokedAt: now })
          .where(
            and(
              eq(staffSessions.vaultId, vault.id),
              isNull(staffSessions.revokedAt),
            ),
          );

        await tx
          .update(staffAuthVault)
          .set({
            totpSecretEnc: newTotpSecretEnc,
            lastTotpStep: null,
            failedAttempts: 0,
            lockedUntil: null,
            updatedAt: now,
          })
          .where(eq(staffAuthVault.id, vault.id));
      });

      const challengeToken = createEnrollmentChallenge({
        vaultId: vault.id,
        adminUserId: vault.adminUserId,
        email: vault.authorizedEmail,
        mode: 'recovery_reenroll',
      });

      await appendAuditLog({
        actorUserId: vault.adminUserId,
        actorEmail: vault.authorizedEmail,
        actorRole: 'admin',
        action: 'ADMIN_RECOVERY_CODE_USED_TOTP_ROTATED',
        targetType: 'staff_vault',
        targetId: String(vault.id),
        severity: 'critical',
        ipAddress: ip,
      });

      res.json({
        challengeToken,
        email: vault.authorizedEmail,
        manualKey: newTotpSecret,
        otpauthUri: buildOtpAuthUri(vault.authorizedEmail, newTotpSecret),
        message:
          'One-time recovery code verified and all previous sessions revoked. Enroll your new authenticator device immediately.',
      });
    } catch (error) {
      console.error('Owner recovery error:', error);
      res.status(500).json({ error: 'Unable to process recovery request.' });
    }
  });

  /**
   * Fresh Re-Authentication for Sensitive Actions (verifies password OR live 6-digit TOTP).
   */
  const reauthSchema = z.object({
    totpCode: z.string().trim().regex(/^\d{6}$/).optional(),
    password: z.string().min(1).max(128).optional(),
  });

  app.post(
    '/api/staff-auth/reauth',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      try {
        const parsed = reauthSchema.safeParse(req.body);
        if (
          !parsed.success ||
          (!parsed.data.totpCode && !parsed.data.password)
        ) {
          res.status(400).json({
            error: 'Provide either a live 6-digit TOTP code or your staff password.',
          });
          return;
        }

        const [vault] = await db
          .select()
          .from(staffAuthVault)
          .where(eq(staffAuthVault.id, req.staffSession!.vaultId))
          .limit(1);

        if (!vault) {
          res.status(404).json({ error: 'Staff vault not found.' });
          return;
        }

        let verified = false;
        let acceptedStep: number | null = null;
        if (parsed.data.totpCode) {
          const secret = decryptVaultValue(vault.totpSecretEnc);
          const check = verifyTotpCode(
            secret,
            parsed.data.totpCode,
            vault.lastTotpStep,
          );
          if (check.valid) {
            verified = true;
            acceptedStep = check.step;
          }
        } else if (parsed.data.password) {
          verified = verifySecret(parsed.data.password, vault.passwordHash);
        }

        if (!verified) {
          await appendAuditLog({
            actorUserId: req.dbUser!.id,
            actorEmail: req.dbUser!.email,
            actorRole: 'admin',
            action: 'STAFF_FRESH_REAUTH_FAILED',
            severity: 'warning',
            ipAddress: ip,
          });
          res.status(401).json({ error: 'Re-authentication verification failed.' });
          return;
        }

        const now = new Date();
        if (acceptedStep !== null) {
          await db
            .update(staffAuthVault)
            .set({ lastTotpStep: acceptedStep, updatedAt: now })
            .where(eq(staffAuthVault.id, vault.id));
        }

        const [updatedSession] = await db
          .update(staffSessions)
          .set({ lastReauthAt: now, lastActiveAt: now })
          .where(eq(staffSessions.id, req.staffSession!.id))
          .returning();

        await appendAuditLog({
          actorUserId: req.dbUser!.id,
          actorEmail: req.dbUser!.email,
          actorRole: 'admin',
          action: 'STAFF_FRESH_REAUTH_VERIFIED',
          targetType: 'staff_session',
          targetId: String(updatedSession.id),
          severity: 'info',
          ipAddress: ip,
        });

        const windowMinutes = await getReauthWindowMinutes();
        res.json({
          session: formatSessionRow(updatedSession, updatedSession.id),
          reauthValidUntil: new Date(
            now.getTime() + windowMinutes * 60 * 1000,
          ).toISOString(),
        });
      } catch (error) {
        console.error('Fresh reauth error:', error);
        res.status(500).json({ error: 'Unable to verify fresh authentication.' });
      }
    },
  );

  app.get(
    '/api/staff-auth/me',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      const windowMinutes = await getReauthWindowMinutes();
      const remainingRecoveryCodes = await db
        .select({ id: staffRecoveryCodes.id })
        .from(staffRecoveryCodes)
        .where(
          and(
            eq(staffRecoveryCodes.vaultId, req.staffSession!.vaultId),
            isNull(staffRecoveryCodes.usedAt),
          ),
        );

      res.json({
        admin: {
          id: req.dbUser!.id,
          email: req.dbUser!.email,
          fullName: req.dbUser!.fullName,
          role: req.dbUser!.role,
        },
        session: formatSessionRow(req.staffSession!, req.staffSession!.id),
        reauthValidUntil: req.staffSession!.lastReauthAt
          ? new Date(
              req.staffSession!.lastReauthAt.getTime() +
                windowMinutes * 60 * 1000,
            ).toISOString()
          : null,
        remainingRecoveryCodes: remainingRecoveryCodes.length,
      });
    },
  );

  app.get(
    '/api/staff-auth/sessions',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      try {
        const rows = await db
          .select()
          .from(staffSessions)
          .where(eq(staffSessions.vaultId, req.staffSession!.vaultId))
          .orderBy(desc(staffSessions.createdAt))
          .limit(30);

        res.json({
          sessions: rows.map((r) => formatSessionRow(r, req.staffSession!.id)),
        });
      } catch (error) {
        console.error('Failed to list staff sessions:', error);
        res.status(500).json({ error: 'Unable to load active staff sessions.' });
      }
    },
  );

  app.post(
    '/api/staff-auth/logout',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      await db
        .update(staffSessions)
        .set({ revokedAt: new Date() })
        .where(eq(staffSessions.id, req.staffSession!.id));

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'STAFF_LOGOUT',
        targetType: 'staff_session',
        targetId: String(req.staffSession!.id),
        severity: 'info',
        ipAddress: ip,
      });

      res.json({ loggedOut: true });
    },
  );

  app.post(
    '/api/staff-auth/sessions/:id/revoke',
    requireAuth,
    requireAdminMfa,
    requireFreshAdminReauth,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid session ID.' });
        return;
      }

      const [revoked] = await db
        .update(staffSessions)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(staffSessions.id, id),
            eq(staffSessions.vaultId, req.staffSession!.vaultId),
          ),
        )
        .returning();

      if (!revoked) {
        res.status(404).json({ error: 'Session not found.' });
        return;
      }

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'STAFF_SESSION_REVOKED',
        targetType: 'staff_session',
        targetId: String(id),
        severity: 'warning',
        ipAddress: ip,
      });

      res.json({ revokedId: id });
    },
  );

  app.post(
    '/api/staff-auth/revoke-all',
    requireAuth,
    requireAdminMfa,
    requireFreshAdminReauth,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      await db
        .update(staffSessions)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(staffSessions.vaultId, req.staffSession!.vaultId),
            isNull(staffSessions.revokedAt),
          ),
        );

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'STAFF_ALL_SESSIONS_REVOKED',
        targetType: 'staff_vault',
        targetId: String(req.staffSession!.vaultId),
        severity: 'critical',
        ipAddress: ip,
      });

      res.json({ allRevoked: true });
    },
  );
}
