import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Calendar,
  BookOpen,
  Sparkles,
  Layers,
  Cpu,
} from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout.tsx';
import { ParticleLogoCanvas } from '../components/hero/ParticleLogoCanvas.tsx';
import { Tilt3DCard } from '../components/ui/Tilt3DCard.tsx';
import {
  Button,
  EditorialImage,
  EmptyState,
  SectionHeading,
  Skeleton,
} from '../components/ui/Primitives.tsx';
import {
  ResearchCard,
  ResearchDetailDrawer,
} from '../components/research/ResearchCard.tsx';
import { AppLink, useRouter } from '../context/RouterContext.tsx';
import { EDITORIAL_ASSETS } from '../lib/assets.ts';
import { safeFetchJson } from '../lib/utils.ts';
import {
  RESEARCH_DOMAINS,
  RESEARCH_STAGES,
  type LiveDiscussion,
  type PublicationOrBook,
  type ResearchProject,
} from '../types/research.ts';

interface VerifiedResearcherItem {
  id: number;
  fullName: string;
  affiliationNote: string | null;
  bio: string | null;
  domains: string[];
}

interface ConsentedInternItem {
  id: number;
  fullName: string;
  affiliationNote: string | null;
  bio: string | null;
  domains: string[];
  internDistinction: string | null;
}

const DOMAIN_DESCRIPTIONS: Record<string, string> = {
  AI: 'Interpretable reasoning, calibration benchmarks, evaluation protocols, and trustworthy machine intelligence.',
  'Digital Forensics':
    'Artifact provenance, chain-of-custody modeling, timeline reconstruction, and verifiable digital evidence systems.',
  Finance:
    'Systemic risk, quantitative econometrics, liquidity stress modeling, and open empirical market studies.',
  'Computer Science':
    'Distributed consensus, formal verification, systems architecture, and reproducible software engineering.',
  Engineering:
    'Physics-informed modeling, resilient infrastructure, control systems, and sustainable hardware diagnostics.',
  Interdisciplinary:
    'Policy-to-technology bridges, open science methodology, and cross-domain empirical synthesis.',
};

const DOMAIN_ACCENTS: Record<string, string> = {
  AI: 'from-cyan-400 to-blue-500',
  'Digital Forensics': 'from-emerald-400 to-teal-500',
  Finance: 'from-amber-400 to-orange-500',
  'Computer Science': 'from-sky-400 to-indigo-500',
  Engineering: 'from-teal-400 to-cyan-500',
  Interdisciplinary: 'from-rose-400 to-amber-500',
};

const STAGE_SUMMARIES: Record<string, string> = {
  Proposed: 'Problem statement, hypothesis, and scope locked in.',
  'Literature Review':
    'Deep synthesis of prior art, baseline datasets, and open gaps.',
  Experimentation:
    'Controlled protocol runs, instrumentation, and reproducible code.',
  Analysis:
    'Quantitative validation, sensitivity checks, and empirical proof.',
  'Manuscript Preparation':
    'Paper or monograph drafting with transparent contributor credit.',
  'Under Review':
    'Internal methodological audit and external peer review.',
  Completed:
    'Archived findings, open artifacts, and QR-verifiable credentials.',
};

const INTEGRITY_PRINCIPLES = [
  {
    index: '01',
    title: 'Zero Dummy Listings or Fake Proof',
    body: 'Every project, vacancy, researcher, and credential on Eerevna Labs is a real, verified record. Zero placeholder slots, zero fabricated profiles.',
  },
  {
    index: '02',
    title: 'Consent-First Intern Attribution',
    body: 'You own your public footprint. Hall of Excellence spotlights appear strictly when interns opt in—and can be revoked anytime.',
  },
  {
    index: '03',
    title: '7-Stage Open Traceability',
    body: 'Track every research sprint transparently from Proposal through Literature Review, Experimentation, Analysis, Manuscript, Review, and Archive.',
  },
  {
    index: '04',
    title: 'QR-Verifiable Receipts',
    body: 'Completed fellowships issue unique alphanumeric + QR codes that universities, labs, and recruiters can verify in seconds.',
  },
];

