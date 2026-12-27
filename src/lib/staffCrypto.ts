import crypto from 'crypto';
import { desc } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { auditLogs } from '../db/schema.ts';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Derives a deterministic 32-byte key from runtime server environment variables
 * (prefers STAFF_VAULT_SECRET; falls back to HMAC derivation of DATABASE_URL/PGHOST
 * so secrets are never hardcoded in source code).
 */
function getVaultKey(): Buffer {
  const material =
    process.env.STAFF_VAULT_SECRET ||
    process.env.DATABASE_URL ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    process.env.APP_URL ||
    process.cwd();
  return crypto
    .createHmac('sha256', 'eerevna-labs-vault-kdf-v1')
    .update(material)
    .digest();
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function generateRandomToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString('base64url');
}

export function hashSecret(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt}$${derived.toString('hex')}`;
}

export function verifySecret(plain: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = parts[4];
  const expectedHex = parts[5];
  if (!salt || !expectedHex || !Number.isFinite(N)) return false;

  const expected = Buffer.from(expectedHex, 'hex');
  const actual = crypto.scryptSync(plain, salt, expected.length, { N, r, p });
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function encryptVaultValue(plain: string): string {
  const key = getVaultKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plain, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptVaultValue(payload: string): string {
  const parts = payload.split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Malformed vault ciphertext.');
  }
  const key = getVaultKey();
  const iv = Buffer.from(parts[1], 'base64');
  const tag = Buffer.from(parts[2], 'base64');
  const ciphertext = Buffer.from(parts[3], 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return plain.toString('utf8');
}

function encodeBase32(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(input: string): Buffer {
  const cleaned = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateBase32Secret(byteLength = 20): string {
  return encodeBase32(crypto.randomBytes(byteLength));
}

export function buildOtpAuthUri(email: string, secretBase32: string): string {
  const issuer = 'Eerevna Labs Admin';
  const label = encodeURIComponent(`${issuer}:${email}`);
  return `otpauth://totp/${label}?secret=${secretBase32}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export function computeTotpAtStep(secretBase32: string, step: number): string {
  const key = decodeBase32(secretBase32);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step), 0);
  const hmac = crypto.createHmac('sha1', key).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

/**
 * Verifies a 6-digit RFC 6238 TOTP code with +/- 1 step clock-drift tolerance
 * and strict replay prevention against lastAcceptedStep.
 */
export function verifyTotpCode(
  secretBase32: string,
  codeInput: string,
  lastAcceptedStep?: number | null,
): { valid: boolean; step: number } {
  const code = codeInput.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(code)) {
    return { valid: false, step: 0 };
  }

  const currentStep = Math.floor(Date.now() / 1000 / 30);
  for (const drift of [-1, 0, 1]) {
    const candidateStep = currentStep + drift;
    if (
      typeof lastAcceptedStep === 'number' &&
      candidateStep <= lastAcceptedStep
    ) {
      continue;
    }
    const expected = computeTotpAtStep(secretBase32, candidateStep);
    const a = Buffer.from(code, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { valid: true, step: candidateStep };
    }
  }
  return { valid: false, step: 0 };
}

export function generateRecoveryCodes(count = 10): string[] {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const bytes = crypto.randomBytes(12);
    let raw = '';
    for (let j = 0; j < 12; j++) {
      raw += alphabet[bytes[j] % alphabet.length];
    }
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`);
  }
  return codes;
}

export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function validateStrongPassword(password: string): string | null {
  if (password.length < 12) {
    return 'Password must be at least 12 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }
  if (!/\d/.test(password)) {
    return 'Password must include at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one special symbol.';
  }
  return null;
}

/**
 * Generates a short-lived HMAC-SHA256 signed download URL for protected documents.
 */
export function signFileDownloadUrl(
  docId: number,
  userId: number,
  ttlSeconds = 120,
): { url: string; expiresAt: string } {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${docId}:${userId}:${exp}`;
  const sig = crypto
    .createHmac('sha256', getVaultKey())
    .update(`file-dl:${payload}`)
    .digest('base64url');
  return {
    url: `/api/files/signed/${docId}?uid=${userId}&exp=${exp}&sig=${sig}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

export function verifyFileDownloadSignature(
  docId: number,
  userId: number,
  exp: number,
  sig: string,
): boolean {
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const payload = `${docId}:${userId}:${exp}`;
  const expected = crypto
    .createHmac('sha256', getVaultKey())
    .update(`file-dl:${payload}`)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export interface AppendAuditLogInput {
  actorUserId?: number | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  severity?: 'info' | 'warning' | 'critical';
  ipAddress?: string | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Append-only hash-chained audit entry in PostgreSQL.
 * Never exposes update/delete operations.
 */
export async function appendAuditLog(input: AppendAuditLogInput): Promise<void> {
  try {
    const [latest] = await db
      .select({ entryHash: auditLogs.entryHash })
      .from(auditLogs)
      .orderBy(desc(auditLogs.id))
      .limit(1);

    const previousHash = latest?.entryHash ?? 'GENESIS';
    const createdAt = new Date();
    const actorEmail = input.actorEmail || 'system';
    const actorRole = input.actorRole || 'system';
    const targetType = input.targetType || 'platform';
    const severity = input.severity ?? 'info';
    const metadataJson = input.metadata ? JSON.stringify(input.metadata) : '{}';
    const canonical = [
      previousHash,
      createdAt.toISOString(),
      input.actorUserId ?? '',
      actorEmail,
      actorRole,
      input.action,
      targetType,
      input.targetId ?? '',
      severity,
      input.ipAddress ?? '',
      metadataJson,
    ].join('|');
    const entryHash = sha256Hex(canonical);

    await db.insert(auditLogs).values({
      actorUserId: input.actorUserId ?? null,
      actorEmail,
      actorRole,
      action: input.action,
      targetType,
      targetId: input.targetId ?? null,
      severity,
      ipAddress: input.ipAddress ?? null,
      metadataJson,
      previousHash,
      entryHash,
      createdAt,
    });
  } catch (err) {
    console.error('Audit log append error:', err);
  }
}

export function extractClientIp(headers: Record<string, unknown>, remoteAddress?: string): string {
  const xff = headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim().length > 0) {
    return xff.split(',')[0].trim().slice(0, 64);
  }
  return (remoteAddress || 'unknown').slice(0, 64);
}
