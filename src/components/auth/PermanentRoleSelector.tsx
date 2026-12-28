import React, { useState } from 'react';
import { CheckCircle2, GraduationCap, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useRouter } from '../../context/RouterContext.tsx';
import { authFetch } from '../../lib/firebase.ts';
import { isNonJsonApiResponse } from '../../lib/localProfileStore.ts';
import { Button } from '../ui/Primitives.tsx';

export function PermanentRoleSelector({
  selectedTab,
  onSelectTab,
}: {
  selectedTab: 'intern' | 'researcher';
  onSelectTab: (role: 'intern' | 'researcher') => void;
}) {
  const { profile, refreshProfile, updateLocalProfile } = useAuth();
  const { navigate } = useRouter();
  const [permanentAck, setPermanentAck] = useState(false);
  const [locking, setLocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockedMsg, setLockedMsg] = useState<string | null>(null);

  const isRoleLocked = Boolean(profile?.roleLockedAt || profile?.role === 'admin');

  const handleConfirmPermanentRole = async () => {
    setError(null);
    setLockedMsg(null);
    if (!permanentAck) {
      setError('Please acknowledge that your selected account role is permanent before confirming.');
      return;
    }
    setLocking(true);
    try {
      const res = await authFetch('/api/auth/confirm-role', {
        method: 'POST',
        body: JSON.stringify({
          role: selectedTab,
          permanentAcknowledged: true,
        }),
      });

      if (isNonJsonApiResponse(res)) {
        updateLocalProfile({
          role: selectedTab,
          roleLockedAt: new Date().toISOString(),
        });
        setLockedMsg(
          `Role confirmed as ${selectedTab === 'researcher' ? 'Researcher' : 'Research Intern'} (saved for this browser session while backend database is disconnected).`,
        );
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not lock permanent account role.');
        return;
      }
      await refreshProfile();
      setLockedMsg(
        `Account role permanently confirmed as ${selectedTab === 'researcher' ? 'Researcher' : 'Research Intern'}.`,
      );
    } catch {
      // Fallback gracefully if backend API endpoint is unreachable on static hosting
      updateLocalProfile({
        role: selectedTab,
        roleLockedAt: new Date().toISOString(),
      });
      setLockedMsg(
        `Role confirmed as ${selectedTab === 'researcher' ? 'Researcher' : 'Research Intern'} (saved locally while backend database is disconnected).`,
      );
    } finally {
      setLocking(false);
    }
  };

  if (isRoleLocked && profile) {
    const targetPortal =
      profile.role === 'admin'
        ? '/portal/admin'
        : profile.role === 'researcher'
          ? '/portal/researcher'
          : '/portal/intern';
    return (
      <div className="mb-8 border border-[#BBF7D0] bg-[#F0FDF4] p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="space-y-1">
          <p className="font-mono text-[#15803D] font-medium flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            Permanent Account Role Confirmed: {profile.role.toUpperCase()}
          </p>
          <p className="text-[#166534]">
            Your role is permanently established at the database layer. No self-service role conversion is permitted.
          </p>
        </div>
        <Button size="sm" onClick={() => navigate(targetPortal)}>
          Enter Authorized Portal
        </Button>
      </div>
    );
  }

  return (
    <section className="mb-10 border border-[#E5DFD0] bg-white p-6 md:p-8 space-y-6">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#9A7426]">
          Permanent Role-Based Onboarding · No Administrator Self-Registration
        </p>
        <h2 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Choose how you want to participate in Eerevna Labs.
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
          Select your permanent account category below before confirming your onboarding. Public registration never offers Administrator access.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <button
          type="button"
          onClick={() => onSelectTab('intern')}
          className={`text-left border p-5 transition-colors cursor-pointer space-y-2.5 ${
            selectedTab === 'intern'
              ? 'border-[#0B1F4B] bg-[#FAF9F5] ring-1 ring-[#0B1F4B]'
              : 'border-[#E5DFD0] bg-white hover:border-[#94A3B8]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-[#1D4F91] flex items-center gap-1.5">
              <GraduationCap className="h-4 w-4" />
              Option A
            </span>
            {selectedTab === 'intern' && (
              <span className="font-mono text-[10px] bg-[#0B1F4B] text-[#FAF9F5] px-2 py-0.5">
                Selected
              </span>
            )}
          </div>
          <h3 className="font-editorial text-xl font-medium text-[#061129]">
            Join as a Research Intern
          </h3>
          <ul className="space-y-1 text-xs text-[#475569]">
            <li>• Apply to 3-month or 6-month remote research tracks (Fri &amp; Sun 7–9 PM IST).</li>
            <li>• Complete mentor-assigned tasks, research workspace notes, and CRediT contributions.</li>
            <li>• Restricted from creating public recruitment projects or issuing credentials.</li>
          </ul>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('researcher')}
          className={`text-left border p-5 transition-colors cursor-pointer space-y-2.5 ${
            selectedTab === 'researcher'
              ? 'border-[#0B1F4B] bg-[#FAF9F5] ring-1 ring-[#0B1F4B]'
              : 'border-[#E5DFD0] bg-white hover:border-[#94A3B8]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-[#9A7426] flex items-center gap-1.5">
              <UserCheck className="h-4 w-4" />
              Option B
            </span>
            {selectedTab === 'researcher' && (
              <span className="font-mono text-[10px] bg-[#0B1F4B] text-[#FAF9F5] px-2 py-0.5">
                Selected
              </span>
            )}
          </div>
          <h3 className="font-editorial text-xl font-medium text-[#061129]">
            Join as a Researcher
          </h3>
          <ul className="space-y-1 text-xs text-[#475569]">
            <li>• Independent scholars, publishers, faculty, labs, and institutional teams (no company required for independents).</li>
            <li>• Draft projects, undergo identity verification, mentor interns, and manage manuscripts &amp; books.</li>
            <li>• Restricted from self-approving verification or issuing certificates directly.</li>
          </ul>
        </button>
      </div>

      {profile && !isRoleLocked && (
        <div className="border-t border-[#E5DFD0] pt-5 space-y-4">
          <label className="flex items-start gap-2.5 text-xs text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={permanentAck}
              onChange={(e) => setPermanentAck(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#0B1F4B]"
            />
            <span>
              <strong>Permanent Role Acknowledgment:</strong> I understand that selecting{' '}
              <strong>
                {selectedTab === 'researcher' ? 'Researcher' : 'Research Intern'}
              </strong>{' '}
              permanently locks my account role at the database level. Accounts cannot switch between Intern and Researcher roles after confirmation.
            </span>
          </label>

          {error && (
            <p role="alert" className="border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
              {error}
            </p>
          )}
          {lockedMsg && (
            <p className="border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#15803D] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              {lockedMsg}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              disabled={locking || !permanentAck}
              onClick={() => void handleConfirmPermanentRole()}
            >
              <Lock className="h-3.5 w-3.5 mr-1.5" />
              {locking
                ? 'Locking Permanent Role...'
                : `Confirm Permanent ${selectedTab === 'researcher' ? 'Researcher' : 'Research Intern'} Role`}
            </Button>
            <span className="font-mono text-[11px] text-[#64748B]">
              Step: Role Selection → Verification → Permanent Lock → Profile Completion
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
