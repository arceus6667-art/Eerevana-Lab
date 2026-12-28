import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Calendar,
  BookOpen,
  Layers,
  Award,
  Globe,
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
  AI: 'from-[#0B1F4B] to-[#1D4F91]',
  'Digital Forensics': 'from-[#1D4F91] to-[#C9A24B]',
  Finance: 'from-[#9A7426] to-[#DFBD69]',
  'Computer Science': 'from-[#0B1F4B] to-[#2864AB]',
  Engineering: 'from-[#132E6B] to-[#B98D32]',
  Interdisciplinary: 'from-[#7C4A27] to-[#C9A24B]',
};

const STAGE_SUMMARIES: Record<string, string> = {
  Proposed: 'Problem statement, research hypothesis, and cohort scope formally defined.',
  'Literature Review':
    'Systematic synthesis of prior art, baseline datasets, and open inquiry gaps.',
  Experimentation:
    'Controlled protocol execution, instrumentation, and reproducible test runs.',
  Analysis:
    'Quantitative validation, sensitivity checks, and empirical verification.',
  'Manuscript Preparation':
    'Structured paper or monograph drafting with transparent contributor credit.',
  'Under Review':
    'Internal methodological audit and external editorial or peer review.',
  Completed:
    'Archived findings, open artifacts, and QR-verifiable completion credentials.',
};

const INTEGRITY_PRINCIPLES = [
  {
    index: '01',
    title: 'Zero Synthetic Records or Listings',
    body: 'Every published project, internship opening, researcher profile, and credential on Eerevna Labs represents a verified record—never placeholders or fabricated data.',
  },
  {
    index: '02',
    title: 'Consent-Governed Attribution',
    body: 'Research interns retain control over their public visibility. Hall of Excellence listings appear strictly with explicit, revocable opt-in consent.',
  },
  {
    index: '03',
    title: 'Seven-Stage Methodological Rigor',
    body: 'Each initiative advances openly from Proposal through Literature Review, Experimentation, Analysis, Manuscript Preparation, Under Review, and Archived Completion.',
  },
  {
    index: '04',
    title: 'Independently Verifiable Credentials',
    body: 'Completed fellowships and contributions issue unique alphanumeric and QR codes verifiable directly by universities, laboratories, and publishers.',
  },
];

