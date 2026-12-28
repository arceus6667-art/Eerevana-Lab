import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout.tsx';
import {
  Button,
  EmptyState,
  SectionHeading,
  Skeleton,
  StageProgressBar,
} from '../components/ui/Primitives.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import { safeFetchJson } from '../lib/utils.ts';
import {
  INTERNSHIP_ACTIVITIES,
  type InternshipCohortConfig,
  type ResearchProject,
} from '../types/research.ts';

const ENROLLMENT_STEPS = [
  {
    step: '01',
    title: 'Select Project or Propose Idea',
    detail:
      'Choose an open Eerevna Labs research project or pitch your own structured research idea with a 3-month or 6-month commitment.',
  },
  {
    step: '02',
    title: 'Draft & Submit Application',
    detail:
      'Complete academic credentials, research interests, skills, weekly availability, and policy consent. Save as Draft or submit directly.',
  },
  {
    step: '03',
    title: 'Review, Interview & Enrollment',
    detail:
      'Applications advance transparently through Submitted, Under Review, Interview Requested, Accepted/Waitlisted, and Enrolled.',
  },
  {
    step: '04',
    title: 'Weekly Live Sessions & QR Credential',
    detail:
      'Attend Friday & Sunday 7:00–9:00 PM Asia/Kolkata sessions, complete rubric-evaluated tasks, and earn QR-verifiable credentials.',
  },
];