const MARQUEE_ITEMS = [
  'AI & Interpretability',
  'Digital Forensics',
  'Quantitative Finance',
  'Computer Science',
  'Systems Engineering',
  'Interdisciplinary Science',
  'Zero Dummy Listings',
  '7-Stage Research Pipeline',
  'QR-Verified Credentials',
  'Remote Fri & Sun Sessions',
];

export function HomePage() {
  const { navigate } = useRouter();
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [booksAndPubs, setBooksAndPubs] = useState<PublicationOrBook[]>([]);
  const [researchers, setResearchers] = useState<VerifiedResearcherItem[]>([]);
  const [interns, setInterns] = useState<ConsentedInternItem[]>([]);
  const [discussions, setDiscussions] = useState<LiveDiscussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] =
    useState<ResearchProject | null>(null);

  useEffect(() => {
    let active = true;
    async function loadHomepageData() {
      setLoading(true);
      const [projData, pubData, resData, intData, discData] = await Promise.all(
        [
          safeFetchJson<{ projects?: ResearchProject[] }>('/api/projects', {
            projects: [],
          }),
          safeFetchJson<{ items?: PublicationOrBook[] }>('/api/publications', {
            items: [],
          }),
          safeFetchJson<{ researchers?: VerifiedResearcherItem[] }>(
            '/api/researchers',
            { researchers: [] },
          ),
          safeFetchJson<{ interns?: ConsentedInternItem[] }>(
            '/api/interns/featured',
            { interns: [] },
          ),
          safeFetchJson<{ discussions?: LiveDiscussion[] }>(
            '/api/discussions',
            { discussions: [] },
          ),
        ],
      );
      if (!active) return;

      setProjects(projData.projects ?? []);
      setBooksAndPubs(pubData.items ?? []);
      setResearchers(resData.researchers ?? []);
      setInterns(intData.interns ?? []);
      setDiscussions(discData.discussions ?? []);
      setLoading(false);
    }
    loadHomepageData();
    return () => {
      active = false;
    };
  }, []);

  const featuredProjects = projects.slice(0, 6);
  const openInternships = projects
    .filter(
      (p) =>
        p.applicationStatus === 'Open' ||
        p.applicationStatus === 'Closing Soon',
    )
    .slice(0, 4);

  return (
    <PublicLayout darkHeader>
      {/* SECTION 1: Interactive 3D Deep Obsidian Hero */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#050816] text-[#F8FAFC] pattern-grid-dark">
        {/* Ambient radial light orbs for spatial 3D depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-cyan-500/20 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-emerald-400/15 blur-[120px]"
        />

        <div className="relative mx-auto grid max-w-[1280px] items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7"
          >
            <p className="font-mono text-xs font-medium uppercase tracking-[0.22em] text-[#22D3EE]">
              Eerevna Labs · Next-Gen Scientific Collaboration
            </p>
            <h1 className="mt-4 font-editorial text-4xl font-bold leading-[1.06] tracking-tight text-[#F8FAFC] sm:text-5xl lg:text-[3.75rem] [text-wrap:balance]">
              Research Without Boundaries. Innovation Without Limits.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300 md:text-lg">
              Skip the institutional gatekeeping. Connect with independent
              researchers, join structured 7-stage research sprints, co-author
              monographs, and earn QR-verifiable credentials—built for the new
              wave of builders and scientists.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Button
                type="button"
                variant="ivory"
                size="lg"
                className="bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#050816] border-0 font-bold hover:brightness-105 shadow-[0_12px_30px_-8px_rgba(34,211,238,0.55)]"
                onClick={() => navigate('/explore')}
              >
                Explore Research
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outlineDark"
                size="lg"
                onClick={() => navigate('/apply')}
              >
                Apply / Pitch Your Idea
                <ArrowUpRight className="h-4 w-4 text-cyan-300" />
              </Button>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-3 border-t border-white/10 pt-6 sm:max-w-lg">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 backdrop-blur-sm">
                <p className="font-editorial text-xl font-bold text-[#22D3EE]">
                  06
                </p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Core Domains
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 backdrop-blur-sm">
                <p className="font-editorial text-xl font-bold text-[#34D399]">
                  07
                </p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Stage Pipeline
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 backdrop-blur-sm">
                <p className="font-editorial text-xl font-bold text-[#F8FAFC]">
                  100%
                </p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Real Records
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Interactive 3D WebGL Sculpture Stage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="perspective-stage relative lg:col-span-5"
          >
            <Tilt3DCard
              dark
              maxTilt={6}
              className="p-3 border border-white/15 bg-[#090F24]/90 backdrop-blur-xl"
            >
              <ParticleLogoCanvas />
            </Tilt3DCard>

            {/* Floating 3D Glass Telemetry Chips */}
            <div className="animate-float-slow pointer-events-none absolute -top-4 -left-3 hidden items-center gap-2 rounded-xl border border-cyan-400/25 bg-[#0A1128]/90 px-3.5 py-2 text-xs text-cyan-200 shadow-xl backdrop-blur-md sm:flex">
              <Cpu className="h-3.5 w-3.5 text-cyan-400" />
              <span className="font-mono text-[11px]">Zero Dummy Data</span>
            </div>
            <div className="animate-float-delayed pointer-events-none absolute -bottom-4 -right-2 hidden items-center gap-2 rounded-xl border border-emerald-400/25 bg-[#0A1128]/90 px-3.5 py-2 text-xs text-emerald-200 shadow-xl backdrop-blur-md sm:flex">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span className="font-mono text-[11px]">QR-Verified Proof</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* KINETIC MARQUEE STRIP */}
      <div className="overflow-hidden border-b border-slate-200 bg-[#0A1024] py-3 text-xs font-mono uppercase tracking-[0.18em] text-slate-300">
        <div className="animate-marquee flex items-center gap-8">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <span key={`${item}-${i}`} className="flex items-center gap-8 whitespace-nowrap">
              <span className="hover:text-cyan-300 transition-colors">{item}</span>
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-cyan-400/70" />
            </span>
          ))}
        </div>
      </div>

      {/* SECTION 2: Active Research Projects */}
      <section className="mx-auto max-w-[1280px] px-6 py-20">
        <SectionHeading
          kicker="01. Live Research Catalog"
          title="Ongoing Research Projects"
          description="Real, administrator-verified research tracks across AI, Digital Forensics, Finance, Computer Science, Engineering, and Interdisciplinary science. Zero placeholder entries."
          action={
            <AppLink
              to="/explore"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#050816] hover:text-[#0891B2] transition-colors"
            >
              Search All Projects
              <ArrowRight className="h-4 w-4" />
            </AppLink>
          }
        />

        {loading ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
              >
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-7 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
        ) : featuredProjects.length === 0 ? (
          <div className="mt-10">
            <Tilt3DCard maxTilt={3}>
              <EmptyState
                kicker="Fresh Slate · Zero Dummy Listings"
                title="No research projects published yet"
                description="We keep it 100% real—no dummy projects or fake seats. Verified researchers can launch new tracks from the Researcher Portal, or you can pitch your own original research idea right now."
                action={
                  <div className="flex flex-wrap gap-3">
                    <Button onClick={() => navigate('/apply?mode=own_idea')}>
                      <Sparkles className="h-4 w-4" />
                      Pitch Your Own Research Idea
                    </Button>
                    <Button variant="outline" onClick={() => navigate('/auth')}>
                      Sign In as Researcher
                    </Button>
                  </div>
                }
              />
            </Tilt3DCard>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredProjects.map((project) => (
              <Tilt3DCard key={project.id} maxTilt={5}>
                <ResearchCard
                  project={project}
                  onInspect={(p) => setSelectedProject(p)}
                  onApply={(p) => navigate(`/apply?project=${p.id}`)}
                />
              </Tilt3DCard>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 3: Research Internship Opportunities */}
      <section className="border-y border-slate-200 bg-slate-100/70 py-20">
        <div className="mx-auto max-w-[1280px] px-6">
          <SectionHeading
            kicker="02. Structured Mentorship & Enrollment"
            title="Research Internship Opportunities"
            description="Duration-bound 3-month and 6-month remote cohorts with live Friday & Sunday mentored sessions, real deliverables, and QR-verified credentials."
            action={
              <Button variant="primary" onClick={() => navigate('/internships')}>
                Explore Internships
                <ArrowRight className="h-4 w-4" />
              </Button>
            }
          />

          <div className="mt-10">
            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : openInternships.length === 0 ? (
              <Tilt3DCard maxTilt={3}>
                <EmptyState
                  kicker="Live Vacancy Board"
                  title="No open internship vacancies right now"
                  description="All dummy vacancies have been removed. Real cohort openings appear here the moment verified research leads publish them—or you can apply with your own research pitch anytime."
                  action={
                    <Button
                      variant="primary"
                      onClick={() => navigate('/apply?mode=own_idea')}
                    >
                      Apply with Your Own Idea
                      <ArrowUpRight className="h-4 w-4" />
                    </Button>
                  }
                />
              </Tilt3DCard>
            ) : (
              <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {openInternships.map((track) => {
                  const seatsLeft = Math.max(
                    0,
                    track.capacity - track.filledSeats,
                  );
                  return (
                    <div
                      key={track.id}
                      className="grid items-center gap-6 p-6 transition-colors hover:bg-slate-50/80 md:grid-cols-12"
                    >
                      <div className="md:col-span-6">
                        <p className="font-mono text-xs font-medium text-[#0891B2]">
                          {track.domain} · {track.stage}
                        </p>
                        <h3 className="mt-1.5 font-editorial text-lg font-bold text-[#050816]">
                          {track.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {track.eligibility}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-6 font-mono text-xs text-slate-700 tabular-nums md:col-span-4">
                        <div>
                          <span className="block text-slate-400">Duration</span>
                          <span className="font-semibold text-[#050816]">
                            {track.internshipDuration}
                          </span>
                        </div>
                        <div>
                          <span className="block text-slate-400">Seats</span>
                          <span className="font-semibold text-[#050816]">
                            {seatsLeft} / {track.capacity} open
                          </span>
                        </div>
                        <div>
                          <span className="block text-slate-400">Status</span>
                          <span className="font-semibold text-emerald-600">
                            {track.applicationStatus}
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-start md:col-span-2 md:justify-end">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => navigate(`/apply?project=${track.id}`)}
                        >
                          Apply Now
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 4: Upcoming Books and Publications */}
      <section className="mx-auto max-w-[1280px] px-6 py-20">
        <SectionHeading
          kicker="03. Monograph Development & Editorial Desk"
          title="Books & Publications"
          description="Connecting independent authors, subject-matter editors, and academic publishers. Only verified manuscripts and real publishing tracks appear here."
          action={
            <div className="flex items-center gap-4">
              <AppLink
                to="/books"
                className="text-sm font-semibold text-[#050816] hover:text-[#0891B2]"
              >
                Books
              </AppLink>
              <span className="text-slate-300">/</span>
              <AppLink
                to="/publications"
                className="text-sm font-semibold text-[#050816] hover:text-[#0891B2]"
              >
                Publications
              </AppLink>
            </div>
          }
        />

        <div className="mt-10 grid items-stretch gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Tilt3DCard maxTilt={5} className="overflow-hidden p-2">
              <EditorialImage
                src={EDITORIAL_ASSETS.monographBooks}
                alt="Linen-bound scientific research monographs and drafting instruments"
                caption="Fig. 01 — Collaborative monograph development and peer-reviewed publishing tracks."
                aspectClass="aspect-[4/3] lg:h-full"
              />
            </Tilt3DCard>
          </div>

          <div className="flex flex-col justify-between space-y-5 lg:col-span-7">
            {loading ? (
              <Skeleton className="h-48 w-full" />
            ) : booksAndPubs.length === 0 ? (
              <EmptyState
                kicker="Editorial Pipeline"
                title="No books or publications released yet"
                description="Verified researchers and academic publishers can initiate collaborative book tracks and submit peer-reviewed papers directly inside the Researcher Portal."
                action={
                  <Button
                    variant="outline"
                    onClick={() => navigate('/contact')}
                  >
                    Propose a Book Collaboration
                  </Button>
                }
              />
            ) : (
              booksAndPubs.slice(0, 3).map((item) => (
                <Tilt3DCard key={item.id} maxTilt={4} className="p-6">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500">
                    <span className="font-semibold text-[#0891B2]">
                      {item.entryType}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.domain}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.stage}</span>
                  </div>
                  <h3 className="mt-2 font-editorial text-xl font-bold text-[#050816]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.summary}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span>{item.contributorLabel}</span>
                    {item.targetRelease && (
                      <span className="font-mono">{item.targetRelease}</span>
                    )}
                  </div>
                </Tilt3DCard>
              ))
            )}
          </div>
        </div>
      </section>

      {/* SECTION 5: 3D Interactive Research Domains */}
      <section className="border-y border-slate-200 bg-white py-20 pattern-grid-ivory">
        <div className="mx-auto max-w-[1280px] px-6">
          <SectionHeading
            kicker="04. Scientific Taxonomy"
            title="Research Domains & Tracks"
            description="Pick your arena—or remix multiple disciplines into one cross-domain breakthrough."
          />

          <div className="perspective-stage mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {RESEARCH_DOMAINS.map((domain, idx) => {
              const domainCount = projects.filter(
                (p) => p.domain === domain,
              ).length;
              const accentGrad =
                DOMAIN_ACCENTS[domain] || 'from-cyan-400 to-blue-500';
              return (
                <Tilt3DCard
                  key={domain}
                  maxTilt={7}
                  className="group overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/explore?domain=${encodeURIComponent(domain)}`)
                    }
                    className="flex h-full w-full flex-col justify-between p-6 text-left cursor-pointer"
                  >
                    <div>
                      <div
                        className={`mb-5 h-1.5 w-14 rounded-full bg-gradient-to-r ${accentGrad} transition-all duration-300 group-hover:w-24`}
                      />
                      <div className="flex items-center justify-between font-mono text-xs text-slate-400">
                        <span className="font-semibold text-[#0891B2]">
                          0{idx + 1}
                        </span>
                        {domainCount > 0 && (
                          <span className="tabular-nums text-slate-500">
                            {domainCount}{' '}
                            {domainCount === 1 ? 'project' : 'projects'}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-3 font-editorial text-xl font-bold text-[#050816] transition-colors group-hover:text-[#0891B2]">
                        {domain}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                        {DOMAIN_DESCRIPTIONS[domain]}
                      </p>
                    </div>
                    <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-[#050816] group-hover:text-[#0891B2]">
                      Explore domain
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </button>
                </Tilt3DCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 6: 3D 7-Stage Research Pipeline */}
      <section className="mx-auto max-w-[1280px] px-6 py-20">
        <SectionHeading
          kicker="05. Seven-Stage Architecture"
          title="How Research Collaboration Works"
          description="Zero guesswork. Every project moves cleanly through 7 transparent milestones from raw idea to archived, verifiable proof."
        />

        <ol className="perspective-stage mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          {RESEARCH_STAGES.map((stage, idx) => (
            <li key={stage} className="h-full">
              <Tilt3DCard
                maxTilt={8}
                className="flex h-full flex-col justify-between p-5"
              >
                <div>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#0891B2] tabular-nums">
                    <Layers className="h-3 w-3" />
                    0{idx + 1}
                  </span>
                  <h3 className="mt-2.5 font-editorial text-base font-bold text-[#050816]">
                    {stage}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {STAGE_SUMMARIES[stage]}
                  </p>
                </div>
                <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400"
                    style={{ width: `${Math.round(((idx + 1) / 7) * 100)}%` }}
                  />
                </div>
              </Tilt3DCard>
            </li>
          ))}
        </ol>
      </section>

      {/* SECTION 7 & 8: Verified Researchers & Top Research Interns */}
      <section className="border-y border-slate-200 bg-slate-100/70 py-20">
        <div className="mx-auto max-w-[1280px] space-y-20 px-6">
          <div>
            <SectionHeading
              kicker="06. Verified Faculty & Independent Leads"
              title="Featured Verified Researchers"
              description="Only real, admin-verified researchers appear here. Zero placeholder profiles."
              action={
                <AppLink
                  to="/researchers"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#050816] hover:text-[#0891B2]"
                >
                  Researcher Directory
                  <ArrowRight className="h-4 w-4" />
                </AppLink>
              }
            />

            <div className="mt-8">
              {loading ? (
                <Skeleton className="h-36 w-full" />
              ) : researchers.length === 0 ? (
                <EmptyState
                  kicker="Founding Cohort Open"
                  title="Verified researcher directory is open for founding leads"
                  description="We never fabricate researcher profiles. Independent researchers, faculty, and lab leads can sign in, get verified, and launch cohorts."
                  action={
                    <Button
                      variant="primary"
                      onClick={() => navigate('/apply?role=researcher')}
                    >
                      Apply as a Verified Researcher
                    </Button>
                  }
                />
              ) : (
                <div className="grid gap-6 md:grid-cols-3">
                  {researchers.slice(0, 6).map((r) => (
                    <Tilt3DCard key={r.id} maxTilt={5} className="p-6">
                      <p className="font-mono text-xs font-semibold text-emerald-600">
                        Verified Researcher
                      </p>
                      <h3 className="mt-2 font-editorial text-xl font-bold text-[#050816]">
                        {r.fullName}
                      </h3>
                      {r.affiliationNote && (
                        <p className="mt-1 text-xs text-slate-500">
                          {r.affiliationNote}
                        </p>
                      )}
                      {r.bio && (
                        <p className="mt-3 text-sm leading-relaxed text-slate-600">
                          {r.bio}
                        </p>
                      )}
                      {r.domains.length > 0 && (
                        <p className="mt-4 font-mono text-xs text-[#0891B2]">
                          {r.domains.join(' · ')}
                        </p>
                      )}
                    </Tilt3DCard>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <SectionHeading
              kicker="07. Hall of Excellence · Consent-Governed"
              title="Top Research Interns"
              description="Interns are spotlighted strictly when they enable public attribution consent inside their Intern Portal."
              action={
                <AppLink
                  to="/hall-of-excellence"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#050816] hover:text-[#0891B2]"
                >
                  Hall of Excellence
                  <ArrowRight className="h-4 w-4" />
                </AppLink>
              }
            />

            <div className="mt-8">
              {loading ? (
                <Skeleton className="h-36 w-full" />
              ) : interns.length === 0 ? (
                <EmptyState
                  kicker="Consent-First Recognition"
                  title="No intern profiles publicly listed yet"
                  description="We never publish fake intern names or placeholder awards. Enrolled fellows can toggle public showcase consent anytime inside their portal."
                  action={
                    <Button
                      variant="outline"
                      onClick={() => navigate('/portal/intern')}
                    >
                      Open Intern Portal
                    </Button>
                  }
                />
              ) : (
                <div className="grid gap-6 md:grid-cols-3">
                  {interns.slice(0, 6).map((intern) => (
                    <Tilt3DCard key={intern.id} maxTilt={5} className="p-6">
                      <p className="font-mono text-xs font-semibold text-[#0891B2]">
                        {intern.internDistinction ||
                          'Research Intern · Consent Verified'}
                      </p>
                      <h3 className="mt-2 font-editorial text-xl font-bold text-[#050816]">
                        {intern.fullName}
                      </h3>
                      {intern.affiliationNote && (
                        <p className="mt-1 text-xs text-slate-500">
                          {intern.affiliationNote}
                        </p>
                      )}
                      {intern.bio && (
                        <p className="mt-3 text-sm leading-relaxed text-slate-600">
                          {intern.bio}
                        </p>
                      )}
                    </Tilt3DCard>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9: Live Research Discussions */}
      <section className="mx-auto max-w-[1280px] px-6 py-20">
        <SectionHeading
          kicker="08. Scientific Colloquia & Working Groups"
          title="Upcoming Live Research Discussions"
          description="Open interdisciplinary seminars and live working sessions hosted by verified research leads."
          action={
            <Button variant="outline" onClick={() => navigate('/contact')}>
              Propose a Session Topic
            </Button>
          }
        />

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {loading ? (
            <Skeleton className="h-44 w-full" />
          ) : discussions.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState
                kicker="Colloquium Calendar"
                title="No live sessions scheduled yet"
                description="Verified researchers and administrators publish upcoming live seminars directly from their portals—check back soon or pitch a colloquium topic."
              />
            </div>
          ) : (
            discussions.map((session) => (
              <Tilt3DCard
                key={session.id}
                maxTilt={5}
                className="flex flex-col justify-between p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500">
                    <span className="font-semibold text-[#0891B2]">
                      {session.domain}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{session.format}</span>
                  </div>
                  <h3 className="mt-2.5 font-editorial text-xl font-bold text-[#050816]">
                    {session.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {session.topicSummary}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 text-xs">
                  <div className="space-y-1 text-slate-600">
                    <div className="flex items-center gap-1.5 font-mono text-[#050816]">
                      <Calendar className="h-3.5 w-3.5 text-[#0891B2]" />
                      {session.scheduledAt}
                    </div>
                    <div>{session.hostLabel}</div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate('/contact')}
                  >
                    Register Interest
                  </Button>
                </div>
              </Tilt3DCard>
            ))
          )}
        </div>
      </section>

      {/* SECTION 10: Research Integrity & Principles (Dark 3D Stage) */}
      <section className="relative overflow-hidden border-t border-white/10 bg-[#050816] py-20 text-[#F8FAFC] pattern-grid-dark">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-cyan-500/15 blur-[110px]"
        />
        <div className="relative mx-auto max-w-[1280px] px-6">
          <div className="grid items-stretch gap-12 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-7">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#22D3EE]">
                  09. Institutional Charter
                </p>
                <h2 className="mt-2 font-editorial text-3xl font-bold tracking-tight text-[#F8FAFC] md:text-4xl [text-wrap:balance]">
                  Research Integrity & Collaboration Principles
                </h2>
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300">
                  Real science needs real receipts. Eerevna Labs enforces
                  transparent authorship, reproducible documentation, and zero
                  synthetic credentials across every cohort.
                </p>

                <div className="perspective-stage mt-8 grid gap-5 sm:grid-cols-2">
                  {INTEGRITY_PRINCIPLES.map((item) => (
                    <Tilt3DCard
                      key={item.index}
                      dark
                      maxTilt={6}
                      className="p-5"
                    >
                      <span className="font-mono text-xs font-semibold text-[#22D3EE]">
                        {item.index}.
                      </span>
                      <h3 className="mt-2 font-editorial text-lg font-bold text-[#F8FAFC]">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {item.body}
                      </p>
                    </Tilt3DCard>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button
                  variant="ivory"
                  className="bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#050816] border-0 font-bold"
                  onClick={() => navigate('/verify')}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Verify a Credential
                </Button>
                <Button
                  variant="outlineDark"
                  onClick={() => navigate('/about')}
                >
                  <BookOpen className="h-4 w-4" />
                  Read Full Charter
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Tilt3DCard dark maxTilt={5} className="h-full p-2.5">
                <EditorialImage
                  src={EDITORIAL_ASSETS.interdisciplinaryGeometry}
                  alt="Precision optical interferometry and computational lattice model illustrating empirical rigor"
                  caption="Fig. 02 — Reproducible experimental calibration and interdisciplinary evidence architecture."
                  aspectClass="aspect-[4/3] lg:h-full"
                  dark
                />
              </Tilt3DCard>
            </div>
          </div>
        </div>
      </section>

      <ResearchDetailDrawer
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onApply={(p) => {
          setSelectedProject(null);
          navigate(`/apply?project=${p.id}`);
        }}
      />
    </PublicLayout>
  );
}