const MARQUEE_ITEMS = [
  'Artificial Intelligence',
  'Digital Forensics',
  'Quantitative Finance',
  'Computer Science',
  'Systems Engineering',
  'Interdisciplinary Inquiry',
  'Verified Credentials',
  'Seven-Stage Methodology',
  'Independent Scholarship',
  'eerevna.world',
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
    <PublicLayout>
      {/* SECTION 1: Executive Hero — Opens BRIGHT (Porcelain Ivory + Sapphire + Gold), switches to Royal Sapphire in Dark Mode */}
      <section className="relative overflow-hidden border-b border-[#E5DFD0] bg-[#FAF9F5] text-[#0B1F4B] pattern-grid-ivory transition-colors duration-300 dark:border-[#DFBD69]/20 dark:bg-[#061129] dark:text-[#FAF9F5] dark:pattern-grid-dark">
        {/* Soft ambient gold and cerulean light blooms */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-[#1D4F91]/10 blur-[130px] dark:bg-[#1D4F91]/35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-8 h-96 w-96 rounded-full bg-[#C9A24B]/18 blur-[130px]"
        />

        <div className="relative mx-auto grid max-w-[1280px] items-center gap-8 px-4 py-10 sm:gap-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#9A7426] sm:gap-2.5 sm:text-xs sm:tracking-[0.22em] dark:text-[#DFBD69]">
              <span className="h-px w-6 shrink-0 bg-[#C9A24B] sm:w-8" aria-hidden="true" />
              <span>Eerevna Labs · Research Institution</span>
            </div>

            <h1 className="mt-4 font-editorial text-3xl font-semibold leading-[1.1] tracking-tight text-[#0B1F4B] sm:mt-5 sm:text-5xl lg:text-[3.75rem] [text-wrap:balance] dark:text-[#FAF9F5]">
              Research Without Boundaries. Innovation Without Limits.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#475569] sm:mt-6 sm:text-base md:text-[17px] dark:text-slate-300">
              Connecting independent researchers, academic institutions,
              publishers, and research fellows through structured seven-stage
              research programmes, collaborative monographs, and independently
              verifiable credentials.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <Button
                type="button"
                variant="primary"
                size="lg"
                className="w-full sm:w-auto"
                onClick={() => navigate('/explore')}
              >
                Explore Research
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
                onClick={() => navigate('/apply')}
              >
                Apply or Propose Research
                <ArrowUpRight className="h-4 w-4 text-[#9A7426] dark:text-[#DFBD69]" />
              </Button>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-2 border-t border-[#E5DFD0] pt-5 sm:mt-10 sm:max-w-lg sm:gap-3 sm:pt-6 dark:border-[#DFBD69]/20">
              <div className="surface-3d-light rounded-xl border border-[#E5DFD0] px-2.5 py-2.5 sm:px-4 sm:py-3 dark:border-[#DFBD69]/20">
                <p className="font-editorial text-xl font-semibold text-[#0B1F4B] tabular-nums sm:text-2xl dark:text-[#DFBD69]">
                  06
                </p>
                <p className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-500 sm:text-[10px] dark:text-slate-300">
                  Domains
                </p>
              </div>
              <div className="surface-3d-light rounded-xl border border-[#E5DFD0] px-2.5 py-2.5 sm:px-4 sm:py-3 dark:border-[#DFBD69]/20">
                <p className="font-editorial text-xl font-semibold text-[#9A7426] tabular-nums sm:text-2xl dark:text-[#FAF9F5]">
                  07
                </p>
                <p className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-500 sm:text-[10px] dark:text-slate-300">
                  Stages
                </p>
              </div>
              <div className="surface-3d-light rounded-xl border border-[#E5DFD0] px-2.5 py-2.5 sm:px-4 sm:py-3 dark:border-[#DFBD69]/20">
                <p className="font-editorial text-xl font-semibold text-[#0B1F4B] tabular-nums sm:text-2xl dark:text-[#DFBD69]">
                  100%
                </p>
                <p className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-500 sm:text-[10px] dark:text-slate-300">
                  Verified
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Clean Static Official Logo Card (zero 3D animations) */}
          <div className="relative lg:col-span-5">
            <div className="surface-3d-light overflow-hidden rounded-2xl border border-[#E5DFD0] bg-white/95 p-2 sm:p-2.5 dark:border-[#DFBD69]/30 dark:bg-[#071533]/90">
              <ParticleLogoCanvas />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3">
              <div className="surface-3d-light flex items-center justify-center gap-2 rounded-xl border border-[#E5DFD0] px-3 py-2.5 text-center text-[#0B1F4B] dark:border-[#DFBD69]/25 dark:text-[#F5E5B8]">
                <Award className="h-3.5 w-3.5 shrink-0 text-[#9A7426] dark:text-[#DFBD69]" />
                <span className="font-mono text-[10px] uppercase tracking-wider">
                  Peer-Standard Rigor
                </span>
              </div>
              <div className="surface-3d-light flex items-center justify-center gap-2 rounded-xl border border-[#E5DFD0] px-3 py-2.5 text-center text-[#0B1F4B] dark:border-[#DFBD69]/25 dark:text-[#F5E5B8]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#9A7426] dark:text-[#DFBD69]" />
                <span className="font-mono text-[10px] uppercase tracking-wider">
                  QR-Verified
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Subtle Sapphire & Gold Discipline Ticker */}
      <div className="overflow-hidden border-b border-[#DFBD69]/25 bg-[#0B1F4B] py-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#E5DFD0]">
        <div className="animate-marquee flex items-center gap-9">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <span key={`${item}-${i}`} className="flex items-center gap-9 whitespace-nowrap">
              <span className="hover:text-[#DFBD69] transition-colors">{item}</span>
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rotate-45 bg-[#C9A24B]"
              />
            </span>
          ))}
        </div>
      </div>

      {/* SECTION 2: Ongoing Research Projects */}
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <SectionHeading
          kicker="01 · Active Research Catalog"
          title="Ongoing Research Projects"
          description="Administrator-verified research programmes spanning AI, Digital Forensics, Finance, Computer Science, Engineering, and Interdisciplinary inquiry. Zero placeholder listings."
          action={
            <AppLink
              to="/explore"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1F4B] hover:text-[#9A7426] transition-colors"
            >
              Browse Full Catalog
              <ArrowRight className="h-4 w-4" />
            </AppLink>
          }
        />

        {loading ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-2xl border border-[#E5DFD0] bg-white p-6 space-y-4"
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
            <Tilt3DCard maxTilt={2.5}>
              <EmptyState
                kicker="Verified Catalog · No Synthetic Listings"
                title="No research projects published yet"
                description="Eerevna Labs lists only approved, active research programmes. Verified researchers may initiate new projects from the Researcher Portal, or prospective fellows may submit an original research proposal."
                action={
                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="primary"
                      onClick={() => navigate('/apply?mode=own_idea')}
                    >
                      Submit a Research Proposal
                      <ArrowUpRight className="h-4 w-4" />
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
              <Tilt3DCard key={project.id} maxTilt={4.5}>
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
      <section className="border-y border-[#E5DFD0] bg-[#F3EFE6] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <SectionHeading
            kicker="02 · Structured Mentorship & Fellowships"
            title="Research Internship Opportunities"
            description="Duration-bound 3-month and 6-month remote cohorts featuring live Friday & Sunday mentored sessions, structured milestones, and verifiable credentials."
            action={
              <Button variant="primary" onClick={() => navigate('/internships')}>
                View Internship Programmes
                <ArrowRight className="h-4 w-4" />
              </Button>
            }
          />

          <div className="mt-10">
            {loading ? (
              <div className="rounded-2xl border border-[#E5DFD0] bg-white p-6 space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : openInternships.length === 0 ? (
              <Tilt3DCard maxTilt={2.5}>
                <EmptyState
                  kicker="Cohort Intake Registry"
                  title="No open internship positions at this time"
                  description="We do not display placeholder vacancies. Verified cohort openings appear here directly once announced by administration. Applicants may still submit an original research proposal for review."
                  action={
                    <Button
                      variant="primary"
                      onClick={() => navigate('/apply?mode=own_idea')}
                    >
                      Propose Your Own Research
                      <ArrowUpRight className="h-4 w-4" />
                    </Button>
                  }
                />
              </Tilt3DCard>
            ) : (
              <div className="divide-y divide-[#E5DFD0] overflow-hidden rounded-2xl border border-[#E5DFD0] bg-white shadow-sm">
                {openInternships.map((track) => {
                  const seatsLeft = Math.max(
                    0,
                    track.capacity - track.filledSeats,
                  );
                  return (
                    <div
                      key={track.id}
                      className="grid items-center gap-6 p-6 transition-colors hover:bg-[#FAF9F5] md:grid-cols-12"
                    >
                      <div className="md:col-span-6">
                        <p className="font-mono text-xs font-medium text-[#1D4F91]">
                          {track.domain} · {track.stage}
                        </p>
                        <h3 className="mt-1.5 font-editorial text-lg font-semibold text-[#0B1F4B]">
                          {track.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                          {track.eligibility}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-6 font-mono text-xs text-slate-700 tabular-nums md:col-span-4">
                        <div>
                          <span className="block text-slate-400">Duration</span>
                          <span className="font-semibold text-[#0B1F4B]">
                            {track.internshipDuration}
                          </span>
                        </div>
                        <div>
                          <span className="block text-slate-400">Seats</span>
                          <span className="font-semibold text-[#0B1F4B]">
                            {seatsLeft} / {track.capacity} open
                          </span>
                        </div>
                        <div>
                          <span className="block text-slate-400">Status</span>
                          <span className="font-semibold text-[#9A7426]">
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
                          Apply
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

      {/* SECTION 4: Books & Publications */}
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <SectionHeading
          kicker="03 · Monograph Development & Editorial Desk"
          title="Books & Publications"
          description="Connecting independent authors, subject-matter editors, and academic publishers. Only verified manuscripts and approved publishing tracks appear in our archive."
          action={
            <div className="flex items-center gap-4">
              <AppLink
                to="/books"
                className="text-sm font-semibold text-[#0B1F4B] hover:text-[#9A7426]"
              >
                Books
              </AppLink>
              <span className="text-[#D9D1BF]">/</span>
              <AppLink
                to="/publications"
                className="text-sm font-semibold text-[#0B1F4B] hover:text-[#9A7426]"
              >
                Publications
              </AppLink>
            </div>
          }
        />

        <div className="mt-10 grid items-stretch gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Tilt3DCard maxTilt={4} className="overflow-hidden p-2">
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
                title="No publications or monographs released yet"
                description="Verified researchers and academic publishers may initiate collaborative book tracks and submit peer-reviewed papers directly inside the Researcher Portal."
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
                <Tilt3DCard key={item.id} maxTilt={3.5} className="p-6">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500">
                    <span className="font-semibold text-[#9A7426]">
                      {item.entryType}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.domain}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.stage}</span>
                  </div>
                  <h3 className="mt-2 font-editorial text-xl font-semibold text-[#0B1F4B]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                    {item.summary}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE7DA] pt-3 text-xs text-slate-500">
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

      {/* SECTION 5: Research Domains */}
      <section className="border-y border-[#E5DFD0] bg-white py-12 pattern-grid-ivory sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <SectionHeading
            kicker="04 · Scientific Taxonomy"
            title="Research Domains & Disciplines"
            description="Structured research tracks organized across six core scientific disciplines and cross-disciplinary collaborations."
          />

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {RESEARCH_DOMAINS.map((domain, idx) => {
              const domainCount = projects.filter(
                (p) => p.domain === domain,
              ).length;
              const accentGrad =
                DOMAIN_ACCENTS[domain] || 'from-[#0B1F4B] to-[#C9A24B]';
              return (
                <Tilt3DCard
                  key={domain}
                  maxTilt={5.5}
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
                        className={`mb-5 h-1 w-14 rounded-full bg-gradient-to-r ${accentGrad} transition-all duration-300 group-hover:w-24`}
                      />
                      <div className="flex items-center justify-between font-mono text-xs text-slate-400">
                        <span className="font-semibold text-[#9A7426]">
                          0{idx + 1}
                        </span>
                        {domainCount > 0 && (
                          <span className="tabular-nums text-slate-500">
                            {domainCount}{' '}
                            {domainCount === 1 ? 'project' : 'projects'}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-3 font-editorial text-xl font-semibold text-[#0B1F4B] transition-colors group-hover:text-[#1D4F91]">
                        {domain}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
                        {DOMAIN_DESCRIPTIONS[domain]}
                      </p>
                    </div>
                    <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F4B] group-hover:text-[#9A7426]">
                      Explore discipline
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </button>
                </Tilt3DCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 6: Seven-Stage Research Lifecycle */}
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <SectionHeading
          kicker="05 · Seven-Stage Architecture"
          title="How Research Collaboration Works"
          description="Every project follows a transparent seven-stage progression so research leads, fellows, and reviewers share exact milestone accountability."
        />

        <ol className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-7">
          {RESEARCH_STAGES.map((stage, idx) => (
            <li key={stage} className="h-full">
              <Tilt3DCard
                maxTilt={6}
                className="flex h-full flex-col justify-between p-5"
              >
                <div>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#9A7426] tabular-nums">
                    <Layers className="h-3 w-3" />
                    0{idx + 1}
                  </span>
                  <h3 className="mt-2.5 font-editorial text-base font-semibold text-[#0B1F4B]">
                    {stage}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                    {STAGE_SUMMARIES[stage]}
                  </p>
                </div>
                <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAE0]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0B1F4B] via-[#1D4F91] to-[#C9A24B]"
                    style={{ width: `${Math.round(((idx + 1) / 7) * 100)}%` }}
                  />
                </div>
              </Tilt3DCard>
            </li>
          ))}
        </ol>
      </section>

      {/* SECTION 7 & 8: Verified Researchers & Hall of Excellence */}
      <section className="border-y border-[#E5DFD0] bg-[#F3EFE6] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] space-y-12 px-4 sm:space-y-16 sm:px-6 lg:space-y-20">
          <div>
            <SectionHeading
              kicker="06 · Verified Faculty & Independent Leads"
              title="Featured Verified Researchers"
              description="Only administrator-verified researchers appear in our public directory. No placeholder profiles or unverified affiliations."
              action={
                <AppLink
                  to="/researchers"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1F4B] hover:text-[#9A7426]"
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
                  kicker="Founding Verification Open"
                  title="Verified researcher directory is accepting founding leads"
                  description="In accordance with our integrity charter, we never display fabricated profiles. Independent researchers, faculty, and institutional leads may apply for verification."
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
                    <Tilt3DCard key={r.id} maxTilt={4} className="p-6">
                      <p className="font-mono text-xs font-semibold text-[#9A7426]">
                        Verified Researcher
                      </p>
                      <h3 className="mt-2 font-editorial text-xl font-semibold text-[#0B1F4B]">
                        {r.fullName}
                      </h3>
                      {r.affiliationNote && (
                        <p className="mt-1 text-xs text-slate-500">
                          {r.affiliationNote}
                        </p>
                      )}
                      {r.bio && (
                        <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                          {r.bio}
                        </p>
                      )}
                      {r.domains.length > 0 && (
                        <p className="mt-4 font-mono text-xs text-[#1D4F91]">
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
              kicker="07 · Hall of Excellence · Consent-Governed"
              title="Commended Research Fellows"
              description="Interns and fellows are recognized publicly strictly when they enable opt-in attribution consent inside their portal."
              action={
                <AppLink
                  to="/hall-of-excellence"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1F4B] hover:text-[#9A7426]"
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
                  title="No public honorees listed yet"
                  description="We never publish placeholder names or fabricated distinctions. Enrolled fellows may manage public recognition consent inside their Intern Portal."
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
                    <Tilt3DCard key={intern.id} maxTilt={4} className="p-6">
                      <p className="font-mono text-xs font-semibold text-[#1D4F91]">
                        {intern.internDistinction ||
                          'Research Fellow · Consent Verified'}
                      </p>
                      <h3 className="mt-2 font-editorial text-xl font-semibold text-[#0B1F4B]">
                        {intern.fullName}
                      </h3>
                      {intern.affiliationNote && (
                        <p className="mt-1 text-xs text-slate-500">
                          {intern.affiliationNote}
                        </p>
                      )}
                      {intern.bio && (
                        <p className="mt-3 text-sm leading-relaxed text-[#475569]">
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
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <SectionHeading
          kicker="08 · Scientific Colloquia & Working Groups"
          title="Upcoming Live Research Discussions"
          description="Open interdisciplinary seminars and working sessions hosted by verified research leads."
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
                title="No live discussions scheduled yet"
                description="Verified researchers and administrators publish upcoming seminars directly from their portals. You may propose a colloquium topic through our contact desk."
              />
            </div>
          ) : (
            discussions.map((session) => (
              <Tilt3DCard
                key={session.id}
                maxTilt={4}
                className="flex flex-col justify-between p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500">
                    <span className="font-semibold text-[#9A7426]">
                      {session.domain}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{session.format}</span>
                  </div>
                  <h3 className="mt-2.5 font-editorial text-xl font-semibold text-[#0B1F4B]">
                    {session.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
                    {session.topicSummary}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#ECE7DA] pt-4 text-xs">
                  <div className="space-y-1 text-slate-600">
                    <div className="flex items-center gap-1.5 font-mono text-[#0B1F4B]">
                      <Calendar className="h-3.5 w-3.5 text-[#9A7426]" />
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

      {/* SECTION 10: Institutional Charter & Integrity (Deep Sapphire + Gold) */}
      <section className="relative overflow-hidden border-t border-[#DFBD69]/25 bg-[#061129] py-12 text-[#FAF9F5] pattern-grid-dark sm:py-16 lg:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-[#C9A24B]/14 blur-[120px]"
        />
        <div className="relative mx-auto max-w-[1280px] px-6">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-7">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#DFBD69]">
                  09 · Institutional Charter
                </p>
                <h2 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-[#FAF9F5] md:text-4xl [text-wrap:balance]">
                  Research Integrity & Collaboration Principles
                </h2>
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300">
                  Credible scholarship demands transparent governance. Eerevna
                  Labs enforces clear authorship, reproducible documentation,
                  and independently verifiable credentials across every cohort.
                </p>

                <div className="mt-8 grid gap-5 sm:grid-cols-2">
                  {INTEGRITY_PRINCIPLES.map((item) => (
                    <Tilt3DCard
                      key={item.index}
                      dark
                      maxTilt={5}
                      className="p-5"
                    >
                      <span className="font-mono text-xs font-semibold text-[#DFBD69]">
                        {item.index}.
                      </span>
                      <h3 className="mt-2 font-editorial text-lg font-semibold text-[#FAF9F5]">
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
                  variant="gold"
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
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#DFBD69]/80">
                  <Globe className="h-3.5 w-3.5" />
                  eerevna.world
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Tilt3DCard dark maxTilt={4} className="p-3">
                <EditorialImage
                  src={EDITORIAL_ASSETS.interdisciplinaryGeometry}
                  alt="Translucent royal sapphire polyhedron intertwined with champagne gold orbital rings"
                  caption="Fig. 02 — Reproducible experimental calibration and interdisciplinary evidence architecture."
                  aspectClass="aspect-[4/3]"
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
