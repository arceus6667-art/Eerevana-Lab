import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, ShieldCheck, Calendar, BookOpen } from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout.tsx';
import { ParticleLogoCanvas } from '../components/hero/ParticleLogoCanvas.tsx';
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
    'Policy-to-technology bridges, open science methodology, AFPI founder research, and cross-domain synthesis.',
};

const STAGE_SUMMARIES: Record<string, string> = {
  Proposed: 'Problem statement, research hypothesis, and cohort scope defined.',
  'Literature Review':
    'Systematic synthesis of prior art, baseline datasets, and open gaps.',
  Experimentation:
    'Controlled protocol execution, instrumentation, and reproducible runs.',
  Analysis:
    'Quantitative validation, sensitivity checks, and empirical verification.',
  'Manuscript Preparation':
    'Structured paper or monograph drafting with transparent contributor roles.',
  'Under Review':
    'Internal methodological audit and external editorial or peer review.',
  Completed:
    'Archived findings, open artifacts, and verifiable completion credentials.',
};

const INTEGRITY_PRINCIPLES = [
  {
    index: '01',
    title: 'Zero Fabricated Identity or Proof',
    body: 'Every published researcher, manuscript, and commendation on Eerevna Labs corresponds to a real, verified record. Draft seed topics are always labeled transparently as Draft.',
  },
  {
    index: '02',
    title: 'Consent-Governed Intern Attribution',
    body: 'Research interns own visibility over their public recognition. Top intern showcases and Hall of Excellence profiles appear strictly with explicit, revocable opt-in consent.',
  },
  {
    index: '03',
    title: 'Seven-Stage Methodological Traceability',
    body: 'Projects progress openly from Proposal through Literature Review, Experimentation, Analysis, Manuscript Preparation, Under Review, and Completed archival states.',
  },
  {
    index: '04',
    title: 'Independently Verifiable Credentials',
    body: 'Completed fellowships and research contributions issue unique alphanumeric codes verifiable directly by universities, publishers, and research institutions.',
  },
];

