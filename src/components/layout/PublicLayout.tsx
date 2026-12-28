import React, { useState } from 'react';
import { Menu, X, Lock } from 'lucide-react';
import { AppLink, useRouter } from '../../context/RouterContext.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import { ThemeToggle } from '../ui/ThemeToggle.tsx';
import { BRAND_ASSETS } from '../../lib/assets.ts';
import { cn } from '../../lib/utils.ts';

const PRIMARY_NAV = [
  { label: 'Explore', to: '/explore' },
  { label: 'Internships', to: '/internships' },
  { label: 'Library', to: '/library' },
  { label: 'Researchers', to: '/researchers' },
  { label: 'Verify', to: '/verify' },
];

const DIRECTORY_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Explore Research', to: '/explore' },
  { label: 'Research Internships', to: '/internships' },
  { label: 'Research Library', to: '/library' },
  { label: 'Publications', to: '/publications' },
  { label: 'Books', to: '/books' },
  { label: 'Researchers', to: '/researchers' },
  { label: 'Hall of Excellence', to: '/hall-of-excellence' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
  { label: 'Verify Credentials', to: '/verify' },
  { label: 'Sign In & Apply', to: '/auth' },
];

type PolicyKey = 'integrity' | 'privacy' | 'consent' | 'terms' | null;

const POLICY_COPY: Record<
  Exclude<PolicyKey, null>,
  { title: string; body: string }
> = {
  integrity: {
    title: 'Research Integrity & Attribution Charter',
    body: 'Eerevna Labs prohibits fabricated findings, dummy listings, unverified institutional claims, ghost authorship, and undisclosed data manipulation. Every published record is backed by verified review.',
  },
  privacy: {
    title: 'Data & Applicant Privacy Policy',
    body: 'Account credentials are verified via Firebase Authentication and synced strictly for role-based portal governance and application tracking. Applicant portfolios and personal notes are accessible only to authorized reviewers and never sold or redistributed.',
  },
  consent: {
    title: 'Intern Recognition & Consent Policy',
    body: 'Research interns and fellows are never showcased publicly on the Homepage or Hall of Excellence without explicit, revocable opt-in consent configured directly inside their Intern Portal.',
  },
  terms: {
    title: 'Academic Collaboration Terms',
    body: 'Participation in Eerevna Labs research projects, book development tracks, and live colloquia requires adherence to transparent citation ethics, respectful peer critique, and verifiable milestone documentation.',
  },
};

