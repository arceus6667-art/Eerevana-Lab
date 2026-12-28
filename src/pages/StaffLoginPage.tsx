import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useStaffAuth } from '../context/StaffAuthContext.tsx';
import { AppLink, useRouter } from '../context/RouterContext.tsx';
import { Button, Input } from '../components/ui/Primitives.tsx';

type ViewMode = 'loading' | 'setup' | 'mfa_enroll' | 'recovery_codes' | 'login' | 'recover';

export function StaffLoginPage() {
  const { isAuthenticated, establishStaffSession } = useStaffAuth();
  const { navigate } = useRouter();

  const [mode, setMode] = useState<ViewMode>('loading');
  const [setupTokenRequired, setSetupTokenRequired] = useState(false);
  const [showRecoveryDoc, setShowRecoveryDoc] = useState(false);

  // Setup state
  const [setupName, setSetupName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [setupToken, setSetupToken] = useState('');

  // MFA Enrollment state (shared by initial setup & recovery re-enrollment)
  const [challengeToken, setChallengeToken] = useState('');
  const [otpauthUri, setOtpauthUri] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [enrollEmail, setEnrollEmail] = useState('');
  const [enrollCode, setEnrollCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [codesConfirmedSaved, setCodesConfirmedSaved] = useState(false);

  // Sign-In / Recovery state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginTotp, setLoginTotp] = useState('');
  const [recoveryCodeInput, setRecoveryCodeInput] = useState('');

  const [busy, setBusy] = useState(false);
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
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setSetupTokenRequired(Boolean(data.setupTokenRequired));
        setMode(data.provisioned ? 'login' : 'setup');
      })
      .catch(() => {
        if (active) {
          setError('Unable to reach Eerevna Labs authentication server.');
          setMode('login');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleInitialSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (setupPassword !== setupConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }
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
      const data = await res.json();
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
      setError('Network error during initial administrator provisioning.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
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
      const data = await res.json();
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
      setError('Network error verifying MFA enrollment.');
    } finally {
      setBusy(false);
    }
  };

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/staff-auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'Eerevna-Staff-Portal',
        },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          totpCode: loginTotp.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Staff sign-in failed.');
        return;
      }
      establishStaffSession({
        token: data.token,
        admin: data.admin,
        session: data.session,
      });
      navigate('/portal/admin');
    } catch {
      setError('Network error during staff authentication.');
    } finally {
      setBusy(false);
    }
  };

  const handleOwnerRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/staff-auth/recover', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'Eerevna-Staff-Portal',
        },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          recoveryCode: recoveryCodeInput.trim(),
        }),
      });
      const data = await res.json();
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
      setError('Network error processing owner recovery.');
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
      ...recoveryCodes.map((c, idx) => `${String(idx + 1).padStart(2, '0')}. ${c}`),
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
    <div className="min-h-screen bg-[#061129] text-[#FAF9F5] pattern-grid-dark flex flex-col">
      <header className="border-b border-[#1B3A75] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-[#DFBD69]" />
          <div>
            <p className="font-editorial text-base font-medium text-[#FAF9F5]">
              Eerevna Labs
            </p>
            <p className="font-mono text-[11px] text-[#DFBD69]">
              Dedicated Staff &amp; Administrator Security Gateway
            </p>
          </div>
        </div>
        <AppLink
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#FAF9F5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Return to Public Website
        </AppLink>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-xl space-y-6">
          {/* Policy Banner */}
          <div className="border border-[#234582] bg-[#0B1F4B]/90 px-5 py-4 text-xs text-[#CBD5E1] flex items-start gap-3">
            <Lock className="h-4 w-4 text-[#DFBD69] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-[#FAF9F5]">
                Single-Administrator Policy &amp; Mandatory Hardware/App TOTP MFA
              </p>
              <p className="mt-1 text-[#94A3B8] leading-relaxed">
                Public administrator registration and automatic role promotion are
                disabled at both database and service layers. All privileged
                routes require a verified 6-digit TOTP authenticator session held
                strictly in memory.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="border border-[#7F1D1D] bg-[#450A0A] px-4 py-3 text-xs text-[#FECACA] flex items-start gap-2.5"
            >
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="border border-[#1E3A5F] bg-[#0F1F3A] px-4 py-3 text-xs text-[#BAE6FD]">
              {notice}
            </div>
          )}

          {mode === 'loading' && (
            <div className="border border-[#234582] bg-[#0B1F4B] p-8 text-center text-sm text-[#94A3B8]">
              Verifying administrator vault status…
            </div>
          )}

          {/* INITIAL SERVER-SIDE SOLE ADMINISTRATOR PROVISIONING */}
          {mode === 'setup' && (
            <form
              onSubmit={handleInitialSetup}
              className="border border-[#234582] bg-[#0B1F4B] p-8 space-y-5"
            >
              <div>
                <p className="font-mono text-xs text-[#DFBD69]">
                  One-Time Server Provisioning
                </p>
                <h1 className="mt-1 font-editorial text-2xl font-medium">
                  Provision Sole Platform Administrator
                </h1>
                <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                  No platform administrator is enrolled yet. Complete this
                  one-time setup to bind the single authorized administrator
                  account and enroll mandatory 6-digit TOTP MFA. Once finalized,
                  this provisioning endpoint permanently locks.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block font-mono text-[11px] text-[#94A3B8] mb-1.5">
                    Administrator Full Name
                  </label>
                  <Input
                    required
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    placeholder="Dr. Founder / Platform Director"
                    className="bg-[#061129] border-[#24345C] text-[#FAF9F5] placeholder:text-[#475569]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-[#94A3B8] mb-1.5">
                    Authorized Administrator Email
                  </label>
                  <Input
                    required
                    type="email"
                    value={setupEmail}
                    onChange={(e) => setSetupEmail(e.target.value)}
                    placeholder="director@eerevnalabs.org"
                    className="bg-[#061129] border-[#24345C] text-[#FAF9F5] placeholder:text-[#475569]"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[11px] text-[#94A3B8] mb-1.5">
                      Master Password (12+ chars)
                    </label>
                    <Input
                      required
                      type="password"
                      autoComplete="new-password"
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      placeholder="Strong passphrase"
                      className="bg-[#061129] border-[#24345C] text-[#FAF9F5] placeholder:text-[#475569]"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] text-[#94A3B8] mb-1.5">
                      Confirm Password
                    </label>
                    <Input
                      required
                      type="password"
                      autoComplete="new-password"
                      value={setupConfirmPassword}
                      onChange={(e) => setSetupConfirmPassword(e.target.value)}
                      placeholder="Repeat passphrase"
                      className="bg-[#061129] border-[#24345C] text-[#FAF9F5] placeholder:text-[#475569]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {pwChecks.map((c) => (
                    <span
                      key={c.label}
                      className={`font-mono text-[11px] px-2 py-0.5 border ${
                        c.ok
                          ? 'border-[#065F46] bg-[#064E3B]/40 text-[#6EE7B7]'
                          : 'border-[#24345C] text-[#64748B]'
                      }`}
                    >
                      {c.ok ? '✓' : '·'} {c.label}
                    </span>
                  ))}
                </div>

                {setupTokenRequired && (
                  <div>
                    <label className="block font-mono text-[11px] text-[#F59E0B] mb-1.5">
                      Server Provisioning Token (ADMIN_SETUP_TOKEN)
                    </label>
                    <Input
                      required
                      type="password"
                      value={setupToken}
                      onChange={(e) => setSetupToken(e.target.value)}
                      placeholder="Enter server-configured setup token"
                      className="bg-[#061129] border-[#78350F] text-[#FAF9F5]"
                    />
                  </div>
                )}
              </div>

              <Button
                type="submit"
                variant="ivory"
                className="w-full"
                disabled={busy}
              >
                {busy
                  ? 'Initializing Vault & TOTP Seed…'
                  : 'Continue to Mandatory TOTP MFA Enrollment'}
              </Button>
            </form>
          )}

          {/* STEP 2: MANDATORY TOTP QR CODE ENROLLMENT */}
          {mode === 'mfa_enroll' && (
            <form
              onSubmit={handleConfirmMfa}
              className="border border-[#234582] bg-[#0B1F4B] p-8 space-y-6"
            >
              <div>
                <p className="font-mono text-xs text-[#DFBD69]">
                  Step 2 of 2 · Authenticator Enrollment
                </p>
                <h1 className="mt-1 font-editorial text-2xl font-medium">
                  Enroll 6-Digit TOTP Authenticator
                </h1>
                <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">
                  Scan this QR code with Google Authenticator, Authy, 1Password,
                  or Microsoft Authenticator for{' '}
                  <strong className="text-[#FAF9F5]">{enrollEmail}</strong>,
                  then enter the live 6-digit code to lock enrollment.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6 border border-[#234582] bg-[#061129] p-5">
                <div className="bg-white p-3 shrink-0">
                  <QRCodeSVG value={otpauthUri} size={156} />
                </div>
                <div className="space-y-2 min-w-0">
                  <p className="font-mono text-[11px] text-[#94A3B8]">
                    Manual Setup Key (Base32 · SHA-1 · 30s)
                  </p>
                  <p className="font-mono text-xs text-[#DFBD69] break-all select-all border border-[#234582] bg-[#0B1F4B] p-2.5">
                    {manualKey}
                  </p>
                  <button
                    type="button"
                    onClick={() => void navigator.clipboard?.writeText(manualKey)}
                    className="inline-flex items-center gap-1.5 text-xs text-[#CBD5E1] hover:text-white cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy setup key
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] text-[#94A3B8] mb-1.5">
                  Verify 6-Digit Authenticator Code
                </label>
                <Input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  value={enrollCode}
                  onChange={(e) =>
                    setEnrollCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="000000"
                  className="bg-[#061129] border-[#24345C] text-[#FAF9F5] font-mono text-lg tracking-[0.35em] text-center"
                />
              </div>

              <Button
                type="submit"
                variant="ivory"
                className="w-full"
                disabled={busy || enrollCode.length !== 6}
              >
                {busy
                  ? 'Confirming MFA & Generating Recovery Codes…'
                  : 'Confirm Authenticator & Issue Recovery Codes'}
              </Button>
            </form>
          )}

          {/* STEP 3: ONE-TIME RECOVERY CODES (SHOWN ONCE) */}
          {mode === 'recovery_codes' && (
            <div className="border border-[#234582] bg-[#0B1F4B] p-8 space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-[#34D399] shrink-0 mt-0.5" />
                <div>
                  <p className="font-mono text-xs text-[#34D399]">
                    MFA Enrolled · Single-Admin Provisioning Locked
                  </p>
                  <h1 className="mt-1 font-editorial text-2xl font-medium">
                    Save Your One-Time Recovery Codes
                  </h1>
                  <p className="mt-2 text-xs text-[#CBD5E1] leading-relaxed">
                    These 10 codes are displayed <strong>once only</strong> and
                    stored strictly as salted cryptographic hashes. Each code
                    can be used once if you lose your authenticator device.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border border-[#234582] bg-[#061129] p-4 font-mono text-xs text-[#FAF9F5]">
                {recoveryCodes.map((code) => (
                  <div
                    key={code}
                    className="border border-[#1B3A75] px-3 py-2 text-center select-all"
                  >
                    {code}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="outlineDark"
                  onClick={() =>
                    void navigator.clipboard?.writeText(recoveryCodes.join('\n'))
                  }
                >
                  <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy All Codes
                </Button>
                <Button
                  type="button"
                  variant="outlineDark"
                  onClick={downloadRecoveryCodes}
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" /> Download .TXT
                </Button>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#CBD5E1] cursor-pointer pt-2">
                <input
                  type="checkbox"
                  checked={codesConfirmedSaved}
                  onChange={(e) => setCodesConfirmedSaved(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I have securely stored these one-time recovery codes offline
                  and understand they cannot be displayed again.
                </span>
              </label>

              <Button
                type="button"
                variant="ivory"
                className="w-full"
                disabled={!codesConfirmedSaved}
                onClick={() => navigate('/portal/admin')}
              >
                Enter Administrator Command Centre
              </Button>
            </div>
          )}

          {/* STANDARD HARDENED STAFF SIGN-IN */}
          {mode === 'login' && (
            <form
              onSubmit={handleStaffLogin}
              className="border border-[#234582] bg-[#0B1F4B] p-8 space-y-5"
            >
              <div>
                <p className="font-mono text-xs text-[#DFBD69]">
                  MFA-Verified Staff Gateway
                </p>
                <h1 className="mt-1 font-editorial text-2xl font-medium">
                  Administrator Sign-In
                </h1>
                <p className="mt-2 text-xs text-[#94A3B8]">
                  Enter your authorized administrator email, password, and live
                  6-digit TOTP authenticator code.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block font-mono text-[11px] text-[#94A3B8] mb-1.5">
                    Authorized Administrator Email
                  </label>
                  <Input
                    required
                    type="email"
                    autoComplete="username"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Authorized staff email"
                    className="bg-[#061129] border-[#24345C] text-[#FAF9F5] placeholder:text-[#475569]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-[#94A3B8] mb-1.5">
                    Staff Password
                  </label>
                  <Input
                    required
                    type="password"
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="bg-[#061129] border-[#24345C] text-[#FAF9F5] placeholder:text-[#475569]"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 font-mono text-[11px] text-[#DFBD69] mb-1.5">
                    <Smartphone className="h-3.5 w-3.5" />
                    Mandatory 6-Digit TOTP Authenticator Code
                  </label>
                  <Input
                    required
                    inputMode="numeric"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={loginTotp}
                    onChange={(e) =>
                      setLoginTotp(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="000000"
                    className="bg-[#061129] border-[#24345C] text-[#FAF9F5] font-mono text-lg tracking-[0.35em] text-center"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="ivory"
                className="w-full"
                disabled={busy}
              >
                {busy
                  ? 'Verifying Credentials & MFA…'
                  : 'Sign In to Administrator Portal'}
              </Button>

              <div className="flex items-center justify-between pt-2 border-t border-[#1B3A75] text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode('recover');
                  }}
                  className="inline-flex items-center gap-1.5 text-[#DFBD69] hover:underline cursor-pointer"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Lost authenticator? Use One-Time Recovery Code
                </button>
                <button
                  type="button"
                  onClick={() => setShowRecoveryDoc((v) => !v)}
                  className="text-[#94A3B8] hover:text-[#FAF9F5] cursor-pointer"
                >
                  Owner Recovery Procedure
                </button>
              </div>
            </form>
          )}

          {/* OWNER RECOVERY WITH ONE-TIME RECOVERY CODE */}
          {mode === 'recover' && (
            <form
              onSubmit={handleOwnerRecovery}
              className="border border-[#78350F] bg-[#0B1F4B] p-8 space-y-5"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 text-[#F59E0B] shrink-0 mt-0.5" />
                <div>
                  <p className="font-mono text-xs text-[#F59E0B]">
                    Owner Recovery · MFA Rotation
                  </p>
                  <h1 className="mt-1 font-editorial text-2xl font-medium">
                    Recover Administrator Authenticator
                  </h1>
                  <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">
                    Using a one-time recovery code immediately revokes all
                    active administrator sessions, rotates your TOTP secret, and
                    requires enrolling a new authenticator device. No second
                    administrator account is created.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block font-mono text-[11px] text-[#94A3B8] mb-1.5">
                    Authorized Administrator Email
                  </label>
                  <Input
                    required
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="bg-[#061129] border-[#24345C] text-[#FAF9F5]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-[#94A3B8] mb-1.5">
                    Staff Password
                  </label>
                  <Input
                    required
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="bg-[#061129] border-[#24345C] text-[#FAF9F5]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-[#F59E0B] mb-1.5">
                    One-Time Recovery Code (XXXX-XXXX-XXXX)
                  </label>
                  <Input
                    required
                    value={recoveryCodeInput}
                    onChange={(e) => setRecoveryCodeInput(e.target.value)}
                    placeholder="ABCD-EFGH-JKLM"
                    className="bg-[#061129] border-[#78350F] text-[#FAF9F5] font-mono uppercase tracking-widest"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outlineDark"
                  onClick={() => {
                    setError(null);
                    setMode('login');
                  }}
                >
                  Back to Sign-In
                </Button>
                <Button
                  type="submit"
                  variant="ivory"
                  className="flex-1"
                  disabled={busy}
                >
                  {busy
                    ? 'Verifying & Rotating TOTP…'
                    : 'Verify Recovery Code & Re-Enroll MFA'}
                </Button>
              </div>
            </form>
          )}

          {/* DOCUMENTED OWNER RECOVERY PROCEDURE */}
          {showRecoveryDoc && (
            <div className="border border-[#234582] bg-[#0B1F4B] p-6 text-xs text-[#CBD5E1] space-y-2.5">
              <p className="font-mono text-[#DFBD69]">
                Documented Owner Recovery Procedure (Zero-Bypass Policy)
              </p>
              <ol className="list-decimal pl-4 space-y-1.5 text-[#94A3B8] leading-relaxed">
                <li>
                  <strong className="text-[#FAF9F5]">
                    Lost Authenticator Device:
                  </strong>{' '}
                  Use your email, master password, and one unused recovery code
                  above. The server consumes the code atomically, revokes all
                  existing sessions, logs a Critical audit event, and requires
                  fresh TOTP enrollment.
                </li>
                <li>
                  <strong className="text-[#FAF9F5]">
                    Exhausted Recovery Codes or Forgotten Master Password:
                  </strong>{' '}
                  No web bypass or secondary administrator exists. The platform
                  owner with direct Cloud SQL &amp; server environment access
                  must clear the singleton row in{' '}
                  <code className="font-mono text-[#FAF9F5]">
                    _internal_staff_auth_vault
                  </code>
                  , set a fresh{' '}
                  <code className="font-mono text-[#FAF9F5]">
                    ADMIN_SETUP_TOKEN
                  </code>{' '}
                  secret in the hosting environment, and re-run initial
                  provisioning at{' '}
                  <code className="font-mono text-[#FAF9F5]">/staff/login</code>.
                </li>
              </ol>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