export function HomePage() {
  const { navigate } = useRouter();
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [booksAndPubs, setBooksAndPubs] = useState<PublicationOrBook[]>([]);
  const [researchers, setResearchers] = useState<VerifiedResearcherItem[]>([]);
  const [interns, setInterns] = useState<ConsentedInternItem[]>([]);
  const [discussions, setDiscussions] = useState<LiveDiscussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] =
    useState<ResearchProject | null>(null);

  useEffect(() => {
    let active = true;
    async function loadHomepageData() {
      setLoading(true);
      setError(null);
      try {
        const [projRes, pubRes, resRes, intRes, discRes] = await Promise.all([
          fetch('/api/projects'),
          fetch('/api/publications'),
          fetch('/api/researchers'),
          fetch('/api/interns/featured'),
          fetch('/api/discussions'),
        ]);
        if (!active) return;

        if (projRes.ok) {
          const data = await projRes.json();
          setProjects(data.projects ?? []);
        }
        if (pubRes.ok) {
          const data = await pubRes.json();
          setBooksAndPubs(data.items ?? []);
        }
        if (resRes.ok) {
          const data = await resRes.json();
          setResearchers(data.researchers ?? []);
        }
        if (intRes.ok) {
          const data = await intRes.json();
          setInterns(data.interns ?? []);
        }
        if (discRes.ok) {
          const data = await discRes.json();
          setDiscussions(data.discussions ?? []);
        }
      } catch (err) {
        console.error('Homepage load failed:', err);
        if (active) {
          setError('Unable to load live research catalog data. Please refresh.');
        }
      } finally {
        if (active) setLoading(false);
      }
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
      {/* SECTION 1: Immersive Deep Midnight Navy Scientific Hero */}
      <section className="relative overflow-hidden border-b border-[#1A2644] bg-[#060B18] text-[#FAF9F6] pattern-grid-dark">
        {/* Subtle observatory background plate at controlled opacity */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
        >
          <img
            src={EDITORIAL_ASSETS.heroObservatory}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060B18] via-[#060B18]/85 to-[#060B18]/65" />
        </div>

        <div className="relative mx-auto grid max-w-[1280px] items-center gap-10 px-6 py-16 lg:grid-cols-12 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7"
          >
            <p className="font-mono text-xs tracking-wider text-[#38BDF8]">
              Eerevna Labs · Independent Scientific Collaboration
            </p>
            <h1 className="mt-4 font-editorial text-4xl font-medium leading-[1.1] tracking-tight text-[#FAF9F6] sm:text-5xl lg:text-[3.5rem] [text-wrap:balance]">
              Research Without Boundaries. Innovation Without Limits.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#CBD5E1]">
              Connecting independent researchers, research organizations,
              academic publishers, and research interns through structured
              seven-stage research programmes, collaborative book development,
              and independently verifiable credentials.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Button
                type="button"
                variant="ivory"
                size="lg"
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
                Apply for Research Internship
              </Button>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#1A2644] pt-6 font-mono text-xs text-[#94A3B8]">
              <span>6 Interdisciplinary Domains</span>
              <span aria-hidden="true">·</span>
              <span>7-Stage Research Lifecycle</span>
              <span aria-hidden="true">·</span>
              <span>Consent-First Attribution</span>
            </div>
          </motion.div>

          <div className="lg:col-span-5">
            <div className="border border-[#1A2644] bg-[#080F21]/90 p-3">
              <ParticleLogoCanvas />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Featured Ongoing Research Projects (Editable Draft Seed Records + AFPI) */}
      <section className="mx-auto max-w-[1280px] px-6 py-20">
        <SectionHeading
          kicker="01. Active & Draft Research Catalog"
          title="Featured Ongoing Research Projects"
          description="Structured research tracks across AI, Digital Forensics, Finance, Computer Science, Engineering, and Interdisciplinary inquiry—including the optional AFPI founder research draft. Draft records are openly labeled and editable inside the Researcher and Administrator portals."
          action={
            <AppLink
              to="/explore"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#060B18] hover:text-[#0891B2]"
            >
              Search All Projects
              <ArrowRight className="h-4 w-4" />
            </AppLink>
          }
        />

        {error && (
          <div
            role="alert"
            className="mt-8 border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="border border-[#E2DFD7] bg-white p-6 space-y-4"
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
            <EmptyState
              kicker="Catalog Ready"
              title="No research projects available yet"
              description="Verified researchers and administrators can create and publish new research tracks directly from the protected portals."
              action={
                <Button onClick={() => navigate('/auth')}>
                  Sign In to Propose Research
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredProjects.map((project) => (
              <ResearchCard
                key={project.id}
                project={project}
                onInspect={(p) => setSelectedProject(p)}
                onApply={(p) => navigate(`/apply?project=${p.id}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* SECTION 3: Research Internship Opportunities */}
      <section className="border-y border-[#E2DFD7] bg-[#F3F0E8] py-20">
        <div className="mx-auto max-w-[1280px] px-6">
          <SectionHeading
            kicker="02. Structured Mentorship & Enrollment"
            title="Research Internship Opportunities"
            description="Duration-bound research cohorts designed around empirical literature review, experimental validation, manuscript preparation, and verifiable academic credentials."
            action={
              <Button variant="primary" onClick={() => navigate('/internships')}>
                View All Internships
                <ArrowRight className="h-4 w-4" />
              </Button>
            }
          />

          <div className="mt-10 divide-y divide-[#DDD8CB] border border-[#DDD8CB] bg-white">
            {loading ? (
              <div className="p-6 space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : openInternships.length === 0 ? (
              <div className="p-8 text-sm text-[#475569]">
                No internship cohorts are currently accepting applications. Check
                back or submit a general research interest profile.
              </div>
            ) : (
              openInternships.map((track) => {
                const seatsLeft = Math.max(0, track.capacity - track.filledSeats);
                return (
                  <div
                    key={track.id}
                    className="grid items-center gap-6 p-6 md:grid-cols-12"
                  >
                    <div className="md:col-span-6">
                      <p className="font-mono text-xs text-[#5B4B8A]">
                        {track.domain} ·{' '}
                        {track.isFounderProject
                          ? 'Founder Draft Track'
                          : track.isDraft
                            ? 'Draft Cohort'
                            : 'Active Cohort'}{' '}
                        · {track.stage}
                      </p>
                      <h3 className="mt-1.5 font-editorial text-lg font-medium text-[#060B18]">
                        {track.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                        {track.eligibility}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-6 font-mono text-xs text-[#334155] tabular-nums md:col-span-4">
                      <div>
                        <span className="block text-[#64748B]">Duration</span>
                        <span className="font-medium text-[#060B18]">
                          {track.internshipDuration}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[#64748B]">Availability</span>
                        <span className="font-medium text-[#060B18]">
                          {seatsLeft} / {track.capacity} seats
                        </span>
                      </div>
                      <div>
                        <span className="block text-[#64748B]">Status</span>
                        <span className="font-medium text-[#15803D]">
                          {track.applicationStatus}
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-start md:col-span-2 md:justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/apply?project=${track.id}`)}
                      >
                        Apply Now
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* SECTION 4: Upcoming Books and Publications */}
      <section className="mx-auto max-w-[1280px] px-6 py-20">
        <SectionHeading
          kicker="03. Monograph Development & Editorial Desk"
          title="Upcoming Books and Publications"
          description="Eerevna Labs connects independent authors, subject-matter editors, and academic publishers. Verified papers appear here strictly after peer review; active book development outlines are transparently marked as Draft."
          action={
            <div className="flex items-center gap-4">
              <AppLink
                to="/books"
                className="text-sm font-medium text-[#060B18] hover:text-[#0891B2]"
              >
                Books
              </AppLink>
              <span className="text-[#CBD5E1]">/</span>
              <AppLink
                to="/publications"
                className="text-sm font-medium text-[#060B18] hover:text-[#0891B2]"
              >
                Publications
              </AppLink>
            </div>
          }
        />

        <div className="mt-10 grid items-stretch gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <EditorialImage
              src={EDITORIAL_ASSETS.monographBooks}
              alt="Linen-bound scientific research monographs and drafting instruments on an archival limestone desk"
              caption="Fig. 01 — Collaborative monograph development and peer-reviewed publishing tracks."
              aspectClass="aspect-[4/3] lg:h-full"
            />
          </div>

          <div className="flex flex-col justify-between space-y-5 lg:col-span-7">
            {loading ? (
              <Skeleton className="h-48 w-full" />
            ) : booksAndPubs.length === 0 ? (
              <EmptyState
                kicker="Editorial Pipeline"
                title="No manuscripts or book drafts scheduled yet"
                description="Verified researchers and publishers may initiate collaborative book proposals from the Researcher Portal."
              />
            ) : (
              booksAndPubs.slice(0, 3).map((item) => (
                <article
                  key={item.id}
                  className="border border-[#E2DFD7] bg-white p-6"
                >
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#475569]">
                    <span className="text-[#5B4B8A] font-medium">
                      {item.entryType}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.domain}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.isDraft ? 'Development Draft' : 'Verified'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.stage}</span>
                  </div>
                  <h3 className="mt-2 font-editorial text-xl font-medium text-[#060B18]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                    {item.summary}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE9E1] pt-3 text-xs text-[#64748B]">
                    <span>{item.contributorLabel}</span>
                    {item.targetRelease && (
                      <span className="font-mono">{item.targetRelease}</span>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* SECTION 5: Research Domains and Interdisciplinary Opportunities */}
      <section className="border-y border-[#E2DFD7] bg-white py-20 pattern-grid-ivory">
        <div className="mx-auto max-w-[1280px] px-6">
          <SectionHeading
            kicker="04. Scientific Taxonomy"
            title="Research Domains & Interdisciplinary Opportunities"
            description="Explore structured research initiatives by discipline or bridge multiple fields through joint methodological inquiries."
          />

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {RESEARCH_DOMAINS.map((domain, idx) => {
              const domainCount = projects.filter(
                (p) => p.domain === domain,
              ).length;
              return (
                <button
                  key={domain}
                  type="button"
                  onClick={() =>
                    navigate(`/explore?domain=${encodeURIComponent(domain)}`)
                  }
                  className="group flex flex-col justify-between border border-[#E2DFD7] bg-[#FAF9F6] p-6 text-left transition-colors hover:border-[#0C1427] hover:bg-white cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between font-mono text-xs text-[#5B4B8A]">
                      <span>0{idx + 1}</span>
                      {domainCount > 0 && (
                        <span className="tabular-nums text-[#475569]">
                          {domainCount}{' '}
                          {domainCount === 1 ? 'project' : 'projects'}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 font-editorial text-xl font-medium text-[#060B18] group-hover:text-[#0891B2]">
                      {domain}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
                      {DOMAIN_DESCRIPTIONS[domain]}
                    </p>
                  </div>
                  <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#060B18]">
                    Explore domain tracks
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 6: How Research Collaboration Works (7-Stage Lifecycle) */}
      <section className="mx-auto max-w-[1280px] px-6 py-20">
        <SectionHeading
          kicker="05. Seven-Stage Research Architecture"
          title="How Research Collaboration Works"
          description="Every project hosted on Eerevna Labs follows a clear seven-stage progression so independent leads, research interns, and publishing reviewers share exact milestone visibility."
        />

        <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          {RESEARCH_STAGES.map((stage, idx) => (
            <li
              key={stage}
              className="flex flex-col justify-between border border-[#E2DFD7] bg-white p-5"
            >
              <div>
                <span className="font-mono text-xs text-[#0891B2] tabular-nums">
                  Stage 0{idx + 1}
                </span>
                <h3 className="mt-2 font-editorial text-base font-medium text-[#060B18]">
                  {stage}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                  {STAGE_SUMMARIES[stage]}
                </p>
              </div>
              <div className="mt-5 h-1 w-full bg-[#ECE9E1]">
                <div
                  className="h-full bg-[#0C1427]"
                  style={{ width: `${Math.round(((idx + 1) / 7) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* SECTION 7 & 8: Featured Verified Researchers & Top Research Interns (With Consent) */}
      <section className="border-y border-[#E2DFD7] bg-[#F3F0E8] py-20">
        <div className="mx-auto max-w-[1280px] space-y-20 px-6">
          {/* Section 7: Featured Verified Researchers */}
          <div>
            <SectionHeading
              kicker="06. Verified Faculty & Independent Leads"
              title="Featured Verified Researchers"
              description="Only real, administrator-verified researchers appear in our public directory. No placeholder profiles or unverified affiliations are displayed."
              action={
                <AppLink
                  to="/researchers"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#060B18] hover:text-[#0891B2]"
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
                  kicker="Verification In Progress"
                  title="Verified researcher directory is now open for founding leads"
                  description="In accordance with our strict research integrity policy, we do not display fabricated researcher identities. Independent researchers and institutional leads can sign in, apply for verification, and publish their profiles once approved."
                  action={
                    <Button
                      variant="primary"
                      onClick={() => navigate('/apply?role=researcher')}
                    >
                      Apply as an Independent Researcher
                    </Button>
                  }
                />
              ) : (
                <div className="grid gap-6 md:grid-cols-3">
                  {researchers.slice(0, 6).map((r) => (
                    <article
                      key={r.id}
                      className="border border-[#E2DFD7] bg-white p-6"
                    >
                      <p className="font-mono text-xs text-[#15803D]">
                        Verified Researcher
                      </p>
                      <h3 className="mt-2 font-editorial text-xl font-medium text-[#060B18]">
                        {r.fullName}
                      </h3>
                      {r.affiliationNote && (
                        <p className="mt-1 text-xs text-[#64748B]">
                          {r.affiliationNote}
                        </p>
                      )}
                      {r.bio && (
                        <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                          {r.bio}
                        </p>
                      )}
                      {r.domains.length > 0 && (
                        <p className="mt-4 font-mono text-xs text-[#5B4B8A]">
                          {r.domains.join(' · ')}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Section 8: Top Research Interns (Displayed With Consent) */}
          <div>
            <SectionHeading
              kicker="07. Hall of Excellence · Consent-Governed"
              title="Top Research Interns"
              description="Commended research interns are featured strictly when they enable public attribution consent inside their Intern Portal."
              action={
                <AppLink
                  to="/hall-of-excellence"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#060B18] hover:text-[#0891B2]"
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
                  description="We never publish placeholder intern names or fabricated awards. Enrolled research interns may opt into public recognition at any time from their Intern Portal."
                  action={
                    <Button
                      variant="outline"
                      onClick={() => navigate('/portal/intern')}
                    >
                      Manage Consent in Intern Portal
                    </Button>
                  }
                />
              ) : (
                <div className="grid gap-6 md:grid-cols-3">
                  {interns.slice(0, 6).map((intern) => (
                    <article
                      key={intern.id}
                      className="border border-[#E2DFD7] bg-white p-6"
                    >
                      <p className="font-mono text-xs text-[#0891B2]">
                        {intern.internDistinction || 'Research Intern · Consent Verified'}
                      </p>
                      <h3 className="mt-2 font-editorial text-xl font-medium text-[#060B18]">
                        {intern.fullName}
                      </h3>
                      {intern.affiliationNote && (
                        <p className="mt-1 text-xs text-[#64748B]">
                          {intern.affiliationNote}
                        </p>
                      )}
                      {intern.bio && (
                        <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                          {intern.bio}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9: Upcoming Live Research Discussions */}
      <section className="mx-auto max-w-[1280px] px-6 py-20">
        <SectionHeading
          kicker="08. Scientific Colloquia & Working Groups"
          title="Upcoming Live Research Discussions"
          description="Open interdisciplinary seminars and project working sessions hosted by research leads and the Eerevna editorial desk."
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
                description="Verified researchers and administrators can publish upcoming research discussions from their portals."
              />
            </div>
          ) : (
            discussions.map((session) => (
              <article
                key={session.id}
                className="flex flex-col justify-between border border-[#E2DFD7] bg-white p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#475569]">
                    <span className="font-medium text-[#5B4B8A]">
                      {session.domain}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{session.format}</span>
                    {session.isDraft && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Draft Outline</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-2.5 font-editorial text-xl font-medium text-[#060B18]">
                    {session.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
                    {session.topicSummary}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#ECE9E1] pt-4 text-xs">
                  <div className="space-y-1 text-[#475569]">
                    <div className="flex items-center gap-1.5 font-mono text-[#060B18]">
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
              </article>
            ))
          )}
        </div>
      </section>

      {/* SECTION 10: Research Integrity and Collaboration Principles */}
      <section className="border-t border-[#1A2644] bg-[#0C1427] py-20 text-[#FAF9F6]">
        <div className="mx-auto max-w-[1280px] px-6">
          <div className="grid items-stretch gap-12 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-7">
              <div>
                <p className="font-mono text-xs tracking-wider text-[#38BDF8]">
                  09. Institutional Charter
                </p>
                <h2 className="mt-2 font-editorial text-3xl font-medium tracking-tight text-[#FAF9F6] [text-wrap:balance]">
                  Research Integrity & Collaboration Principles
                </h2>
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
                  Trust in independent research depends on verifiable rigor.
                  Eerevna Labs enforces transparent authorship, reproducible
                  documentation, and zero synthetic credentials across every
                  cohort.
                </p>

                <div className="mt-8 grid gap-6 sm:grid-cols-2">
                  {INTEGRITY_PRINCIPLES.map((item) => (
                    <div
                      key={item.index}
                      className="border border-[#1F2E52] bg-[#080F21] p-5"
                    >
                      <span className="font-mono text-xs text-[#38BDF8]">
                        {item.index}.
                      </span>
                      <h3 className="mt-2 font-editorial text-lg font-medium text-[#FAF9F6]">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                        {item.body}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button
                  variant="ivory"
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
              <EditorialImage
                src={EDITORIAL_ASSETS.interdisciplinaryGeometry}
                alt="Precision optical interferometry and computational lattice model illustrating empirical rigor"
                caption="Fig. 02 — Reproducible experimental calibration and interdisciplinary evidence architecture."
                aspectClass="aspect-[4/3] lg:h-full"
                dark
              />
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