export function PublicLayout({
  children,
  darkHeader = false,
}: {
  children: React.ReactNode;
  darkHeader?: boolean;
}) {
  const { pathname } = useRouter();
  const { profile } = useAuth();
  const { isDark } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyKey>(null);

  // Header only turns dark when user selects Dark theme (or caller explicitly forces it)
  const useDarkChrome = isDark || darkHeader;

  const portalPath =
    profile?.role === 'admin'
      ? '/portal/admin'
      : profile?.role === 'researcher'
        ? '/portal/researcher'
        : '/portal/intern';

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F5] text-[#0A1633] transition-colors duration-200 dark:bg-[#061129] dark:text-[#F4F1EA]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#0B1F4B] focus:px-4 focus:py-2 focus:text-xs focus:text-[#FAF9F5]"
      >
        Skip to main content
      </a>
      {/* Executive Sapphire & Ivory 3-Zone Top Bar */}
      <header
        className={cn(
          'sticky top-0 z-40 border-b backdrop-blur-xl transition-colors duration-200',
          useDarkChrome
            ? 'border-[#DFBD69]/20 bg-[#061129]/92 text-[#FAF9F5]'
            : 'border-[#E5DFD0] bg-[#FAF9F5]/94 text-[#0B1F4B]',
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-2 px-4 sm:h-18 sm:gap-4 sm:px-6">
          {/* Zone 1: Official Final Logo + Wordmark */}
          <AppLink
            to="/"
            className="flex min-w-0 items-center gap-2 sm:gap-3 whitespace-nowrap shrink-0 group"
          >
            <img
              src={BRAND_ASSETS.logo}
              alt="Eerevna Labs"
              className="h-8 w-8 object-contain sm:h-10 sm:w-10"
            />
            <div className="flex flex-col leading-none">
              <span className="font-editorial text-base font-semibold tracking-tight sm:text-lg">
                Eerevna Labs
              </span>
              <span
                className={cn(
                  'mt-0.5 hidden font-mono text-[9px] uppercase tracking-[0.22em] sm:block',
                  useDarkChrome ? 'text-[#DFBD69]' : 'text-[#9A7426]',
                )}
              >
                eerevna.world
              </span>
            </div>
          </AppLink>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-1.5 lg:flex"
          >
            {PRIMARY_NAV.map((item) => {
              const active = pathname === item.to;
              return (
                <AppLink
                  key={item.to}
                  to={item.to}
                  ariaCurrent={active ? 'page' : undefined}
                  className={cn(
                    'rounded-xl px-3.5 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors',
                    active
                      ? useDarkChrome
                        ? 'bg-[#DFBD69]/15 text-[#DFBD69] ring-1 ring-[#DFBD69]/30'
                        : 'bg-[#0B1F4B] text-[#FAF9F5]'
                      : useDarkChrome
                        ? 'text-slate-300 hover:bg-white/[0.06] hover:text-[#FAF9F5]'
                        : 'text-[#334155] hover:bg-[#EFEAE0] hover:text-[#0B1F4B]',
                  )}
                >
                  {item.label}
                </AppLink>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + Primary Action + Directory Drawer Trigger */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeToggle showLabel />
            <AppLink
              to={profile ? portalPath : '/auth'}
              className={cn(
                'inline-flex h-9 items-center rounded-xl px-3 text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors sm:px-4 sm:text-xs',
                useDarkChrome
                  ? 'bg-gradient-to-r from-[#E6C776] via-[#D4AE54] to-[#B98D32] text-[#061129] text-btn-on-gold shadow-sm hover:brightness-105'
                  : 'bg-[#0B1F4B] text-[#FAF9F5] shadow-sm hover:bg-[#132E6B]',
              )}
            >
              {profile ? (
                <span>Portal</span>
              ) : (
                <>
                  <span className="sm:hidden">Sign In</span>
                  <span className="hidden sm:inline">Sign In / Apply</span>
                </>
              )}
            </AppLink>
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label="Toggle full navigation menu"
              aria-expanded={drawerOpen}
              className={cn(
                'inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer',
                useDarkChrome
                  ? 'border-[#DFBD69]/30 text-[#FAF9F5] hover:bg-[#DFBD69]/10'
                  : 'border-[#D9D1BF] text-[#0B1F4B] hover:bg-[#F3EFE6]',
              )}
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Full 12-Page Directory Drawer (Scrollable on Mobile) */}
        {drawerOpen && (
          <div
            className={cn(
              'max-h-[calc(100dvh-4rem)] overflow-y-auto border-t px-4 py-6 sm:px-6 sm:py-8',
              useDarkChrome
                ? 'border-[#1B3A75] bg-[#08183A] text-[#FAF9F5]'
                : 'border-[#E5DFD0] bg-[#FAF9F5] text-[#061129]',
            )}
          >
            <div className="mx-auto grid max-w-[1280px] gap-8 md:grid-cols-3">
              <div>
                <p className="font-mono text-xs text-[#C9A24B]">
                  Research Discovery
                </p>
                <ul className="mt-3 space-y-2.5 text-sm">
                  {DIRECTORY_LINKS.slice(0, 6).map((item) => (
                    <li key={item.to}>
                      <AppLink
                        to={item.to}
                        onClick={() => setDrawerOpen(false)}
                        className="hover:text-[#1D4F91] transition-colors"
                      >
                        {item.label}
                      </AppLink>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-mono text-xs text-[#C9A24B]">
                  Community & Verification
                </p>
                <ul className="mt-3 space-y-2.5 text-sm">
                  {DIRECTORY_LINKS.slice(6).map((item) => (
                    <li key={item.to}>
                      <AppLink
                        to={item.to}
                        onClick={() => setDrawerOpen(false)}
                        className="hover:text-[#1D4F91] transition-colors"
                      >
                        {item.label}
                      </AppLink>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col justify-between border-t pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-8 border-[#234582]/30">
                <div>
                  <p className="font-mono text-xs text-[#1D4F91]">
                    Protected Portals
                  </p>
                  <p className="mt-2 text-xs leading-relaxed opacity-80">
                    Role-authenticated workspaces for research interns, verified
                    researchers, and platform administrators.
                  </p>
                  <div className="mt-4 flex flex-col gap-2 text-sm">
                    {(!profile || profile.role === 'intern') && (
                      <AppLink
                        to="/portal/intern"
                        onClick={() => setDrawerOpen(false)}
                        className="hover:text-[#1D4F91]"
                      >
                        Intern Portal
                      </AppLink>
                    )}
                    {(!profile || profile.role === 'researcher') && (
                      <AppLink
                        to="/portal/researcher"
                        onClick={() => setDrawerOpen(false)}
                        className="hover:text-[#1D4F91]"
                      >
                        Researcher Portal
                      </AppLink>
                    )}
                    {(!profile || profile.role === 'admin') && (
                      <AppLink
                        to="/portal/admin"
                        onClick={() => setDrawerOpen(false)}
                        className="hover:text-[#1D4F91]"
                      >
                        Administrator Portal
                      </AppLink>
                    )}
                  </div>
                </div>
                <div className="mt-6">
                  <AppLink
                    to="/staff/login"
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex items-center gap-2 text-xs font-medium opacity-80 hover:opacity-100"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Staff Access (Administrator MFA)
                  </AppLink>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">{children}</main>

      {/* Institutional Royal Sapphire Footer with Official Logo */}
      <footer className="border-t border-[#DFBD69]/25 bg-[#061129] text-slate-300">
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16">
          <div className="grid gap-8 sm:gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={BRAND_ASSETS.logo}
                  alt="Eerevna Labs"
                  className="h-12 w-12 object-contain"
                />
                <div>
                  <p className="font-editorial text-xl font-semibold text-[#FAF9F5]">
                    Eerevna Labs
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#DFBD69]">
                    eerevna.world
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm text-[#E5DFD0]">
                Research Without Boundaries. Innovation Without Limits.
              </p>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-400">
                An independent scientific collaboration platform connecting
                researchers, organizations, academic publishers, and research
                fellows through transparent, verifiable scholarship.
              </p>
            </div>

            <div className="md:col-span-2">
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#DFBD69]">
                Research
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <AppLink to="/explore" className="hover:text-[#FAF9F5] transition-colors">
                    Explore Research
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/internships" className="hover:text-[#FAF9F5] transition-colors">
                    Internships
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/library" className="hover:text-[#FAF9F5] transition-colors">
                    Research Library
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/publications" className="hover:text-[#FAF9F5] transition-colors">
                    Publications
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/books" className="hover:text-[#FAF9F5] transition-colors">
                    Books
                  </AppLink>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#DFBD69]">
                Institution
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <AppLink to="/researchers" className="hover:text-[#FAF9F5] transition-colors">
                    Verified Researchers
                  </AppLink>
                </li>
                <li>
                  <AppLink
                    to="/hall-of-excellence"
                    className="hover:text-[#FAF9F5] transition-colors"
                  >
                    Hall of Excellence
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/verify" className="hover:text-[#FAF9F5] transition-colors">
                    Verify Credentials
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/about" className="hover:text-[#FAF9F5] transition-colors">
                    About Eerevna Labs
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/contact" className="hover:text-[#FAF9F5] transition-colors">
                    Contact & Partnerships
                  </AppLink>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#DFBD69]">
                Governance & Policies
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('integrity')}
                    className="text-left hover:text-[#FAF9F5] transition-colors cursor-pointer"
                  >
                    Research Integrity Charter
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('privacy')}
                    className="text-left hover:text-[#FAF9F5] transition-colors cursor-pointer"
                  >
                    Privacy & Data Stewardship
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('consent')}
                    className="text-left hover:text-[#FAF9F5] transition-colors cursor-pointer"
                  >
                    Intern Consent & Attribution
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('terms')}
                    className="text-left hover:text-[#FAF9F5] transition-colors cursor-pointer"
                  >
                    Collaboration Terms
                  </button>
                </li>
              </ul>

              <div className="mt-6 border-t border-[#DFBD69]/15 pt-4">
                <AppLink
                  to="/staff/login"
                  className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-[#DFBD69] transition-colors"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Staff Access (Administrator MFA Login)
                </AppLink>
              </div>
            </div>
          </div>

          <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#DFBD69]/15 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Eerevna Labs · eerevna.world. All rights reserved.</p>
            <p>
              Independent Research Platform · Transparent Verification Standards
            </p>
          </div>
        </div>
      </footer>

      {/* Policy Detail Modal */}
      {activePolicy && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="policy-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061129]/80 p-4 backdrop-blur-sm"
          onClick={() => setActivePolicy(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#E5DFD0] bg-[#FAF9F5] p-8 text-[#0A1633] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#9A7426]">
              Eerevna Governance Policy
            </p>
            <h3
              id="policy-modal-title"
              className="mt-2 font-editorial text-2xl font-semibold text-[#0B1F4B]"
            >
              {POLICY_COPY[activePolicy].title}
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-[#475569]">
              {POLICY_COPY[activePolicy].body}
            </p>
            <div className="mt-8 flex justify-end">
              <button
                type="button"
                onClick={() => setActivePolicy(null)}
                className="rounded-xl bg-[#0B1F4B] px-5 py-2.5 text-xs font-semibold text-[#FAF9F5] hover:bg-[#132E6B] cursor-pointer"
              >
                Close Policy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
