import crypto from 'crypto';
import type { DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CertCache | null = null;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }

  const res = await fetch(FIREBASE_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public keys (${res.status})`);
  }

  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  const certs = (await res.json()) as Record<string, string>;

  certCache = {
    certs,
    expiresAt: now + Math.max(60, maxAgeSec) * 1000,
  };
  return certs;
}

function base64UrlDecodeToBuffer(segment: string): Buffer {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

function parseJsonSegment<T>(segment: string): T {
  return JSON.parse(base64UrlDecodeToBuffer(segment).toString('utf8')) as T;
}

const projectId = process.env['FIREBASE_PROJECT_ID'] || firebaseConfig.projectId;

/**
 * Pure Node.js crypto verifier for Firebase Auth ID tokens (RS256 against Google x509 certs).
 * Avoids firebase-admin's jwks-rsa CJS/ESM jose loader clash on Vercel Node.js 26 Fluid Compute.
 */
export const adminAuth = {
  async verifyIdToken(idToken: string): Promise<DecodedIdToken> {
    const parts = idToken.split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid Firebase ID token format.');
    }

    const [headerB64, payloadB64, signatureB64] = parts;
    const header = parseJsonSegment<{ alg?: string; kid?: string }>(headerB64);
    const payload = parseJsonSegment<Record<string, unknown>>(payloadB64);

    if (header.alg !== 'RS256' || !header.kid) {
      throw new Error('Invalid Firebase ID token header.');
    }

    let certs = await getFirebasePublicCerts();
    let pem = certs[header.kid];
    if (!pem) {
      // Force-refresh keys once in case of key rotation
      certCache = null;
      certs = await getFirebasePublicCerts();
      pem = certs[header.kid];
    }
    if (!pem) {
      throw new Error('Unknown Firebase signing key ID.');
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();

    const sigBuf = base64UrlDecodeToBuffer(signatureB64);
    const validSig = verifier.verify(pem, sigBuf);
    if (!validSig) {
      throw new Error('Invalid Firebase ID token signature.');
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const exp = Number(payload.exp || 0);
    const iat = Number(payload.iat || 0);
    const sub = typeof payload.sub === 'string' ? payload.sub : '';
    const aud = typeof payload.aud === 'string' ? payload.aud : '';
    const iss = typeof payload.iss === 'string' ? payload.iss : '';

    if (!sub) {
      throw new Error('Firebase ID token missing subject.');
    }
    if (aud !== projectId) {
      throw new Error('Firebase ID token audience mismatch.');
    }
    if (iss !== `https://securetoken.google.com/${projectId}`) {
      throw new Error('Firebase ID token issuer mismatch.');
    }
    if (exp <= nowSec) {
      throw new Error('Firebase ID token has expired.');
    }
    if (iat > nowSec + 300) {
      throw new Error('Firebase ID token issued in the future.');
    }

    return {
      ...payload,
      uid: sub,
      sub,
      aud,
      iss,
      exp,
      iat,
    } as DecodedIdToken;
  },
};
