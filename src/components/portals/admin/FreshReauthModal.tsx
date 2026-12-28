import React, { useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import { useStaffAuth } from '../../../context/StaffAuthContext.tsx';
import { Button, Input } from '../../ui/Primitives.tsx';

export function FreshReauthModal() {
  const { reauthPromptOpen, closeReauthPrompt, verifyFreshReauth } =
    useStaffAuth();
  const [method, setMethod] = useState<'totp' | 'password'>('totp');
  const [totpCode, setTotpCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!reauthPromptOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const result = await verifyFreshReauth(
      method === 'totp' ? { totpCode } : { password },
    );
    setBusy(false);
    if (!result.ok) {
      setError(result.error || 'Fresh authentication failed.');
      return;
    }
    setTotpCode('');
    setPassword('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reauth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061129]/75 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md border border-[#234582] bg-[#0B1F4B] p-6 text-[#FAF9F5] shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-xs text-[#DFBD69]">
              <Lock className="h-3.5 w-3.5" />
              Privileged Action Verification
            </p>
            <h2
              id="reauth-modal-title"
              className="mt-1 font-editorial text-xl font-medium"
            >
              Confirm Fresh Authentication
            </h2>
          </div>
          <button
            type="button"
            onClick={closeReauthPrompt}
            className="text-[#94A3B8] hover:text-white cursor-pointer"
            aria-label="Close re-authentication modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#CBD5E1]">
          This sensitive governance operation requires fresh administrator
          verification. Verify with your live 6-digit TOTP code or staff
          password, then re-submit your action.
        </p>

        <div className="flex border border-[#24345C] text-xs">
          <button
            type="button"
            onClick={() => {
              setMethod('totp');
              setError(null);
            }}
            className={`flex-1 py-2 font-medium cursor-pointer ${
              method === 'totp'
                ? 'bg-[#1A294B] text-[#FAF9F5]'
                : 'text-[#94A3B8]'
            }`}
          >
            6-Digit TOTP Code
          </button>
          <button
            type="button"
            onClick={() => {
              setMethod('password');
              setError(null);
            }}
            className={`flex-1 py-2 font-medium cursor-pointer ${
              method === 'password'
                ? 'bg-[#1A294B] text-[#FAF9F5]'
                : 'text-[#94A3B8]'
            }`}
          >
            Staff Password
          </button>
        </div>

        {error && (
          <p
            role="alert"
            className="border border-[#7F1D1D] bg-[#450A0A] px-3 py-2 text-xs text-[#FECACA]"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {method === 'totp' ? (
            <div>
              <label className="block font-mono text-[11px] text-[#94A3B8] mb-1.5">
                Authenticator 6-Digit Code
              </label>
              <Input
                required
                inputMode="numeric"
                maxLength={6}
                pattern="[0-9]{6}"
                value={totpCode}
                onChange={(e) =>
                  setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="000000"
                className="bg-[#061129] border-[#24345C] text-[#FAF9F5] font-mono text-lg tracking-[0.35em] text-center"
              />
            </div>
          ) : (
            <div>
              <label className="block font-mono text-[11px] text-[#94A3B8] mb-1.5">
                Staff Password
              </label>
              <Input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                className="bg-[#061129] border-[#24345C] text-[#FAF9F5]"
              />
            </div>
          )}

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outlineDark"
              onClick={closeReauthPrompt}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="ivory"
              disabled={busy}
              className="flex-1"
            >
              <ShieldCheck className="h-4 w-4 mr-1.5" />
              {busy ? 'Verifying…' : 'Verify & Unlock'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
