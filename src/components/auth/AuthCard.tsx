import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { Button, Input, Label } from '../ui/Primitives.tsx';
import { GoogleIcon } from '../ui/GoogleIcon.tsx';
import { cn } from '../../lib/utils.ts';

import type { PublicPortalRole } from '../../lib/localProfileStore.ts';

export function AuthCard({
  roleLabel,
  selectedRole,
  requireRoleConfirmed = false,
  roleConfirmed = true,
  onRoleConfirmationMissing,
  onSuccess,
  compact = false,
}: {
  roleLabel?: string;
  selectedRole?: PublicPortalRole;
  requireRoleConfirmed?: boolean;
  roleConfirmed?: boolean;
  onRoleConfirmationMissing?: () => void;
  onSuccess?: () => void;
  compact?: boolean;
}) {
  const {
    signIn,
    signInEmail,
    signUpEmail,
    sendPasswordReset,
    authError,
    clearAuthError,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const switchMode = (next: 'signin' | 'signup') => {
    setMode(next);
    setLocalError(null);
    setResetMessage(null);
    clearAuthError();
  };

  const ensureRoleConfirmed = (): boolean => {
    if (requireRoleConfirmed && !roleConfirmed) {
      setLocalError(
        `Please confirm your permanent ${roleLabel || 'portal'} selection above before signing in.`,
      );
      onRoleConfirmationMissing?.();
      return false;
    }
    return true;
  };

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    setResetMessage(null);
    if (!ensureRoleConfirmed()) return;
    setGoogleBusy(true);
    try {
      const user = await signIn(selectedRole);
      if (user && onSuccess) onSuccess();
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setResetMessage(null);
    clearAuthError();

    if (!ensureRoleConfirmed()) return;

    if (!email.trim()) {
      setLocalError('Please enter your email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters long.');
      return;
    }

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setLocalError('Please enter your full name.');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('Passwords do not match. Please re-enter carefully.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const user =
        mode === 'signup'
          ? await signUpEmail(fullName.trim(), email.trim(), password, selectedRole)
          : await signInEmail(email.trim(), password, selectedRole);
      if (user && onSuccess) onSuccess();
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setLocalError(null);
    setResetMessage(null);
    clearAuthError();
    if (!email.trim()) {
      setLocalError('Enter your email address above, then click Forgot Password.');
      return;
    }
    setSubmitting(true);
    try {
      const ok = await sendPasswordReset(email.trim());
      if (ok) {
        setResetMessage(
          `Password reset link sent to ${email.trim()}. Please check your inbox and spam folder.`,
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || authError;

  return (
    <div className={cn('space-y-5', compact && 'space-y-4')}>
      {/* Sign In / Create Account Switcher */}
      <div
        role="tablist"
        aria-label="Authentication mode"
        className="grid grid-cols-2 rounded-xl border border-[#E5DFD0] bg-[#F3EFE6] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signin'}
          onClick={() => switchMode('signin')}
          className={cn(
            'rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm',
            mode === 'signin'
              ? 'bg-[#0B1F4B] text-[#FAF9F5] shadow-xs dark:bg-[#DFBD69] dark:text-[#061129]'
              : 'text-[#475569] hover:text-[#0B1F4B]',
          )}
        >
          Sign In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signup'}
          onClick={() => switchMode('signup')}
          className={cn(
            'rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm',
            mode === 'signup'
              ? 'bg-[#0B1F4B] text-[#FAF9F5] shadow-xs dark:bg-[#DFBD69] dark:text-[#061129]'
              : 'text-[#475569] hover:text-[#0B1F4B]',
          )}
        >
          Create Account
        </button>
      </div>

      {/* Continue with Google */}
      <Button
        type="button"
        size="lg"
        variant="outline"
        disabled={googleBusy || submitting}
        className="w-full gap-2.5 border-[#D9D1BF] bg-white font-semibold text-[#0B1F4B] hover:bg-[#FAF9F5] dark:bg-white dark:text-[#061129] dark:border-white/80 dark:hover:bg-slate-100"
        onClick={() => void handleGoogleSignIn()}
      >
        <GoogleIcon className="h-4 w-4 shrink-0" />
        <span>
          {googleBusy
            ? 'Opening Google...'
            : roleLabel
              ? `Continue with Google`
              : 'Continue with Google'}
        </span>
      </Button>

      {/* Clean OR Divider */}
      <div className="relative flex items-center py-0.5">
        <div className="flex-1 border-t border-[#E5DFD0]" />
        <span className="px-3 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
          or with email
        </span>
        <div className="flex-1 border-t border-[#E5DFD0]" />
      </div>

      {displayError && (
        <p
          role="alert"
          className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs leading-relaxed text-[#991B1B]"
        >
          {displayError}
        </p>
      )}

      {resetMessage && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs leading-relaxed text-[#166534]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{resetMessage}</span>
        </p>
      )}

      {/* Email / Password Form */}
      <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
        {mode === 'signup' && (
          <div>
            <Label htmlFor="auth-full-name">Full Name *</Label>
            <Input
              id="auth-full-name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
            />
          </div>
        )}

        <div>
          <Label htmlFor="auth-email">Email Address *</Label>
          <Input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <Label htmlFor="auth-password" className="mb-0">
              Password *
            </Label>
            {mode === 'signin' && (
              <button
                type="button"
                onClick={() => void handleForgotPassword()}
                className="text-[11px] font-medium text-[#1D4F91] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            )}
          </div>
          <div className="relative">
            <Input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={
                mode === 'signup' ? 'new-password' : 'current-password'
              }
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                mode === 'signup' ? 'Minimum 6 characters' : 'Enter password'
              }
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1F4B] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {mode === 'signup' && (
          <div>
            <Label htmlFor="auth-confirm-password">Confirm Password *</Label>
            <div className="relative">
              <Input
                id="auth-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1F4B] cursor-pointer"
              >
                {showConfirm ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          variant="primary"
          disabled={submitting || googleBusy}
          className="mt-2 w-full"
        >
          <Mail className="h-4 w-4" />
          <span>
            {submitting
              ? mode === 'signup'
                ? 'Creating Account...'
                : 'Signing In...'
              : mode === 'signup'
                ? 'Create Account'
                : 'Sign In with Email'}
          </span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
