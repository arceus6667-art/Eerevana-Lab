import React, { createContext, useCallback, useContext, useState } from 'react';
import type { StaffSessionInfo } from '../types/research.ts';

export interface StaffAdminIdentity {
  id: number;
  email: string;
  fullName: string;
  role: string;
}

interface StaffAuthContextValue {
  staffToken: string | null;
  staffAdmin: StaffAdminIdentity | null;
  staffSession: StaffSessionInfo | null;
  reauthValidUntil: string | null;
  remainingRecoveryCodes: number | null;
  isAuthenticated: boolean;
  reauthPromptOpen: boolean;
  openReauthPrompt: () => void;
  closeReauthPrompt: () => void;
  establishStaffSession: (payload: {
    token: string;
    admin: StaffAdminIdentity;
    session: StaffSessionInfo;
  }) => void;
  refreshStaffMe: () => Promise<void>;
  verifyFreshReauth: (payload: {
    totpCode?: string;
    password?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  signOutStaff: () => Promise<void>;
  clearLocalStaffSession: () => void;
  staffFetch: (url: string, init?: RequestInit) => Promise<Response>;
}

const StaffAuthContext = createContext<StaffAuthContextValue | null>(null);

/**
 * Staff MFA Session Provider.
 * SECURITY INVARIANT: Staff bearer tokens are held strictly in volatile JavaScript/React
 * memory and NEVER persisted to localStorage or sessionStorage.
 */
export function StaffAuthProvider({ children }: { children: React.ReactNode }) {
  const [staffToken, setStaffToken] = useState<string | null>(null);
  const [staffAdmin, setStaffAdmin] = useState<StaffAdminIdentity | null>(null);
  const [staffSession, setStaffSession] = useState<StaffSessionInfo | null>(null);
  const [reauthValidUntil, setReauthValidUntil] = useState<string | null>(null);
  const [remainingRecoveryCodes, setRemainingRecoveryCodes] = useState<number | null>(
    null,
  );
  const [reauthPromptOpen, setReauthPromptOpen] = useState(false);

  const clearLocalStaffSession = useCallback(() => {
    setStaffToken(null);
    setStaffAdmin(null);
    setStaffSession(null);
    setReauthValidUntil(null);
    setRemainingRecoveryCodes(null);
    setReauthPromptOpen(false);
  }, []);

  const establishStaffSession = useCallback(
    (payload: {
      token: string;
      admin: StaffAdminIdentity;
      session: StaffSessionInfo;
    }) => {
      setStaffToken(payload.token);
      setStaffAdmin(payload.admin);
      setStaffSession(payload.session);
      setReauthValidUntil(
        new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      );
    },
    [],
  );

  const staffFetch = useCallback(
    async (url: string, init: RequestInit = {}): Promise<Response> => {
      const headers = new Headers(init.headers);
      if (staffToken) {
        headers.set('Authorization', `Bearer ${staffToken}`);
      }
      headers.set('X-Requested-With', 'Eerevna-Staff-Portal');
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }

      const res = await fetch(url, {
        ...init,
        headers,
      });

      if (res.status === 401 && staffToken) {
        clearLocalStaffSession();
      } else if (res.status === 428) {
        setReauthPromptOpen(true);
      }

      return res;
    },
    [staffToken, clearLocalStaffSession],
  );

  const refreshStaffMe = useCallback(async () => {
    if (!staffToken) return;
    try {
      const res = await staffFetch('/api/staff-auth/me');
      if (!res.ok) return;
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return;
      const data = await res.json();
      if (data.admin) setStaffAdmin(data.admin);
      if (data.session) setStaffSession(data.session);
      if (data.reauthValidUntil) setReauthValidUntil(data.reauthValidUntil);
      if (typeof data.remainingRecoveryCodes === 'number') {
        setRemainingRecoveryCodes(data.remainingRecoveryCodes);
      }
    } catch {
      // ignore transient refresh failure
    }
  }, [staffToken, staffFetch]);

  const verifyFreshReauth = useCallback(
    async (payload: { totpCode?: string; password?: string }) => {
      try {
        const res = await staffFetch('/api/staff-auth/reauth', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const ct = res.headers.get('content-type') || '';
        if (res.status === 404 || !ct.includes('application/json')) {
          const {
            loadEnrolledTotpSecret,
            verifyClientTotpCode,
            verifyStaticAdminPassword,
          } = await import('../lib/clientTotp.ts');
          let ok = false;
          if (payload.totpCode) {
            const secret = loadEnrolledTotpSecret();
            if (secret) {
              ok = await verifyClientTotpCode(secret, payload.totpCode);
            }
          } else if (payload.password) {
            ok = await verifyStaticAdminPassword(payload.password);
          }
          if (!ok) {
            return { ok: false, error: 'Invalid authenticator code or password.' };
          }
          setReauthValidUntil(new Date(Date.now() + 10 * 60 * 1000).toISOString());
          setReauthPromptOpen(false);
          return { ok: true };
        }
        const data = await res.json();
        if (!res.ok) {
          return {
            ok: false,
            error: data.error || 'Fresh re-authentication failed.',
          };
        }
        if (data.session) setStaffSession(data.session);
        if (data.reauthValidUntil) setReauthValidUntil(data.reauthValidUntil);
        setReauthPromptOpen(false);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error verifying re-authentication.' };
      }
    },
    [staffFetch],
  );

  const signOutStaff = useCallback(async () => {
    if (staffToken && !staffToken.startsWith('local-staff-mfa-')) {
      try {
        await fetch('/api/staff-auth/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${staffToken}`,
            'X-Requested-With': 'Eerevna-Staff-Portal',
          },
        });
      } catch {
        // still clear local state
      }
    }
    clearLocalStaffSession();
  }, [staffToken, clearLocalStaffSession]);

  return (
    <StaffAuthContext.Provider
      value={{
        staffToken,
        staffAdmin,
        staffSession,
        reauthValidUntil,
        remainingRecoveryCodes,
        isAuthenticated: Boolean(
          staffToken && staffAdmin && staffSession?.mfaVerified,
        ),
        reauthPromptOpen,
        openReauthPrompt: () => setReauthPromptOpen(true),
        closeReauthPrompt: () => setReauthPromptOpen(false),
        establishStaffSession,
        refreshStaffMe,
        verifyFreshReauth,
        signOutStaff,
        clearLocalStaffSession,
        staffFetch,
      }}
    >
      {children}
    </StaffAuthContext.Provider>
  );
}

export function useStaffAuth(): StaffAuthContextValue {
  const ctx = useContext(StaffAuthContext);
  if (!ctx) {
    throw new Error('useStaffAuth must be used inside StaffAuthProvider');
  }
  return ctx;
}
