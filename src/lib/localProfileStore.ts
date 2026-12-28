import type { UserProfile } from '../types/research.ts';

const PROFILE_PREFIX = 'eerevna-local-profile:';
const INTERN_APP_PREFIX = 'eerevna-local-intern-app:';
const PENDING_ROLE_KEY = 'eerevna-pending-portal-role';

export type PublicPortalRole = 'intern' | 'researcher';

export function savePendingPortalRole(role: PublicPortalRole): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PENDING_ROLE_KEY, role);
  } catch {
    // Ignore storage errors
  }
}

export function loadPendingPortalRole(): PublicPortalRole | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(PENDING_ROLE_KEY);
    return val === 'researcher' || val === 'intern' ? val : null;
  } catch {
    return null;
  }
}

export function clearPendingPortalRole(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PENDING_ROLE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function isNonJsonApiResponse(res: Response): boolean {
  const ct = res.headers.get('content-type') || '';
  const dbHeader = res.headers.get('x-eerevna-db');
  return (
    res.status === 404 ||
    dbHeader === 'unconfigured' ||
    !ct.includes('application/json')
  );
}

export function loadLocalProfilePatch(uid: string): Partial<UserProfile> | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const raw = window.localStorage.getItem(`${PROFILE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Partial<UserProfile>) : null;
  } catch {
    return null;
  }
}

export function saveLocalProfilePatch(
  uid: string,
  patch: Partial<UserProfile>,
): Partial<UserProfile> {
  const existing = loadLocalProfilePatch(uid) ?? {};
  const merged = { ...existing, ...patch };
  if (typeof window !== 'undefined' && uid) {
    try {
      window.localStorage.setItem(`${PROFILE_PREFIX}${uid}`, JSON.stringify(merged));
    } catch {
      // Ignore storage quota errors
    }
  }
  return merged;
}

export function saveLocalInternApplication(
  uid: string,
  payload: Record<string, unknown>,
): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.setItem(
      `${INTERN_APP_PREFIX}${uid}`,
      JSON.stringify({ ...payload, savedAt: new Date().toISOString() }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function safeParseJson(
  res: Response,
): Promise<Record<string, unknown> | null> {
  if (isNonJsonApiResponse(res)) return null;
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}
