/**
 * Client-side RFC 6238 TOTP (HMAC-SHA1, 6-digit, 30s period) and salted SHA-256
 * staff credential verification for static Vercel hosting when no backend DB is attached.
 */

const STAFF_SALT = 'eerevna-labs-staff-v1:';
const ADMIN_EMAIL_HASH =
  'dc55fca4b183238df6417baff473a641e6d7e5d84bcbd8e7ae613343d0d9749c';
const ADMIN_ID_HASH =
  '4f5bf404205f22801e2658f50f45976c1b51d315309d6105d342c11ae9a61355';
const ADMIN_PW_HASH =
  '6d123be39fb3e4e8becd64f94faba0336a983674bd622538300dcb036f899da6';

export const DEFAULT_STAFF_EMAIL = 'admin@skillsetgoedutech.in';

const TOTP_STORAGE_KEY = 'eerevna-staff-totp-secret-v1';
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyStaticAdminCredentials(
  adminIdOrEmail: string,
  password: string,
): Promise<boolean> {
  const normalizedId = adminIdOrEmail.trim().toLowerCase();
  const [idDigest, pwDigest] = await Promise.all([
    sha256Hex(`${STAFF_SALT}${normalizedId}`),
    sha256Hex(`${STAFF_SALT}${password}`),
  ]);
  const idMatches = idDigest === ADMIN_EMAIL_HASH || idDigest === ADMIN_ID_HASH;
  return idMatches && pwDigest === ADMIN_PW_HASH;
}

export async function verifyStaticAdminPassword(
  password: string,
): Promise<boolean> {
  const pwDigest = await sha256Hex(`${STAFF_SALT}${password}`);
  return pwDigest === ADMIN_PW_HASH;
}

export function generateBase32Secret(numBytes = 20): string {
  const bytes = new Uint8Array(numBytes);
  crypto.getRandomValues(bytes);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i += 1) {
    value = (value << 8) | bytes[i];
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

function decodeBase32(input: string): Uint8Array {
  const cleaned = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < cleaned.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export function buildClientOtpAuthUri(
  accountLabel: string,
  secret: string,
  issuer = 'Eerevna Labs',
): string {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(accountLabel)}`;
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: '6',
    period: '30',
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

export async function generateTotpCode(
  secret: string,
  timeMs = Date.now(),
  periodSec = 30,
  digits = 6,
): Promise<string> {
  const counter = Math.floor(timeMs / 1000 / periodSec);
  const counterBuf = new ArrayBuffer(8);
  const view = new DataView(counterBuf);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);

  const keyBytes = decodeBase32(secret);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  );
  const hmac = new Uint8Array(
    await crypto.subtle.sign('HMAC', cryptoKey, counterBuf),
  );
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  const otp = binary % 10 ** digits;
  return String(otp).padStart(digits, '0');
}

export async function verifyClientTotpCode(
  secret: string,
  code: string,
  windowSteps = 1,
): Promise<boolean> {
  const normalized = code.replace(/\s+/g, '').trim();
  if (!/^\d{6}$/.test(normalized) || !secret) return false;
  const now = Date.now();
  for (let delta = -windowSteps; delta <= windowSteps; delta += 1) {
    const candidate = await generateTotpCode(secret, now + delta * 30_000);
    if (candidate === normalized) return true;
  }
  return false;
}

export function loadEnrolledTotpSecret(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(TOTP_STORAGE_KEY);
    return val && val.length >= 16 ? val : null;
  } catch {
    return null;
  }
}

export function saveEnrolledTotpSecret(secret: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TOTP_STORAGE_KEY, secret);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearEnrolledTotpSecret(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TOTP_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
