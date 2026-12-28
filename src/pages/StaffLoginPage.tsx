import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  ShieldAlert,
} from 'lucide-react';
import { useStaffAuth } from '../context/StaffAuthContext.tsx';
import { AppLink, useRouter } from '../context/RouterContext.tsx';
import { Button, Input } from '../components/ui/Primitives.tsx';
import { AuthLoadingCard } from '../components/ui/AuthLoadingCard.tsx';
import { ThemeToggle } from '../components/ui/ThemeToggle.tsx';
import { isNonJsonApiResponse } from '../lib/localProfileStore.ts';
import {
  buildClientOtpAuthUri,
  clearEnrolledTotpSecret,
  DEFAULT_STAFF_EMAIL,
  generateBase32Secret,
  loadEnrolledTotpSecret,
  saveEnrolledTotpSecret,
  verifyClientTotpCode,
  verifyStaticAdminCredentials,
} from '../lib/clientTotp.ts';

type ViewMode =
  | 'loading'
  | 'setup'
  | 'mfa_enroll'
  | 'recovery_codes'
  | 'login_credentials'
  | 'login_totp'
  | 'recover';

export function StaffLoginPage() {
  const { isAuthenticated, establishStaffSession } = useStaffAuth();
  const { navigate } = useRouter();

  const [mode, setMode] = useState<ViewMode>('loading');
  const [backendAvailable, setBackendAvailable] = useState(false);
  const [setupTokenRequired, setSetupTokenRequired] = useState(false);

  // Setup state
  const [setupName, setSetupName] = useState('Eerevna Administrator');
  const [setupEmail, setSetupEmail] = useState(DEFAULT_STAFF_EMAIL);
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [setupToken, setSetupToken] = useState('');

  // MFA Enrollment state (shared by initial setup, client TOTP setup, & recovery)
  const [challengeToken, setChallengeToken] = useState('');
  const [otpauthUri, setOtpauthUri] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [enrollEmail, setEnrollEmail] = useState('');
  const [enrollCode, setEnrollCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [codesConfirmedSaved, setCodesConfirmedSaved] = useState(false);

  // Sign-In / Recovery state
  const [loginId, setLoginId] = useState(DEFAULT_STAFF_EMAIL);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginTotp, setLoginTotp] = useState('');
  const [recoveryCodeInput, setRecoveryCodeInput] = useState('');

  const [busy, setBusy] = useState(false);
  const [busyMessage, setBusyMessage] = useState(
    'Please wait while we verify your session and staff credentials.',
  );
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated && mode !== 'recovery_codes') {
      navigate('/portal/admin');
    }
  }, [isAuthenticated, mode, navigate]);

  useEffect(() => {
    let active = true;
    fetch('/api/staff-auth/status')
      .then(async (res) => {
        if (!active) return;
        if (isNonJsonApiResponse(res)) {
          setBackendAvailable(false);
          setMode('login_credentials');
          return;
        }
        const data = await res.json().catch(() => ({ provisioned: true }));
        if (!active) return;
        setBackendAvailable(true);
        setSetupTokenRequired(Boolean(data.setupTokenRequired));
        setMode(data.provisioned ? 'login_credentials' : 'setup');
      })
      .catch(() => {
        if (active) {
          setBackendAvailable(false);
          setMode('login_credentials');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const establishLocalStaffSession = (adminIdLabel: string) => {
    const nowIso = new Date().toISOString();
    const expiresIso = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
    establishStaffSession({
      token: `local-staff-mfa-${Date.now()}`,
      admin: {
        id: 1,
        email: adminIdLabel,
        fullName: 'Eerevna Administrator',
        role: 'admin',
      },
      session: {
        id: 1,
        mfaVerified: true,
        lastReauthAt: nowIso,
        ipAddress: null,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
        expiresAt: expiresIso,
        revokedAt: null,
        lastActiveAt: nowIso,
        createdAt: nowIso,
        isCurrent: true,
      },
    });
  };

  const beginLocalTotpEnrollment = (adminIdLabel: string) => {
    const freshSecret = generateBase32Secret(20);
    setManualKey(freshSecret);
    setOtpauthUri(buildClientOtpAuthUri(adminIdLabel, freshSecret, 'Eerevna Labs'));
    setEnrollEmail(adminIdLabel);
    setEnrollCode('');
    setNotice(null);
    setError(null);
    setMode('mfa_enroll');
  };

  const handleInitialSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (setupPassword !== setupConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusyMessage(
      'Please wait while we initialize your staff vault and authenticator seed.',
    );
    setBusy(true);
    try {
      const res = await fetch('/api/staff-auth/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'Eerevna-Staff-Portal',
        },
        body: JSON.stringify({
          fullName: setupName,
          email: setupEmail,
          password: setupPassword,
          setupToken: setupToken || undefined,
        }),
      });
      if (isNonJsonApiResponse(res)) {
        setError(
          'Staff provisioning requires the Eerevna Labs backend server to be connected.',
        );
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Provisioning failed.');
        return;
      }
      setChallengeToken(data.challengeToken);
      setOtpauthUri(data.otpauthUri);
      setManualKey(data.manualKey);
      setEnrollEmail(data.email);
      setNotice(data.message);
      setMode('mfa_enroll');
    } catch {
      setError('Unable to reach the Eerevna Labs authentication server.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (enrollCode.trim().length !== 6) {
      setError('Please enter a valid 6-digit authenticator code.');
      return;
    }
    setBusyMessage('Please wait while we verify your authenticator enrollment.');
    setBusy(true);
    try {
      if (!backendAvailable) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const ok = await verifyClientTotpCode(manualKey, enrollCode.trim());
        if (!ok) {
          setError(
            'Invalid or expired authenticator code. Please check the 6-digit code in your authenticator app and try again.',
          );
          return;
        }
        saveEnrolledTotpSecret(manualKey);
        establishLocalStaffSession(
          enrollEmail || loginId.trim() || DEFAULT_STAFF_EMAIL,
        );
        navigate('/portal/admin');
        return;
      }

      const res = await fetch('/api/staff-auth/confirm-mfa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'Eerevna-Staff-Portal',
        },
        body: JSON.stringify({
          challengeToken,
          totpCode: enrollCode.trim(),
        }),
      });
      if (isNonJsonApiResponse(res)) {
        setError(
          'Authenticator verification requires the Eerevna Labs backend server to be connected.',
        );
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Authenticator verification failed.');
        return;
      }
      establishStaffSession({
        token: data.token,
        admin: data.admin,
        session: data.session,
      });
      setRecoveryCodes(data.recoveryCodes || []);
      setMode('recovery_codes');
    } catch {
      setError('Unable to reach the Eerevna Labs authentication server.');
    } finally {
      setBusy(false);
    }
  };

  const handleCredentialsContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!loginId.trim() || !loginPassword) {
      setError('Please enter your staff email and password.');
      return;
    }
    setBusyMessage(
      'Please wait while we verify your credentials and prepare authenticator verification.',
    );
    setBusy(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 450));

      if (!backendAvailable) {
        const valid = await verifyStaticAdminCredentials(loginId, loginPassword);
        if (!valid) {
          setError('Invalid staff email or password.');
          return;
        }
        const enrolledSecret = loadEnrolledTotpSecret();
        if (enrolledSecret) {
          setLoginTotp('');
          setMode('login_totp');
        } else {
          beginLocalTotpEnrollment(loginId.trim());
        }
        return;
      }

      setLoginTotp('');
      setMode('login_totp');
    } finally {
      setBusy(false);
    }
  };

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (loginTotp.trim().length !== 6) {
      setError('Please enter a valid 6-digit authenticator code.');
      return;
    }
    setBusyMessage(
      'Please wait while we verify your authenticator code and staff session.',
    );
    setBusy(true);
    try {
      if (!backendAvailable) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const validCreds = await verifyStaticAdminCredentials(
          loginId,
          loginPassword,
        );
        if (!validCreds) {
          setError('Invalid staff email or password.');
          setMode('login_credentials');
          return;
        }
        const enrolledSecret = loadEnrolledTotpSecret();
        if (!enrolledSecret) {
          beginLocalTotpEnrollment(loginId.trim());
          return;
        }
        const validCode = await verifyClientTotpCode(
          enrolledSecret,
          loginTotp.trim(),
        );
        if (!validCode) {
          setError(
            'Invalid or expired authenticator code. Please enter the current 6-digit code from your authenticator app.',
          );
          return;
        }
        establishLocalStaffSession(loginId.trim());
        navigate('/portal/admin');
        return;
      }

      const res = await fetch('/api/staff-auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'Eerevna-Staff-Portal',
        },
        body: JSON.stringify({
          email: loginId.trim(),
          password: loginPassword,
          totpCode: loginTotp.trim(),
        }),
      });
      if (isNonJsonApiResponse(res)) {
        setError(
          'Staff MFA verification requires the Eerevna Labs backend server to be connected.',
        );
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Invalid credentials or authenticator code.');
        return;
      }
      establishStaffSession({
        token: data.token,
        admin: data.admin,
        session: data.session,
      });
      navigate('/portal/admin');
    } catch {
      setError('Unable to reach the Eerevna Labs authentication server.');
    } finally {
      setBusy(false);
    }
  };

  const handleOwnerRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusyMessage('Please wait while we verify your recovery code.');
    setBusy(true);
    try {
      if (!backendAvailable) {
        const valid = await verifyStaticAdminCredentials(loginId, loginPassword);
        if (!valid) {
          setError('Invalid Admin ID or password.');
          return;
        }
        clearEnrolledTotpSecret();
        beginLocalTotpEnrollment(loginId.trim());
        return;
      }

      const res = await fetch('/api/staff-auth/recover', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'Eerevna-Staff-Portal',
        },
        body: JSON.stringify({
          email: loginId.trim(),
          password: loginPassword,
          recoveryCode: recoveryCodeInput.trim(),
        }),
      });
      if (isNonJsonApiResponse(res)) {
        setError(
          'Owner recovery requires the Eerevna Labs backend server to be connected.',
        );
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Owner recovery failed.');
        return;
      }
      setChallengeToken(data.challengeToken);
      setOtpauthUri(data.otpauthUri);
      setManualKey(data.manualKey);
      setEnrollEmail(data.email);
      setNotice(data.message);
      setEnrollCode('');
      setMode('mfa_enroll');
    } catch {
      setError('Unable to reach the Eerevna Labs authentication server.');
    } finally {
      setBusy(false);
    }
  };

  const downloadRecoveryCodes = () => {
    const content = [
      'EEREVNA LABS — SOLE ADMINISTRATOR ONE-TIME RECOVERY CODES',
      `Account: ${enrollEmail}`,
      `Generated: ${new Date().toISOString()}`,
      'Each code can be used ONCE to recover authenticator access and revoke prior sessions.',
      'Store offline in an encrypted password manager or printed vault.',
      '',
      ...recoveryCodes.map(
        (c, idx) => `${String(idx + 1).padStart(2, '0')}. ${c}`,
      ),
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eerevna-labs-admin-recovery-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const pwChecks = [
    { label: '12+ characters', ok: setupPassword.length >= 12 },
    { label: 'Uppercase', ok: /[A-Z]/.test(setupPassword) },
    { label: 'Lowercase', ok: /[a-z]/.test(setupPassword) },
    { label: 'Number', ok: /\d/.test(setupPassword) },
    { label: 'Symbol', ok: /[^A-Za-z0-9]/.test(setupPassword) },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#0A1633] transition-colors duration-200 dark:bg-[#061129] dark:text-[#FAF9F5] flex flex-col">
      {/* Subtle Top Right Theme Toggle */}
      <div className="flex justify-end px-4 pt-4 sm:px-6 sm:pt-5">
        <ThemeToggle showLabel />
      </div>

      <main className="flex-1 flex items-center justify-center px-4 pb-12 pt-4 sm:px-6">
        <div className="w-full max-w-[440px] space-y-4">
          {mode !== 'loading' && !busy && (
            <AppLink
              to="/"
              className="inline-flex items-center gap-1.5 text-sm text-[#64748B] hover:text-[#0B1F4B] transition-colors dark:text-[#94A3B8] dark:hover:text-[#FAF9F5]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to home
            </AppLink>
          )}

          {/* LOADING / CREDENTIAL VERIFICATION CARD */}
          {(mode === 'loading' || busy) && (
            <AuthLoadingCard
              title="Verifying your staff account..."
              subtitle={
                mode === 'loading'
                  ? 'Please wait while we verify your session and staff records.'
                  : busyMessage
              }
            />
          )}

          {/* STEP 1: STAFF EMAIL & PASSWORD */}
          {!busy && mode === 'login_credentials' && (
            <form
              onSubmit={(e) => void handleCredentialsContinue(e)}
              className="rounded-2xl border border-[#E5DFD0] bg-white p-7 shadow-sm sm:p-9 space-y-6 dark:border-[#1B3A75] dark:bg-[#0B1F4B]"
            >
              <div>
                <h1 className="font-editorial text-2xl font-semibold tracking-tight text-[#0B1F4B] sm:text-[28px] sm:leading-tight dark:text-[#FAF9F5]">
                  Staff sign in
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  Enter your staff email and password to continue to
                  authenticator verification.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-xs text-[#991B1B]"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="staff-admin-id"
                    className="block text-sm font-medium text-[#0B1F4B] mb-1.5 dark:text-[#E2E8F0]"
                  >
                    Staff email
                  </label>
                  <Input
                    id="staff-admin-id"
                    required
                    type="text"
                    autoComplete="username"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="admin@skillsetgoedutech.in"
                  />
                </div>
                <div>
                  <label
                    htmlFor="staff-password"
                    className="block text-sm font-medium text-[#0B1F4B] mb-1.5 dark:text-[#E2E8F0]"
                  >
                    Password
                  </label>
                  <Input
                    id="staff-password"
                    required
                    type="password"
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                  />
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                variant="primary"
                className="w-full"
              >
                Continue
              </Button>

              {backendAvailable && (
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode('recover');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#0B1F4B] cursor-pointer dark:text-[#94A3B8] dark:hover:text-[#DFBD69]"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Lost authenticator? Use recovery code
                  </button>
                </div>
              )}
            </form>
          )}

          {/* STEP 2: CLEAN MINIMALIST AUTHENTICATOR CODE CARD */}
          {!busy && mode === 'login_totp' && (
            <form
              onSubmit={(e) => void handleStaffLogin(e)}
              className="rounded-2xl border border-[#E5DFD0] bg-white p-7 shadow-sm sm:p-9 space-y-6 dark:border-[#1B3A75] dark:bg-[#0B1F4B]"
            >
              <div>
                <h1 className="font-editorial text-2xl font-semibold tracking-tight text-[#0B1F4B] sm:text-[28px] sm:leading-tight dark:text-[#FAF9F5]">
                  Verify your staff account
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  Enter a current code from your enrolled authenticator app.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-xs text-[#991B1B]"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="staff-authenticator-code"
                  className="block text-sm font-medium text-[#0B1F4B] mb-2 dark:text-[#E2E8F0]"
                >
                  Authenticator code
                </label>
                <Input
                  id="staff-authenticator-code"
                  required
                  autoFocus
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  value={loginTotp}
                  onChange={(e) =>
                    setLoginTotp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder=""
                  className="h-12 font-mono text-base tracking-[0.25em]"
                />
              </div>

              <Button
                type="submit"
                size="lg"
                variant="primary"
                className="w-full"
              >
                Verify code
              </Button>

              <div className="flex items-center justify-between pt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode('login_credentials');
                  }}
                  className="hover:text-[#0B1F4B] cursor-pointer dark:hover:text-[#FAF9F5]"
                >
                  ← Change account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    if (!backendAvailable) {
                      clearEnrolledTotpSecret();
                      beginLocalTotpEnrollment(loginId.trim() || 'admin123');
                    } else {
                      setMode('recover');
                    }
                  }}
                  className="hover:text-[#0B1F4B] cursor-pointer dark:hover:text-[#DFBD69]"
                >
                  {backendAvailable
                    ? 'Use recovery code'
                    : 'Re-link authenticator'}
                </button>
              </div>
            </form>
          )}

          {/* INITIAL SERVER-SIDE SOLE ADMINISTRATOR PROVISIONING */}
          {!busy && mode === 'setup' && (
            <form
              onSubmit={(e) => void handleInitialSetup(e)}
              className="rounded-2xl border border-[#E5DFD0] bg-white p-7 shadow-sm sm:p-8 space-y-5 dark:border-[#1B3A75] dark:bg-[#0B1F4B]"
            >
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9A7426] dark:text-[#DFBD69]">
                  One-Time Provisioning
                </p>
                <h1 className="mt-1 font-editorial text-2xl font-semibold text-[#0B1F4B] dark:text-[#FAF9F5]">
                  Provision Sole Platform Administrator
                </h1>
                <p className="mt-2 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  Complete this one-time setup to bind the single authorized
                  administrator account and enroll mandatory 6-digit TOTP MFA.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-xs text-[#991B1B]"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1.5 dark:text-[#CBD5E1]">
                    Administrator Full Name
                  </label>
                  <Input
                    required
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    placeholder="Platform Director"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1.5 dark:text-[#CBD5E1]">
                    Authorized Administrator Email
                  </label>
                  <Input
                    required
                    type="email"
                    value={setupEmail}
                    onChange={(e) => setSetupEmail(e.target.value)}
                    placeholder="director@eerevna.world"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1.5 dark:text-[#CBD5E1]">
                      Master Password (12+ chars)
                    </label>
                    <Input
                      required
                      type="password"
                      autoComplete="new-password"
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      placeholder="Strong passphrase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1.5 dark:text-[#CBD5E1]">
                      Confirm Password
                    </label>
                    <Input
                      required
                      type="password"
                      autoComplete="new-password"
                      value={setupConfirmPassword}
                      onChange={(e) => setSetupConfirmPassword(e.target.value)}
                      placeholder="Repeat passphrase"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {pwChecks.map((c) => (
                    <span
                      key={c.label}
                      className={`rounded-md font-mono text-[10px] px-2 py-0.5 border ${
                        c.ok
                          ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                          : 'border-[#E5DFD0] text-[#64748B]'
                      }`}
                    >
                      {c.ok ? '✓' : '·'} {c.label}
                    </span>
                  ))}
                </div>

                {setupTokenRequired && (
                  <div>
                    <label className="block text-xs font-medium text-[#B45309] mb-1.5">
                      Server Provisioning Token
                    </label>
                    <Input
                      required
                      type="password"
                      value={setupToken}
                      onChange={(e) => setSetupToken(e.target.value)}
                      placeholder="Enter setup token"
                    />
                  </div>
                )}
              </div>

              <Button type="submit" size="lg" variant="primary" className="w-full">
                Continue to Authenticator Enrollment
              </Button>
            </form>
          )}

          {/* AUTHENTICATOR QR CODE ENROLLMENT */}
          {!busy && mode === 'mfa_enroll' && (
            <form
              onSubmit={(e) => void handleConfirmMfa(e)}
              className="rounded-2xl border border-[#E5DFD0] bg-white p-7 shadow-sm sm:p-8 space-y-5 dark:border-[#1B3A75] dark:bg-[#0B1F4B]"
            >
              <div>
                <h1 className="font-editorial text-2xl font-semibold text-[#0B1F4B] dark:text-[#FAF9F5]">
                  Set up authenticator app
                </h1>
                <p className="mt-2 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  Scan this QR code with Google Authenticator, Authy, or
                  Microsoft Authenticator for <strong>{enrollEmail}</strong>,
                  then enter the current 6-digit code below.
                </p>
              </div>

              {notice && (
                <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5 text-xs text-[#1E3A8A]">
                  {notice}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-xs text-[#991B1B]"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col items-center gap-4 rounded-xl border border-[#E5DFD0] bg-[#FAF9F5] p-5 dark:border-[#1B3A75] dark:bg-[#08183A]">
                <div className="rounded-lg bg-white p-3">
                  <QRCodeSVG value={otpauthUri} size={156} />
                </div>
                <div className="w-full space-y-1.5 text-center">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
                    Manual Setup Key
                  </p>
                  <p
                    data-testid="totp-manual-key"
                    className="font-mono text-xs break-all select-all rounded-lg border border-[#E5DFD0] bg-white px-3 py-2 text-[#0B1F4B] dark:border-[#1B3A75] dark:bg-[#061129] dark:text-[#DFBD69]"
                  >
                    {manualKey}
                  </p>
                  <button
                    type="button"
                    onClick={() => void navigator.clipboard?.writeText(manualKey)}
                    className="inline-flex items-center gap-1.5 text-xs text-[#1D4F91] hover:underline cursor-pointer dark:text-[#DFBD69]"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy setup key
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="staff-enroll-code"
                  className="block text-sm font-medium text-[#0B1F4B] mb-2 dark:text-[#E2E8F0]"
                >
                  Authenticator code
                </label>
                <Input
                  id="staff-enroll-code"
                  required
                  autoFocus
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  value={enrollCode}
                  onChange={(e) =>
                    setEnrollCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  className="h-12 font-mono text-base tracking-[0.25em]"
                />
              </div>

              <Button
                type="submit"
                size="lg"
                variant="primary"
                className="w-full"
                disabled={enrollCode.length !== 6}
              >
                Verify code
              </Button>
            </form>
          )}

          {/* ONE-TIME RECOVERY CODES */}
          {!busy && mode === 'recovery_codes' && (
            <div className="rounded-2xl border border-[#E5DFD0] bg-white p-7 shadow-sm sm:p-8 space-y-5 dark:border-[#1B3A75] dark:bg-[#0B1F4B]">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-[#15803D] shrink-0 mt-0.5" />
                <div>
                  <h1 className="font-editorial text-2xl font-semibold text-[#0B1F4B] dark:text-[#FAF9F5]">
                    Save Your Recovery Codes
                  </h1>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                    These 10 codes are shown once only. Store them safely
                    offline in case you lose your authenticator device.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E5DFD0] bg-[#FAF9F5] p-4 font-mono text-xs text-[#0B1F4B] dark:border-[#1B3A75] dark:bg-[#061129] dark:text-[#FAF9F5]">
                {recoveryCodes.map((code) => (
                  <div
                    key={code}
                    className="rounded-lg border border-[#E5DFD0] bg-white px-2.5 py-1.5 text-center select-all dark:border-[#1B3A75] dark:bg-[#0B1F4B]"
                  >
                    {code}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void navigator.clipboard?.writeText(
                      recoveryCodes.join('\n'),
                    )
                  }
                >
                  <Copy className="h-3.5 w-3.5" /> Copy All
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={downloadRecoveryCodes}
                >
                  <Download className="h-3.5 w-3.5" /> Download .TXT
                </Button>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#334155] cursor-pointer dark:text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={codesConfirmedSaved}
                  onChange={(e) => setCodesConfirmedSaved(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0B1F4B]"
                />
                <span>
                  I have securely stored these one-time recovery codes offline.
                </span>
              </label>

              <Button
                type="button"
                size="lg"
                variant="primary"
                className="w-full"
                disabled={!codesConfirmedSaved}
                onClick={() => navigate('/portal/admin')}
              >
                Enter Administrator Portal
              </Button>
            </div>
          )}

          {/* OWNER RECOVERY WITH ONE-TIME RECOVERY CODE */}
          {!busy && mode === 'recover' && (
            <form
              onSubmit={(e) => void handleOwnerRecovery(e)}
              className="rounded-2xl border border-[#E5DFD0] bg-white p-7 shadow-sm sm:p-8 space-y-5 dark:border-[#1B3A75] dark:bg-[#0B1F4B]"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 text-[#D97706] shrink-0 mt-0.5" />
                <div>
                  <h1 className="font-editorial text-2xl font-semibold text-[#0B1F4B] dark:text-[#FAF9F5]">
                    Recover Staff Authenticator
                  </h1>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                    Enter your Admin ID, password, and an unused one-time
                    recovery code to rotate your authenticator app.
                  </p>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-xs text-[#991B1B]"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#0B1F4B] mb-1.5 dark:text-[#E2E8F0]">
                    Admin ID
                  </label>
                  <Input
                    required
                    type="text"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0B1F4B] mb-1.5 dark:text-[#E2E8F0]">
                    Password
                  </label>
                  <Input
                    required
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0B1F4B] mb-1.5 dark:text-[#E2E8F0]">
                    One-time recovery code
                  </label>
                  <Input
                    required
                    value={recoveryCodeInput}
                    onChange={(e) => setRecoveryCodeInput(e.target.value)}
                    placeholder="ABCD-EFGH-JKLM"
                    className="font-mono uppercase tracking-widest"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setError(null);
                    setMode('login_credentials');
                  }}
                >
                  Back
                </Button>
                <Button type="submit" variant="primary" className="flex-1">
                  Verify Recovery Code
                </Button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
