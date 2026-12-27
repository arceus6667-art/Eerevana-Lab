import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import {
  platformPolicies,
  staffSessions,
  users,
} from '../db/schema.ts';
import { sha256Hex } from '../lib/staffCrypto.ts';

export type DbUser = typeof users.$inferSelect;
export type DbStaffSession = typeof staffSessions.$inferSelect;

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  dbUser?: DbUser;
  staffSession?: DbStaffSession;
  authMethod?: 'firebase' | 'staff_mfa';
}

/**
 * Synchronizes a Firebase-authenticated user into PostgreSQL.
 * SECURITY INVARIANT: Never promotes any Firebase user to 'admin' automatically.
 * All self-service accounts start strictly as 'intern'.
 */
export async function syncFirebaseUser(decoded: DecodedIdToken): Promise<DbUser> {
  const email = decoded.email ?? `${decoded.uid}@eerevna.local`;
  const displayName =
    typeof decoded.name === 'string' && decoded.name.trim().length > 0
      ? decoded.name.trim()
      : email.split('@')[0];

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.uid, decoded.uid))
    .limit(1);

  const emailVerified = Boolean(decoded.email_verified);

  if (existing.length > 0) {
    const [updated] = await db
      .update(users)
      .set({
        email,
        emailVerified,
        fullName: existing[0].fullName || displayName,
      })
      .where(eq(users.uid, decoded.uid))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email,
      emailVerified,
      fullName: displayName,
      role: 'intern',
      accountStatus: 'Active',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { email, emailVerified },
    })
    .returning();

  return created;
}

/**
 * Authenticates either:
 * 1) An MFA-verified Staff Session (`Authorization: Bearer staff.<token>`)
 * 2) A Firebase ID Token (`Authorization: Bearer <jwt>`) for interns & researchers
 */
export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token' });
    return;
  }

  // Staff MFA Bearer session path
  if (token.startsWith('staff.')) {
    try {
      const rawSecret = token.slice('staff.'.length);
      if (!rawSecret || rawSecret.length < 24) {
        res.status(401).json({ error: 'Unauthorized: Malformed staff session token' });
        return;
      }

      const tokenHash = sha256Hex(rawSecret);
      const now = new Date();
      const sessionRows = await db
        .select()
        .from(staffSessions)
        .where(
          and(
            eq(staffSessions.tokenHash, tokenHash),
            isNull(staffSessions.revokedAt),
            gt(staffSessions.expiresAt, now),
          ),
        )
        .limit(1);

      if (sessionRows.length === 0) {
        res.status(401).json({
          error: 'Unauthorized: Staff session expired or revoked. Please sign in again.',
        });
        return;
      }

      const session = sessionRows[0];
      const adminRows = await db
        .select()
        .from(users)
        .where(eq(users.id, session.adminUserId))
        .limit(1);

      if (adminRows.length === 0 || adminRows[0].role !== 'admin') {
        res.status(403).json({
          error: 'Forbidden: Staff session is no longer bound to the authorized administrator.',
        });
        return;
      }

      if (adminRows[0].accountStatus === 'Suspended') {
        res.status(403).json({
          error: 'Account suspended. Access denied.',
        });
        return;
      }

      // Update last active timestamp asynchronously (non-blocking)
      void db
        .update(staffSessions)
        .set({ lastActiveAt: now })
        .where(eq(staffSessions.id, session.id))
        .catch(() => {});

      req.staffSession = session;
      req.dbUser = adminRows[0];
      req.authMethod = 'staff_mfa';
      next();
      return;
    } catch (error) {
      console.error('Error verifying staff session:', error);
      res.status(401).json({ error: 'Unauthorized: Invalid staff session' });
      return;
    }
  }

  // Standard Firebase ID token path (Interns & Researchers)
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const dbUser = await syncFirebaseUser(decoded);

    if (dbUser.accountStatus === 'Suspended') {
      res.status(403).json({
        error:
          'Your Eerevna Labs account is currently suspended. Contact platform administration for review.',
      });
      return;
    }

    req.firebaseUser = decoded;
    req.dbUser = dbUser;
    req.authMethod = 'firebase';
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
  }
};

/**
 * Verifies CSRF protection headers on mutating staff requests.
 */
function verifyStaffCsrf(req: AuthRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  const xrw = req.headers['x-requested-with'];
  if (typeof xrw !== 'string' || xrw.trim().length === 0) {
    return false;
  }
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (typeof origin === 'string' && typeof host === 'string') {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return false;
      }
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * Strictly requires an MFA-verified sole administrator staff session.
 */
export const requireAdminMfa = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.dbUser || req.dbUser.role !== 'admin') {
    res.status(403).json({
      error: 'Administrator access restricted to the authorized sole administrator.',
    });
    return;
  }
  if (req.authMethod !== 'staff_mfa' || !req.staffSession?.mfaVerified) {
    res.status(403).json({
      error:
        'Verified staff MFA session required for administrator operations. Sign in at /staff/login.',
      code: 'STAFF_MFA_REQUIRED',
    });
    return;
  }
  if (!verifyStaffCsrf(req)) {
    res.status(403).json({
      error: 'CSRF verification failed for privileged staff action.',
      code: 'CSRF_REJECTED',
    });
    return;
  }
  next();
};

/**
 * Requires fresh administrator re-authentication (password or TOTP) within the
 * configured reauthWindowMinutes before executing sensitive operations.
 */
export const requireFreshAdminReauth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  if (
    !req.dbUser ||
    req.dbUser.role !== 'admin' ||
    req.authMethod !== 'staff_mfa' ||
    !req.staffSession?.mfaVerified
  ) {
    res.status(403).json({
      error: 'Verified staff MFA session required.',
      code: 'STAFF_MFA_REQUIRED',
    });
    return;
  }

  let windowMinutes = 10;
  try {
    const [policy] = await db
      .select({ reauthWindowMinutes: platformPolicies.reauthWindowMinutes })
      .from(platformPolicies)
      .limit(1);
    if (policy && policy.reauthWindowMinutes >= 2) {
      windowMinutes = policy.reauthWindowMinutes;
    }
  } catch {
    // fallback to 10 minutes
  }

  const lastReauth = req.staffSession.lastReauthAt;
  const elapsedMs = lastReauth ? Date.now() - lastReauth.getTime() : Infinity;
  if (elapsedMs > windowMinutes * 60 * 1000) {
    res.status(428).json({
      error: `Fresh MFA re-authentication is required for this sensitive action (window: ${windowMinutes} minutes).`,
      code: 'FRESH_REAUTH_REQUIRED',
      windowMinutes,
    });
    return;
  }

  next();
};

/**
 * Role guard. Automatically enforces verified Staff MFA + CSRF on all admin-only routes.
 */
export const requireRoles =
  (allowed: Array<'intern' | 'researcher' | 'admin'>) =>
  (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.dbUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (req.dbUser.accountStatus === 'Restricted' && req.method !== 'GET') {
      res.status(403).json({
        error:
          'Your account is currently in read-only restricted mode. Contact administration for assistance.',
      });
      return;
    }

    if (!allowed.includes(req.dbUser.role as 'intern' | 'researcher' | 'admin')) {
      res.status(403).json({
        error: `Access restricted. Required role: ${allowed.join(' or ')}.`,
      });
      return;
    }

    // Any route accessed by an admin account OR any admin-only route MUST use an MFA-verified staff session (never plain Firebase OAuth)
    if (req.dbUser.role === 'admin' || (allowed.length === 1 && allowed[0] === 'admin')) {
      requireAdminMfa(req, res, next);
      return;
    }

    next();
  };
