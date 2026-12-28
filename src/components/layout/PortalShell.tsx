import React from 'react';
import {
  ArrowLeft,
  Lock,
  LogOut,
  ShieldCheck,
  UserCheck,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useStaffAuth } from '../../context/StaffAuthContext.tsx';
import { AppLink, useRouter } from '../../context/RouterContext.tsx';
import { Button } from '../ui/Primitives.tsx';
import { ThemeToggle } from '../ui/ThemeToggle.tsx';
import { AuthCard } from '../auth/AuthCard.tsx';
import { AuthLoadingCard } from '../ui/AuthLoadingCard.tsx';
import { ErrorBoundary } from '../ui/ErrorBoundary.tsx';
import type { UserRole } from '../../types/research.ts';
import { cn } from '../../lib/utils.ts';

export interface PortalNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export function PortalShell({
  portalName,
  portalRoleLabel,
  allowedRoles,
  navItems,
  activeTab,
  onTabChange,
  headerAction,
  children,
}: {
  portalName: string;
  portalRoleLabel: string;
  allowedRoles: UserRole[];
  navItems: PortalNavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { profile, loading, verifying, signOutUser } = useAuth();
  const {
    staffAdmin,
    isAuthenticated: isStaffMfaAuthenticated,
    signOutStaff,
  } = useStaffAuth();
  const { pathname, navigate } = useRouter();

  const isAdminOnlyPortal =
    allowedRoles.length === 1 && allowedRoles[0] === 'admin';

  // Admin Portal strictly enforces dedicated Staff MFA Session (/staff-login)
  if (isAdminOnlyPortal) {
    if (!isStaffMfaAuthenticated || !staffAdmin) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F5] p-6 text-[#0A1633] dark:bg-[#061129] dark:text-[#FAF9F5]">
          <div className="w-full max-w-md rounded-2xl border border-[#E5DFD0] bg-white p-8 shadow-sm dark:border-[#1B3A75] dark:bg-[#0B1F4B]">
            <div className="flex items-center gap-2 font-mono text-xs text-[#9A7426] dark:text-[#DFBD69]">
              <ShieldCheck className="h-4 w-4" />
              MFA-Verified Staff Session Required
            </div>
            <h1 className="mt-3 font-editorial text-2xl font-semibold text-[#0B1F4B] dark:text-[#FAF9F5]">
              {portalName}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
              Administrator governance requires dedicated staff authentication
              with your authorized email, password, and 6-digit TOTP
              authenticator code.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Button
                variant="primary"
                className="w-full"
                onClick={() => navigate('/staff/login')}
              >
                Proceed to Staff MFA Sign-In
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => navigate('/')}
              >
                Return to Public Website
              </Button>
            </div>
          </div>
        </div>
      );
    }
  } else {
    if (loading || verifying) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F5] p-6 dark:bg-[#061129]">
          <AuthLoadingCard
            title="Verifying your Eerevna account..."
            subtitle="Please wait while we verify your session and authorized portal records."
          />
        </div>
      );
    }

    if (!profile) {
      const portalDefaultRole = allowedRoles.includes('researcher')
        ? 'researcher'
        : 'intern';
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F5] p-6 text-[#0A1633] dark:bg-[#061129] dark:text-[#FAF9F5]">
          <div className="w-full max-w-md rounded-2xl border border-[#E5DFD0] bg-white p-7 shadow-sm sm:p-8 dark:border-[#1B3A75] dark:bg-[#0B1F4B]">
            <div className="mb-5 flex items-center gap-3">
              <img
                src="/eerevna-logo.png"
                alt="Eerevna Labs"
                className="h-10 w-10 object-contain"
              />
              <div>
                <p className="font-editorial text-base font-semibold text-[#0B1F4B] dark:text-[#FAF9F5]">
                  Eerevna Labs
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9A7426] dark:text-[#DFBD69]">
                  eerevna.world
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs text-[#9A7426] dark:text-[#DFBD69]">
              <Lock className="h-3.5 w-3.5" />
              Protected Workspace
            </div>
            <h1 className="mt-2 font-editorial text-2xl font-semibold text-[#0B1F4B] dark:text-[#FAF9F5]">
              {portalName}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
              Sign in with Google or email to access the{' '}
              {portalName.toLowerCase()}.
            </p>
            <div className="mt-6">
              <AuthCard
                compact
                selectedRole={portalDefaultRole}
                roleLabel={portalRoleLabel}
              />
            </div>
            <div className="mt-4">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => navigate('/')}
              >
                Return to Public Website
              </Button>
            </div>
          </div>
        </div>
      );
    }

    if (!allowedRoles.includes(profile.role)) {
      const allowedPortalPath =
        profile.role === 'researcher' ? '/portal/researcher' : '/portal/intern';
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F5] p-6 text-[#0F172A]">
          <div className="w-full max-w-lg border border-[#E5DFD0] bg-white p-8">
            <p className="font-mono text-xs text-[#B45309]">
              Role Authorization Boundary
            </p>
            <h1 className="mt-2 font-editorial text-2xl font-medium text-[#061129]">
              Access Restricted to {portalRoleLabel}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              You are currently signed in as{' '}
              <strong className="text-[#061129]">{profile.email}</strong> with
              role <span className="font-mono">{profile.role}</span>. An
              administrator must grant elevated role permissions before entering
              the {portalName}.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button onClick={() => navigate(allowedPortalPath)}>
                Open Your Portal
              </Button>
              <Button variant="outline" onClick={() => navigate('/')}>
                Return to Public Site
              </Button>
            </div>
          </div>
        </div>
      );
    }
  }

  const activeIdentity = isAdminOnlyPortal
    ? {
        fullName: staffAdmin!.fullName,
        email: staffAdmin!.email,
        role: 'admin' as UserRole,
      }
    : {
        fullName: profile!.fullName,
        email: profile!.email,
        role: profile!.role,
      };

  const activeNav = navItems.find((n) => n.id === activeTab);

  return (
    <ErrorBoundary scopeLabel={portalName}>
      <div className="flex min-h-screen bg-[#FAF9F5] text-[#0F172A]">
        {/* Fixed Left Sidebar (260px on desktop) */}
        <aside className="hidden sticky top-0 h-screen w-[260px] shrink-0 flex-col justify-between border-r border-[#1B3A75] bg-[#061129] text-[#CBD5E1] lg:flex">
          <div className="shrink-0 border-b border-[#1B3A75] px-6 py-5">
            <AppLink
              to="/"
              className="font-editorial text-lg font-medium text-[#FAF9F5]"
            >
              Eerevna Labs
            </AppLink>
            <p className="mt-1 font-mono text-[11px] text-[#DFBD69]">
              {portalName}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto">
            <nav aria-label={`${portalName} sections`} className="p-3 space-y-0.5">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={cn(
                    'flex w-full items-center gap-3 px-3 py-2 text-left text-[13px] font-medium transition-colors cursor-pointer',
                    activeTab === item.id
                      ? 'bg-[#132E6B] text-[#FAF9F5]'
                      : 'text-[#94A3B8] hover:bg-[#0B1F4B] hover:text-[#FAF9F5]',
                  )}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </nav>

            {/* Strict Single-Role Workspace Indicator (No role-switching interface) */}
            <div className="mt-4 border-t border-[#1B3A75] px-3 py-4">
              <p className="px-3 font-mono text-[11px] text-[#64748B]">
                Authorized Workspace
              </p>
              <div className="mt-2 space-y-1 text-xs">
                {activeIdentity.role === 'intern' && (
                  <AppLink
                    to="/portal/intern"
                    className={cn(
                      'flex items-center gap-2.5 px-3 py-2 transition-colors',
                      pathname === '/portal/intern'
                        ? 'text-[#DFBD69] font-medium'
                        : 'text-[#94A3B8] hover:text-[#FAF9F5]',
                    )}
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    Intern Portal (Permanent Role)
                  </AppLink>
                )}
                {activeIdentity.role === 'researcher' && (
                  <AppLink
                    to="/portal/researcher"
                    className={cn(
                      'flex items-center gap-2.5 px-3 py-2 transition-colors',
                      pathname === '/portal/researcher'
                        ? 'text-[#DFBD69] font-medium'
                        : 'text-[#94A3B8] hover:text-[#FAF9F5]',
                    )}
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    Researcher Portal (Permanent Role)
                  </AppLink>
                )}
                {activeIdentity.role === 'admin' && isStaffMfaAuthenticated && (
                  <AppLink
                    to="/portal/admin"
                    className={cn(
                      'flex items-center gap-2.5 px-3 py-2 transition-colors',
                      pathname === '/portal/admin'
                        ? 'text-[#DFBD69] font-medium'
                        : 'text-[#94A3B8] hover:text-[#FAF9F5]',
                    )}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Administrator Command Centre
                  </AppLink>
                )}
              </div>
            </div>
          </div>

          <div className="shrink-0 border-t border-[#1B3A75] p-4 space-y-3">
            <div className="px-2">
              <p className="truncate text-xs font-medium text-[#FAF9F5]">
                {activeIdentity.fullName}
              </p>
              <p className="truncate font-mono text-[11px] text-[#64748B]">
                {activeIdentity.email}
              </p>
              {isAdminOnlyPortal && (
                <p className="mt-1 font-mono text-[10px] text-[#34D399]">
                  MFA Verified Staff Session
                </p>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 px-2 pt-1 text-xs">
              <AppLink
                to="/"
                className="inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-[#FAF9F5]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Public Site
              </AppLink>
              <button
                type="button"
                onClick={() => {
                  if (isAdminOnlyPortal) {
                    void signOutStaff().then(() => navigate('/staff/login'));
                  } else {
                    void signOutUser().then(() => navigate('/'));
                  }
                }}
                className="inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-[#FAF9F5] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace Viewport */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-[#E5DFD0] bg-white px-4 sm:gap-4 sm:px-6">
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-editorial font-medium text-[#061129] whitespace-nowrap">
                {portalName}
              </span>
              <span className="text-[#CBD5E1]">/</span>
              <span className="truncate text-[#475569]">
                {activeNav?.label || 'Workspace'}
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <ThemeToggle showLabel />
              {headerAction}
              <Button
                variant="outline"
                size="sm"
                className="lg:hidden"
                onClick={() => navigate('/')}
              >
                Public Site
              </Button>
            </div>
          </header>

          {/* Mobile Tab Bar */}
          <div className="flex overflow-x-auto border-b border-[#E5DFD0] bg-[#F3EFE6] px-4 py-2 gap-2 lg:hidden">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer',
                  activeTab === item.id
                    ? 'bg-[#0B1F4B] text-[#FAF9F5]'
                    : 'bg-white text-[#475569]',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-[1140px]">{children}</div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
