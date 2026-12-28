import React, { useState } from 'react';
import {
  ArrowLeft,
  Lock,
  LogOut,
  Menu,
  ShieldCheck,
  UserCheck,
  GraduationCap,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useStaffAuth } from '../../context/StaffAuthContext.tsx';
import { AppLink, useRouter } from '../../context/RouterContext.tsx';
import { Button } from '../ui/Primitives.tsx';
import { ThemeToggle } from '../ui/ThemeToggle.tsx';
import { AuthCard } from '../auth/AuthCard.tsx';
import { AuthLoadingCard } from '../ui/AuthLoadingCard.tsx';
import { ErrorBoundary } from '../ui/ErrorBoundary.tsx';
import { BRAND_ASSETS } from '../../lib/assets.ts';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdminOnlyPortal =
    allowedRoles.length === 1 && allowedRoles[0] === 'admin';

  // Admin Portal strictly enforces dedicated Staff MFA Session (/staff/login)
  if (isAdminOnlyPortal) {
    if (!isStaffMfaAuthenticated || !staffAdmin) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F5] p-4 sm:p-6 text-[#0A1633] dark:bg-[#061129] dark:text-[#FAF9F5]">
          <div className="w-full max-w-md rounded-2xl border border-[#E5DFD0] bg-white p-7 sm:p-8 shadow-sm dark:border-[#1B3A75] dark:bg-[#0B1F4B]">
            <div className="mb-5 flex items-center gap-3">
              <img
                src={BRAND_ASSETS.logo}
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
              <ShieldCheck className="h-4 w-4" />
              MFA-Verified Staff Session Required
            </div>
            <h1 className="mt-3 font-editorial text-2xl font-semibold text-[#0B1F4B] dark:text-[#FAF9F5]">
              {portalName}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
              Administrator governance requires dedicated staff authentication
              with your authorized staff email, password, and 6-digit TOTP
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
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F5] p-4 sm:p-6 text-[#0A1633] dark:bg-[#061129] dark:text-[#FAF9F5]">
          <div className="w-full max-w-md rounded-2xl border border-[#E5DFD0] bg-white p-6 sm:p-8 shadow-sm dark:border-[#1B3A75] dark:bg-[#0B1F4B]">
            <div className="mb-5 flex items-center gap-3">
              <img
                src={BRAND_ASSETS.logo}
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
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F5] p-4 sm:p-6 text-[#0F172A] dark:bg-[#061129] dark:text-[#FAF9F5]">
          <div className="w-full max-w-lg rounded-2xl border border-[#E5DFD0] bg-white p-7 sm:p-8 shadow-sm dark:border-[#1B3A75] dark:bg-[#0B1F4B]">
            <p className="font-mono text-xs text-[#B45309] dark:text-[#DFBD69]">
              Role Authorization Boundary
            </p>
            <h1 className="mt-2 font-editorial text-2xl font-semibold text-[#061129] dark:text-[#FAF9F5]">
              Access Restricted to {portalRoleLabel}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
              You are currently signed in as{' '}
              <strong className="text-[#061129] dark:text-[#FAF9F5]">
                {profile.email}
              </strong>{' '}
              with permanent role <span className="font-mono">{profile.role}</span>.
              Each account is restricted strictly to its authorized workspace.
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

  const handleSignOut = () => {
    setMobileMenuOpen(false);
    if (isAdminOnlyPortal) {
      void signOutStaff().then(() => navigate('/staff/login'));
    } else {
      void signOutUser().then(() => navigate('/'));
    }
  };

  const renderSidebarContent = (isMobile = false) => (
    <>
      <div className="shrink-0 border-b border-[#1B3A75] px-5 py-4 flex items-center justify-between gap-2">
        <AppLink
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 min-w-0"
        >
          <img
            src={BRAND_ASSETS.logo}
            alt="Eerevna Labs"
            className="h-9 w-9 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <p className="truncate font-editorial text-base font-semibold text-[#FAF9F5] leading-tight">
              Eerevna Labs
            </p>
            <p className="truncate font-mono text-[10px] uppercase tracking-[0.16em] text-[#DFBD69]">
              {portalName}
            </p>
          </div>
        </AppLink>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close portal navigation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1B3A75] text-[#CBD5E1] hover:bg-[#0B1F4B] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        <nav aria-label={`${portalName} sections`} className="p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTabChange(item.id);
                  if (isMobile) setMobileMenuOpen(false);
                }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-all cursor-pointer',
                  isActive
                    ? 'bg-gradient-to-r from-[#173575] to-[#112A61] text-[#FAF9F5] shadow-xs ring-1 ring-[#DFBD69]/35'
                    : 'text-[#94A3B8] hover:bg-[#0B1F4B] hover:text-[#FAF9F5]',
                )}
              >
                <span
                  className={cn(
                    'shrink-0',
                    isActive ? 'text-[#DFBD69]' : 'text-[#64748B]',
                  )}
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Strict Single-Role Workspace Indicator */}
        <div className="mt-3 border-t border-[#1B3A75] px-3 py-4">
          <p className="px-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#64748B]">
            Authorized Workspace
          </p>
          <div className="mt-2 space-y-1 text-xs">
            {activeIdentity.role === 'intern' && (
              <AppLink
                to="/portal/intern"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-3 py-2 transition-colors',
                  pathname === '/portal/intern'
                    ? 'bg-[#0B1F4B] text-[#DFBD69] font-medium'
                    : 'text-[#94A3B8] hover:text-[#FAF9F5]',
                )}
              >
                <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Intern Portal (Locked)</span>
              </AppLink>
            )}
            {activeIdentity.role === 'researcher' && (
              <AppLink
                to="/portal/researcher"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-3 py-2 transition-colors',
                  pathname === '/portal/researcher'
                    ? 'bg-[#0B1F4B] text-[#DFBD69] font-medium'
                    : 'text-[#94A3B8] hover:text-[#FAF9F5]',
                )}
              >
                <UserCheck className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Researcher Portal (Locked)</span>
              </AppLink>
            )}
            {activeIdentity.role === 'admin' && isStaffMfaAuthenticated && (
              <AppLink
                to="/portal/admin"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-3 py-2 transition-colors',
                  pathname === '/portal/admin'
                    ? 'bg-[#0B1F4B] text-[#DFBD69] font-medium'
                    : 'text-[#94A3B8] hover:text-[#FAF9F5]',
                )}
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Administrator Command Centre</span>
              </AppLink>
            )}
          </div>
        </div>
      </div>

      <div className="shrink-0 border-t border-[#1B3A75] p-4 space-y-3 bg-[#050E22]">
        <div className="px-2">
          <p className="truncate text-xs font-semibold text-[#FAF9F5]">
            {activeIdentity.fullName}
          </p>
          <p className="truncate font-mono text-[11px] text-[#94A3B8]">
            {activeIdentity.email}
          </p>
          {isAdminOnlyPortal && (
            <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#064E3B]/50 px-2 py-0.5 font-mono text-[10px] text-[#34D399]">
              <ShieldCheck className="h-3 w-3" />
              MFA Verified Staff
            </p>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 px-2 pt-1 text-xs">
          <AppLink
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-[#FAF9F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Public Site
          </AppLink>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-[#FCA5A5] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </>
  );

  return (
    <ErrorBoundary scopeLabel={portalName}>
      <div className="flex min-h-screen bg-[#FAF9F5] text-[#0F172A] transition-colors duration-200 dark:bg-[#061129] dark:text-[#F4F1EA]">
        {/* Fixed Left Sidebar (268px on desktop) */}
        <aside className="hidden sticky top-0 h-screen w-[268px] shrink-0 flex-col justify-between border-r border-[#1B3A75] bg-[#061129] text-[#CBD5E1] lg:flex">
          {renderSidebarContent(false)}
        </aside>

        {/* Mobile Slide-Over Portal Drawer */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={`${portalName} navigation`}
          >
            <div
              className="fixed inset-0 bg-[#061129]/65 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-[285px] max-w-[85vw] flex-col justify-between border-r border-[#1B3A75] bg-[#061129] text-[#CBD5E1] shadow-2xl">
              {renderSidebarContent(true)}
            </aside>
          </div>
        )}

        {/* Main Workspace Viewport */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-[#E5DFD0] bg-white/95 backdrop-blur-md px-3 sm:gap-4 sm:px-6 dark:border-[#1B3A75] dark:bg-[#08183A]/95">
            <div className="flex items-center gap-2.5 text-sm min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open portal navigation menu"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D9D1BF] text-[#0B1F4B] hover:bg-[#F3EFE6] cursor-pointer lg:hidden dark:border-[#1B3A75] dark:text-[#FAF9F5] dark:hover:bg-[#0B1F4B]"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span className="hidden font-editorial font-semibold text-[#0B1F4B] whitespace-nowrap sm:inline dark:text-[#FAF9F5]">
                {portalName}
              </span>
              <span className="hidden text-[#CBD5E1] sm:inline dark:text-[#334155]">
                /
              </span>
              <span className="truncate font-medium text-[#0B1F4B] sm:font-normal sm:text-[#475569] dark:text-[#E2E8F0] dark:sm:text-[#94A3B8]">
                {activeNav?.label || 'Workspace'}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <ThemeToggle />
              {headerAction}
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D9D1BF] px-2.5 text-xs font-semibold text-[#475569] hover:border-[#0B1F4B] hover:text-[#0B1F4B] cursor-pointer lg:hidden dark:border-[#1B3A75] dark:text-[#CBD5E1] dark:hover:text-[#FAF9F5]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </header>

          {/* Mobile Quick Pill Tab Bar */}
          <div className="flex overflow-x-auto border-b border-[#E5DFD0] bg-[#F6F3EC] px-3 py-2.5 gap-2 lg:hidden dark:border-[#1B3A75] dark:bg-[#061129]">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer',
                    isActive
                      ? 'bg-[#0B1F4B] text-[#FAF9F5] shadow-xs dark:bg-[#DFBD69] dark:text-[#061129]'
                      : 'border border-[#E5DFD0] bg-white text-[#475569] hover:text-[#0B1F4B] dark:border-[#1B3A75] dark:bg-[#0B1F4B] dark:text-[#CBD5E1]',
                  )}
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <main className="portal-workspace flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
            <div className="mx-auto max-w-[1180px] min-w-0">{children}</div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
