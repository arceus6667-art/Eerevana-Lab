import { ArrowUpRight, Clock, Users, X, BookOpen } from 'lucide-react';
import type { ResearchProject } from '../../types/research.ts';
import { Button, StageProgressBar } from '../ui/Primitives.tsx';
import { cn } from '../../lib/utils.ts';

function getStatusAccent(status: ResearchProject['applicationStatus']) {
  switch (status) {
    case 'Open':
      return 'text-[#15803D]';
    case 'Closing Soon':
      return 'text-[#B45309]';
    case 'Closed':
      return 'text-[#B91C1C]';
    default:
      return 'text-[#5B4B8A]';
  }
}

export function ResearchCard({
  project,
  onInspect,
  onApply,
}: {
  project: ResearchProject;
  onInspect: (project: ResearchProject) => void;
  onApply: (project: ResearchProject) => void;
}) {
  const remainingSeats = Math.max(0, project.capacity - project.filledSeats);

  return (
    <article className="flex h-full flex-col justify-between border border-[#E2DFD7] bg-white p-6 transition-colors duration-150 hover:border-[#0C1427]/40">
      <div>
        {/* Zero-pill unboxed typographic metadata kicker */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-[#475569]">
          <span className="font-medium text-[#5B4B8A]">{project.domain}</span>
          <span aria-hidden="true">·</span>
          <span>
            {project.isFounderProject
              ? 'Founder Project Draft'
              : project.isDraft
                ? 'Draft Seed Record'
                : 'Verified Research'}
          </span>
          <span aria-hidden="true">·</span>
          <span className={cn('font-medium', getStatusAccent(project.applicationStatus))}>
            {project.applicationStatus}
          </span>
        </div>

        <h3 className="mt-3 font-editorial text-xl font-medium leading-snug text-[#060B18] [text-wrap:balance]">
          <button
            type="button"
            onClick={() => onInspect(project)}
            className="text-left transition-colors hover:text-[#0891B2] cursor-pointer"
          >
            {project.title}
          </button>
        </h3>

        <p className="mt-2 text-xs text-[#64748B]">
          Lead: <span className="text-[#334155]">{project.researcherDisplay}</span>
        </p>

        <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-[#475569]">
          {project.abstract}
        </p>
      </div>

      <div className="mt-6 space-y-5 border-t border-[#ECE9E1] pt-5">
        <StageProgressBar stage={project.stage} />

        <dl className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <dt className="text-[#64748B]">Internship Duration</dt>
            <dd className="mt-0.5 flex items-center gap-1.5 font-mono font-medium text-[#0F172A] tabular-nums">
              <Clock className="h-3.5 w-3.5 text-[#0891B2]" />
              {project.internshipDuration}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Capacity</dt>
            <dd className="mt-0.5 flex items-center gap-1.5 font-mono font-medium text-[#0F172A] tabular-nums">
              <Users className="h-3.5 w-3.5 text-[#5B4B8A]" />
              {remainingSeats} / {project.capacity} seats open
            </dd>
          </div>
        </dl>

        <div className="text-xs text-[#475569]">
          <span className="font-medium text-[#0F172A]">Eligibility: </span>
          <span className="line-clamp-2">{project.eligibility}</span>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onInspect(project)}
            className="flex-1"
          >
            Inspect Brief
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={project.applicationStatus === 'Closed'}
            onClick={() => onApply(project)}
            className="flex-1"
          >
            {project.applicationStatus === 'Closed' ? 'Closed' : 'Apply'}
            {project.applicationStatus !== 'Closed' && (
              <ArrowUpRight className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </div>
    </article>
  );
}

export function ResearchDetailDrawer({
  project,
  onClose,
  onApply,
}: {
  project: ResearchProject | null;
  onClose: () => void;
  onApply: (project: ResearchProject) => void;
}) {
  if (!project) return null;
  const remainingSeats = Math.max(0, project.capacity - project.filledSeats);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="research-brief-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#060B18]/70"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-[#E2DFD7] bg-[#FAF9F6] text-[#0F172A]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2DFD7] bg-[#FAF9F6] px-6 py-4 md:px-8">
          <div className="font-mono text-xs text-[#5B4B8A]">
            {project.domain} ·{' '}
            {project.isFounderProject
              ? 'Founder Project Draft'
              : project.isDraft
                ? 'Editable Draft Record'
                : 'Verified Project'}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close research brief"
            className="inline-flex h-9 w-9 items-center justify-center border border-[#D4CFC3] text-[#0F172A] hover:bg-[#F3F0E8] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-8 p-6 md:p-8">
          <div>
            <h2
              id="research-brief-title"
              className="font-editorial text-2xl font-medium leading-tight text-[#060B18] md:text-3xl [text-wrap:balance]"
            >
              {project.title}
            </h2>
            <p className="mt-3 text-sm text-[#475569]">
              Research Lead:{' '}
              <span className="font-medium text-[#0F172A]">
                {project.researcherDisplay}
              </span>
            </p>
          </div>

          <div className="border-y border-[#E2DFD7] py-5">
            <StageProgressBar stage={project.stage} />
          </div>

          <div>
            <h3 className="font-mono text-xs text-[#5B4B8A]">Abstract</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#334155]">
              {project.abstract}
            </p>
          </div>

          {project.methodologyNote && (
            <div>
              <h3 className="font-mono text-xs text-[#5B4B8A]">
                Methodology & Scope Note
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#334155]">
                {project.methodologyNote}
              </p>
            </div>
          )}

          <dl className="grid gap-5 border-t border-[#E2DFD7] pt-6 sm:grid-cols-2">
            <div>
              <dt className="font-mono text-xs text-[#64748B]">
                Internship Duration
              </dt>
              <dd className="mt-1 text-sm font-medium text-[#060B18] tabular-nums">
                {project.internshipDuration}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-[#64748B]">
                Application Status
              </dt>
              <dd
                className={cn(
                  'mt-1 text-sm font-medium',
                  getStatusAccent(project.applicationStatus),
                )}
              >
                {project.applicationStatus}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-[#64748B]">
                Cohort Capacity
              </dt>
              <dd className="mt-1 font-mono text-sm font-medium text-[#060B18] tabular-nums">
                {remainingSeats} open of {project.capacity} seats
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-[#64748B]">Record Status</dt>
              <dd className="mt-1 text-sm font-medium text-[#060B18]">
                {project.isDraft
                  ? 'Draft (Editable by Verified Researchers & Admins)'
                  : 'Published & Active'}
              </dd>
            </div>
          </dl>

          <div className="border border-[#E2DFD7] bg-white p-5">
            <div className="flex items-center gap-2 font-mono text-xs text-[#0891B2]">
              <BookOpen className="h-3.5 w-3.5" />
              Eligibility Criteria
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#334155]">
              {project.eligibility}
            </p>
          </div>
        </div>

        <div className="sticky bottom-0 flex items-center justify-between gap-4 border-t border-[#E2DFD7] bg-[#FAF9F6] px-6 py-4 md:px-8">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={project.applicationStatus === 'Closed'}
            onClick={() => onApply(project)}
          >
            {project.applicationStatus === 'Closed'
              ? 'Applications Closed'
              : 'Apply to This Research Track'}
            {project.applicationStatus !== 'Closed' && (
              <ArrowUpRight className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
