import React, { useState } from 'react';
import { Menu, X, Lock } from 'lucide-react';
import { AppLink, useRouter } from '../../context/RouterContext.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyKey>(null);

  const portalPath =
    profile?.role === 'admin'
      ? '/portal/admin'
      : profile?.role === 'researcher'
        ? '/portal/researcher'
        : '/portal/intern';

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#090D1A]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#070B19] focus:px-4 focus:py-2 focus:text-xs focus:text-[#F8FAFC]"
      >
        Skip to main content
      </a>
      {/* Sleek Glassmorphic 3-Zone Top Bar */}
      <header
        className={cn(
          'sticky top-0 z-40 border-b backdrop-blur-xl transition-colors',
          darkHeader
            ? 'border-white/10 bg-[#050816]/80 text-[#F8FAFC]'
            : 'border-slate-200/80 bg-[#F8FAFC]/85 text-[#050816]',
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-6">
          {/* Zone 1: Brand Wordmark with Geometric Prism Mark */}
          <AppLink
            to="/"
            className="flex items-center gap-2.5 font-editorial text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-emerald-400 text-xs font-extrabold text-[#050816] shadow-sm shadow-cyan-500/30"
            >
              E
            </span>
            <span>Eerevna Labs</span>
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
                    'rounded-xl px-3.5 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all',
                    active
                      ? darkHeader
                        ? 'bg-white/10 text-[#22D3EE]'
                        : 'bg-slate-900 text-white'
                      : darkHeader
                        ? 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                        : 'text-slate-600 hover:bg-slate-200/70 hover:text-[#050816]',
                  )}
                >
                  {item.label}
                </AppLink>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile/Directory Drawer Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <AppLink
              to={profile ? portalPath : '/auth'}
              className={cn(
                'inline-flex h-9 items-center rounded-xl px-4 text-xs font-bold whitespace-nowrap shrink-0 transition-all hover:-translate-y-0.5',
                darkHeader
                  ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#050816] shadow-md shadow-cyan-500/25 hover:brightness-105'
                  : 'bg-[#070B19] text-[#F8FAFC] shadow-sm hover:bg-[#111A36]',
              )}
            >
              {profile ? 'Open Portal' : 'Sign In / Apply'}
            </AppLink>
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label="Toggle full navigation menu"
              aria-expanded={drawerOpen}
              className={cn(
                'inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer',
                darkHeader
                  ? 'border-white/15 text-[#F8FAFC] hover:bg-white/10'
                  : 'border-slate-300 text-[#050816] hover:bg-slate-100',
              )}
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Full 12-Page Directory Drawer */}
        {drawerOpen && (
          <div
            className={cn(
              'border-t px-6 py-8',
              darkHeader
                ? 'border-[#1A2644] bg-[#080F21] text-[#FAF9F6]'
                : 'border-[#E2DFD7] bg-[#FAF9F6] text-[#060B18]',
            )}
          >
            <div className="mx-auto grid max-w-[1280px] gap-8 md:grid-cols-3">
              <div>
                <p className="font-mono text-xs text-[#7C6BA8]">
                  Research Discovery
                </p>
                <ul className="mt-3 space-y-2.5 text-sm">
                  {DIRECTORY_LINKS.slice(0, 6).map((item) => (
                    <li key={item.to}>
                      <AppLink
                        to={item.to}
                        onClick={() => setDrawerOpen(false)}
                        className="hover:text-[#0891B2] transition-colors"
                      >
                        {item.label}
                      </AppLink>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-mono text-xs text-[#7C6BA8]">
                  Community & Verification
                </p>
                <ul className="mt-3 space-y-2.5 text-sm">
                  {DIRECTORY_LINKS.slice(6).map((item) => (
                    <li key={item.to}>
                      <AppLink
                        to={item.to}
                        onClick={() => setDrawerOpen(false)}
                        className="hover:text-[#0891B2] transition-colors"
                      >
                        {item.label}
                      </AppLink>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col justify-between border-t pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-8 border-[#253559]/30">
                <div>
                  <p className="font-mono text-xs text-[#0891B2]">
                    Protected Portals
                  </p>
                  <p className="mt-2 text-xs leading-relaxed opacity-80">
                    Role-authenticated workspaces for research interns, verified
                    researchers, and platform administrators.
                  </p>
                  <div className="mt-4 flex flex-col gap-2 text-sm">
                    <AppLink
                      to="/portal/intern"
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-[#0891B2]"
                    >
                      Intern Portal
                    </AppLink>
                    <AppLink
                      to="/portal/researcher"
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-[#0891B2]"
                    >
                      Researcher Portal
                    </AppLink>
                    <AppLink
                      to="/portal/admin"
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-[#0891B2]"
                    >
                      Administrator Portal
                    </AppLink>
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

      {/* Institutional Midnight-Navy Footer with Policies & Separate Staff Login */}
      <footer className="border-t border-[#1A2644] bg-[#060B18] text-[#CBD5E1]">
        <div className="mx-auto max-w-[1280px] px-6 py-16">
          <div className="grid gap-12 md:grid-cols-12">
            <div className="md:col-span-4">
              <p className="font-editorial text-xl font-medium text-[#FAF9F6]">
                Eerevna Labs
              </p>
              <p className="mt-2 text-sm text-[#94A3B8]">
                Research Without Boundaries. Innovation Without Limits.
              </p>
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-[#94A3B8]">
                An independent scientific collaboration platform connecting
                researchers, organizations, academic publishers, and research
                interns through transparent, verifiable scholarship.
              </p>
            </div>

            <div className="md:col-span-2">
              <h3 className="font-mono text-xs text-[#38BDF8]">Research</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <AppLink to="/explore" className="hover:text-[#FAF9F6]">
                    Explore Research
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/internships" className="hover:text-[#FAF9F6]">
                    Internships
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/library" className="hover:text-[#FAF9F6]">
                    Research Library
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/publications" className="hover:text-[#FAF9F6]">
                    Publications
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/books" className="hover:text-[#FAF9F6]">
                    Books
                  </AppLink>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="font-mono text-xs text-[#38BDF8]">Institution</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <AppLink to="/researchers" className="hover:text-[#FAF9F6]">
                    Verified Researchers
                  </AppLink>
                </li>
                <li>
                  <AppLink
                    to="/hall-of-excellence"
                    className="hover:text-[#FAF9F6]"
                  >
                    Hall of Excellence
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/verify" className="hover:text-[#FAF9F6]">
                    Verify Credentials
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/about" className="hover:text-[#FAF9F6]">
                    About Eerevna Labs
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/contact" className="hover:text-[#FAF9F6]">
                    Contact & Partnerships
                  </AppLink>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="font-mono text-xs text-[#38BDF8]">
                Governance & Policies
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('integrity')}
                    className="text-left hover:text-[#FAF9F6] cursor-pointer"
                  >
                    Research Integrity Charter
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('privacy')}
                    className="text-left hover:text-[#FAF9F6] cursor-pointer"
                  >
                    Privacy & Data Stewardship
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('consent')}
                    className="text-left hover:text-[#FAF9F6] cursor-pointer"
                  >
                    Intern Consent & Attribution
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('terms')}
                    className="text-left hover:text-[#FAF9F6] cursor-pointer"
                  >
                    Collaboration Terms
                  </button>
                </li>
              </ul>

              <div className="mt-6 border-t border-[#1A2644] pt-4">
                <AppLink
                  to="/staff/login"
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#94A3B8] hover:text-[#FAF9F6]"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Staff Access (Administrator MFA Login)
                </AppLink>
              </div>
            </div>
          </div>

          <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#1A2644] pt-6 text-xs text-[#64748B] sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Eerevna Labs. All rights reserved.</p>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B18]/75 p-4"
          onClick={() => setActivePolicy(null)}
        >
          <div
            className="w-full max-w-lg border border-[#E2DFD7] bg-[#FAF9F6] p-8 text-[#0F172A]"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-mono text-xs text-[#5B4B8A]">
              Eerevna Governance Policy
            </p>
            <h3
              id="policy-modal-title"
              className="mt-2 font-editorial text-2xl font-medium text-[#060B18]"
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
                className="bg-[#0C1427] px-5 py-2 text-xs font-medium text-[#FAF9F6] hover:bg-[#14203B] cursor-pointer"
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
