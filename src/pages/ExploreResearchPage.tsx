import { useEffect, useState } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout.tsx';
import {
  Button,
  EmptyState,
  Input,
  Select,
  Skeleton,
} from '../components/ui/Primitives.tsx';
import {
  ResearchCard,
  ResearchDetailDrawer,
} from '../components/research/ResearchCard.tsx';
import { ResearchKnowledgeGraph } from '../components/research/ResearchKnowledgeGraph.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import {
  APPLICATION_STATUSES,
  RESEARCH_DOMAINS,
  RESEARCH_STAGES,
  type ResearchProject,
} from '../types/research.ts';
import { cn, safeFetchJson } from '../lib/utils.ts';

export function ExploreResearchPage() {
  const { searchParams, navigate } = useRouter();
  const initialDomain = searchParams.get('domain') || 'All';

  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState(initialDomain);
  const [stage, setStage] = useState('All');
  const [status, setStatus] = useState('All');
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ResearchProject | null>(null);

  useEffect(() => {
    const paramDomain = searchParams.get('domain');
    if (paramDomain && paramDomain !== domain) {
      setDomain(paramDomain);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('search', query.trim());
        if (domain !== 'All') params.set('domain', domain);
        if (stage !== 'All') params.set('stage', stage);
        if (status !== 'All') params.set('status', status);

        const data = await safeFetchJson<{ projects?: ResearchProject[] }>(
          `/api/projects?${params.toString()}`,
          { projects: [] },
        );
        if (active) setProjects(data.projects ?? []);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load research catalog.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 120);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, domain, stage, status]);

  const hasFilters =
    query.trim() !== '' ||
    domain !== 'All' ||
    stage !== 'All' ||
    status !== 'All';

  const resetFilters = () => {
    setQuery('');
    setDomain('All');
    setStage('All');
    setStatus('All');
  };

  return (
    <PublicLayout>
      <section className="relative overflow-hidden border-b border-white/10 bg-[#061129] py-10 text-[#F8FAFC] sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[#C9A24B]/18 blur-3xl"
        />
        <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#DFBD69]">
            Research Discovery Catalog
          </p>
          <h1 className="mt-3 font-editorial text-3xl font-semibold tracking-tight md:text-5xl [text-wrap:balance]">
            Explore Active Research Tracks
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1] md:text-base">
            Filter verified projects by discipline, seven-stage progression,
            availability, and eligibility. Only real projects published by
            verified researchers and administrators appear here—zero dummy listings.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 sm:px-6 py-10">
        {/* Domain Segmented Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter projects by research domain"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-[#E5DFD0] pb-4 sm:flex-wrap sm:overflow-visible sm:pb-5"
        >
          {['All', ...RESEARCH_DOMAINS].map((d) => (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={domain === d}
              onClick={() => setDomain(d)}
              className={cn(
                'rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
                domain === d
                  ? 'bg-[#0B1F4B] text-[#FAF9F5]'
                  : 'bg-[#F3EFE6] text-[#475569] hover:bg-[#E6E2D8] hover:text-[#061129]',
              )}
            >
              {d}
            </button>
          ))}
        </div>

        {/* Search + Stage + Status Controls */}
        <div className="mt-5 grid gap-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#64748B]" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, abstract, domain, or eligibility..."
              aria-label="Search research projects"
              className="pl-10"
            />
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Filter by research stage"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
            >
              <option value="All">All 7 Research Stages</option>
              {RESEARCH_STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Filter by application status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="All">All Application Statuses</option>
              {APPLICATION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-1 flex items-center">
            {hasFilters && (
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={resetFilters}
                title="Reset all filters"
                className="w-full px-3"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between text-xs text-[#475569]">
          <span className="font-mono tabular-nums">
            {loading
              ? 'Loading catalog...'
              : `${projects.length} ${projects.length === 1 ? 'record' : 'records'} displayed`}
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-[#1D4F91] hover:underline cursor-pointer"
            >
              Clear active filters
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
              >
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-7 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              kicker={hasFilters ? 'No Matching Records' : 'Live Research Catalog'}
              title={
                hasFilters
                  ? 'No research projects matched your filters'
                  : 'No active research listings right now'
              }
              description={
                hasFilters
                  ? 'Try broadening your domain, stage, or keyword query to view available research tracks.'
                  : 'Zero dummy listings here. Verified researchers and admins publish real tracks directly from the portals—or pitch your own original research idea.'
              }
              action={
                hasFilters ? (
                  <Button variant="primary" onClick={resetFilters}>
                    Reset Filters
                  </Button>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    <Button variant="primary" onClick={() => navigate('/apply?mode=own_idea')}>
                      Pitch Your Own Research Idea
                    </Button>
                    <Button variant="outline" onClick={() => navigate('/auth')}>
                      Sign In as Researcher
                    </Button>
                  </div>
                )
              }
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ResearchCard
                key={project.id}
                project={project}
                onInspect={(p) => setSelected(p)}
                onApply={(p) => navigate(`/apply?project=${p.id}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Public Open Science Research Knowledge Graph */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-6 pb-16">
        <ResearchKnowledgeGraph compact />
      </section>

      <ResearchDetailDrawer
        project={selected}
        onClose={() => setSelected(null)}
        onApply={(p) => {
          setSelected(null);
          navigate(`/apply?project=${p.id}`);
        }}
      />
    </PublicLayout>
  );
}