export function InternshipsPage() {
  const { navigate } = useRouter();
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [cohorts, setCohorts] = useState<InternshipCohortConfig[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      safeFetchJson<{ projects?: ResearchProject[] }>('/api/projects', {
        projects: [],
      }),
      safeFetchJson<{ cohorts?: InternshipCohortConfig[] }>('/api/cohorts', {
        cohorts: [],
      }),
    ])
      .then(([projData, cohortData]) => {
        if (!active) return;
        setProjects(projData.projects ?? []);
        setCohorts(cohortData.cohorts ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openTracks = projects.filter((p) => p.applicationStatus !== 'Closed');
  const activeCohorts = cohorts.filter((c) => c.isActive);

  return (
    <PublicLayout>
      <section className="relative overflow-hidden border-b border-white/10 bg-[#061129] py-10 text-[#F8FAFC] sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-1/3 h-72 w-72 rounded-full bg-[#C9A24B]/18 blur-3xl"
        />
        <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#DFBD69]">
            Structured Remote Research Programmes
          </p>
          <h1 className="mt-3 font-editorial text-3xl font-semibold tracking-tight md:text-5xl [text-wrap:balance]">
            Research Internships
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#CBD5E1] md:text-base">
            Rigorous 3-month or 6-month remote research cohorts anchored by live
            mentored sessions every Friday and Sunday from 7:00 PM to 9:00 PM
            (Asia/Kolkata). Join an open research track when announced or pitch
            your own original research idea.
          </p>

          <div className="mt-8 grid gap-4 border-t border-white/10 pt-6 sm:grid-cols-2 lg:grid-cols-4 font-mono text-xs">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm">
              <span className="block text-[#94A3B8]">Programme Duration</span>
              <span className="mt-1 block text-sm text-[#F8FAFC]">
                3 Months or 6 Months
              </span>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm">
              <span className="block text-[#94A3B8]">Participation Mode</span>
              <span className="mt-1 flex items-center gap-1.5 text-sm text-[#F8FAFC]">
                <Globe className="h-3.5 w-3.5 text-[#DFBD69]" />
                Remote
              </span>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm">
              <span className="block text-[#94A3B8]">Weekly Live Sessions</span>
              <span className="mt-1 flex items-center gap-1.5 text-sm text-[#F8FAFC]">
                <Calendar className="h-3.5 w-3.5 text-[#DFBD69]" />
                Every Friday & Sunday
              </span>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm">
              <span className="block text-[#94A3B8]">Exact Session Time</span>
              <span className="mt-1 flex items-center gap-1.5 text-sm text-[#F8FAFC] tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#DFBD69]" />
                7:00 PM – 9:00 PM Asia/Kolkata
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <Button variant="ivory" onClick={() => navigate('/apply')}>
              Start Internship Application
              <ArrowUpRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outlineDark"
              onClick={() => navigate('/portal/intern')}
            >
              Open Intern Portal
            </Button>
          </div>
        </div>
      </section>

      {/* Administrator-Configurable Cohort Dates, Fees & Stipend Status */}
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16">
        <SectionHeading
          kicker="Cohort Structure & Activities"
          title="3-Month & 6-Month Programme Tracks"
          description="Live cohort dates, fees, and stipends are published here directly by Eerevna Labs administration when an intake window opens."
        />

        {loading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : activeCohorts.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              kicker="Live Cohort Schedule"
              title="No active cohort intakes announced yet"
              description="We don't list placeholder dates or dummy vacancies. New 3-month and 6-month cohorts appear here the moment administration opens intake—meanwhile, you can pitch your own research idea anytime."
              action={
                <Button
                  variant="primary"
                  onClick={() => navigate('/apply?mode=own_idea')}
                >
                  Pitch Your Own Research Idea
                  <ArrowUpRight className="h-4 w-4" />
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {activeCohorts.map((cohort) => (
              <article
                key={cohort.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
              >
                <div>
                  <p className="font-mono text-xs text-[#1D4F91]">
                    {cohort.durationMonths} Months · {cohort.mode} ·{' '}
                    {cohort.sessionDays}
                  </p>
                  <h3 className="mt-2 font-editorial text-2xl font-semibold text-[#061129]">
                    {cohort.title}
                  </h3>
                  <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs">
                    <div>
                      <dt className="text-[#64748B]">Live Session Window</dt>
                      <dd className="mt-1 font-mono font-medium text-[#061129]">
                        {cohort.sessionTime}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Cohort Dates</dt>
                      <dd className="mt-1 font-mono font-medium text-[#061129]">
                        {cohort.cohortStartDate}
                        {cohort.cohortEndDate &&
                        cohort.cohortEndDate !== cohort.cohortStartDate
                          ? ` → ${cohort.cohortEndDate}`
                          : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Programme Fees</dt>
                      <dd className="mt-1 font-medium text-[#061129]">
                        {cohort.feeStructure}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Stipend Status</dt>
                      <dd className="mt-1 font-medium text-[#061129]">
                        {cohort.stipendStatus}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      navigate(`/apply?duration=${cohort.durationMonths}`)
                    }
                  >
                    Apply for {cohort.durationMonths}-Month Track
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-10 border border-[#E5DFD0] bg-[#FAF8F2] p-6 md:p-8">
          <p className="font-mono text-xs text-[#1D4F91]">
            Weekly Session Curriculum · Friday & Sunday · 7:00 PM – 9:00 PM
            Asia/Kolkata
          </p>
          <h3 className="mt-2 font-editorial text-xl font-medium text-[#061129]">
            Core Research Activities & Mentor Progress Reviews
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm text-[#334155]">
            {INTERNSHIP_ACTIVITIES.map((activity) => (
              <div
                key={activity}
                className="flex items-start gap-2 border border-[#E5DFD0] bg-white px-4 py-3 text-xs font-medium text-[#061129]"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4F91]" />
                <span>{activity}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Structured Enrollment Workflow */}
      <section className="border-y border-[#E5DFD0] bg-[#F3EFE6] py-16">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <SectionHeading
            kicker="Enrollment Workflow"
            title="From Application to Verified Research Credential"
          />
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {ENROLLMENT_STEPS.map((item) => (
              <div
                key={item.step}
                className="border border-[#E5DFD0] bg-white p-6"
              >
                <span className="font-mono text-xs text-[#1D4F91]">
                  {item.step}
                </span>
                <h3 className="mt-2 font-editorial text-lg font-medium text-[#061129]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Open Research Internship Tracks */}
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16">
        <SectionHeading
          kicker="Open Research Projects"
          title="Available Research Placements"
          description="Select any existing research track below or propose your own original research idea inside the application form."
          action={
            <Button
              variant="outline"
              onClick={() => navigate('/apply?mode=own_idea')}
            >
              Propose Your Own Research Idea
            </Button>
          }
        />

        {loading ? (
          <div className="mt-8 space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : openTracks.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              kicker="Cohort Intake"
              title="No open placements listed right now"
              description="Submit your own research idea or general internship application to be considered for the next cohort."
              action={
                <Button onClick={() => navigate('/apply')}>
                  Submit Internship Application
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {openTracks.map((track) => {
              const seats = Math.max(0, track.capacity - track.filledSeats);
              return (
                <article
                  key={track.id}
                  className="grid gap-6 border border-[#E5DFD0] bg-white p-6 lg:grid-cols-12"
                >
                  <div className="lg:col-span-7">
                    <p className="font-mono text-xs text-[#1D4F91]">
                      {track.domain} ·{' '}
                      {track.isFounderProject
                        ? 'Founder Track'
                        : track.isDraft
                          ? 'Open Draft'
                          : 'Verified Cohort'}{' '}
                      · {track.applicationStatus}
                    </p>
                    <h3 className="mt-2 font-editorial text-xl font-medium text-[#061129]">
                      {track.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                      {track.abstract}
                    </p>
                    <div className="mt-4 flex items-start gap-2 text-xs text-[#334155]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4F91]" />
                      <span>
                        <strong>Eligibility:</strong> {track.eligibility}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-5 border-t border-[#ECE7DA] pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
                    <StageProgressBar stage={track.stage} />

                    <dl className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <dt className="text-[#64748B]">Track Duration</dt>
                        <dd className="mt-1 flex items-center gap-1.5 font-mono font-medium text-[#061129] tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-[#1D4F91]" />
                          3 Months / 6 Months
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B]">Cohort Seats</dt>
                        <dd className="mt-1 flex items-center gap-1.5 font-mono font-medium text-[#061129] tabular-nums">
                          <Users className="h-3.5 w-3.5 text-[#9A7426]" />
                          {seats} / {track.capacity} open
                        </dd>
                      </div>
                    </dl>

                    <Button
                      variant="primary"
                      onClick={() => navigate(`/apply?project=${track.id}`)}
                    >
                      Apply to This Project
                      <ArrowUpRight className="h-4 w-4" />
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
