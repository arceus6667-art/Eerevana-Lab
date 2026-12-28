import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout.tsx';
import {
  Button,
  EditorialImage,
  EmptyState,
  SectionHeading,
  Skeleton,
  StageProgressBar,
} from '../components/ui/Primitives.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import { EDITORIAL_ASSETS } from '../lib/assets.ts';
import { safeFetchJson } from '../lib/utils.ts';
import type { PublicationOrBook } from '../types/research.ts';

interface PublicPerson {
  id: number;
  fullName: string;
  affiliationNote: string | null;
  bio: string | null;
  domains: string[];
  internDistinction?: string | null;
}

export function ResearchLibraryPage() {
  const { navigate } = useRouter();
  const [items, setItems] = useState<PublicationOrBook[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    safeFetchJson<{ items?: PublicationOrBook[] }>('/api/publications', {
      items: [],
    })
      .then((data) => {
        if (active) setItems(data.items ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const briefs = items.filter((i) => i.entryType === 'Library Brief');

  return (
    <PublicLayout>
      <section className="border-b border-[#E5DFD0] bg-[#0B1F4B] py-14 text-[#FAF9F5] pattern-grid-dark">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <p className="font-mono text-xs text-[#DFBD69]">
            Open Methodological Repository
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-medium md:text-4xl">
            Research Library
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
            Methodological protocols, reproducibility checklists, open reading
            lists, and working briefs maintained by Eerevna Labs contributors.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-14">
        <SectionHeading
          kicker="Working Briefs & Standards"
          title="Reference Guides & Methodological Notes"
          action={
            <Button variant="outline" onClick={() => navigate('/explore')}>
              Browse Research Projects
              <ArrowRight className="h-4 w-4" />
            </Button>
          }
        />

        <div className="mt-8 space-y-5">
          {loading ? (
            <Skeleton className="h-36 w-full" />
          ) : briefs.length === 0 ? (
            <EmptyState
              kicker="Library Archive"
              title="No published library briefs yet"
              description="Verified researchers can submit open methodological notes and study guides through the Researcher Portal."
            />
          ) : (
            briefs.map((item) => (
              <article
                key={item.id}
                className="border border-[#E5DFD0] bg-white p-6"
              >
                <p className="font-mono text-xs text-[#9A7426]">
                  {item.domain} ·{' '}
                  {item.isDraft ? 'Working Draft Reference' : 'Verified Brief'} ·{' '}
                  {item.stage}
                </p>
                <h2 className="mt-2 font-editorial text-2xl font-medium text-[#061129]">
                  {item.title}
                </h2>
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#475569]">
                  {item.summary}
                </p>
                <p className="mt-4 font-mono text-xs text-[#64748B]">
                  {item.contributorLabel}
                </p>
              </article>
            ))
          )}
        </div>
      </section>
    </PublicLayout>
  );
}

export function PublicationsPage() {
  const { navigate } = useRouter();
  const [items, setItems] = useState<PublicationOrBook[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    safeFetchJson<{ items?: PublicationOrBook[] }>(
      '/api/publications?type=Publication',
      { items: [] },
    )
      .then((data) => {
        if (active) setItems(data.items ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout>
      <section className="border-b border-[#E5DFD0] bg-[#0B1F4B] py-14 text-[#FAF9F5] pattern-grid-dark">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <p className="font-mono text-xs text-[#DFBD69]">
            Verified Scientific Output
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-medium md:text-4xl">
            Publications
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
            Peer-reviewed articles, empirical datasets, and verified working
            papers produced through Eerevna Labs collaborations. No synthetic or
            placeholder citations are published here.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-14">
        {loading ? (
          <Skeleton className="h-44 w-full" />
        ) : items.length === 0 ? (
          <EmptyState
            kicker="Peer-Review Integrity Policy"
            title="No verified publications released yet"
            description="Eerevna Labs strictly prohibits fabricated papers or placeholder DOIs. As active research projects progress through Manuscript Preparation and Under Review, verified publications will appear here automatically."
            action={
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => navigate('/explore')}>
                  Explore Ongoing Research
                </Button>
                <Button variant="outline" onClick={() => navigate('/books')}>
                  View Book Development Tracks
                </Button>
              </div>
            }
          />
        ) : (
          <div className="space-y-6">
            {items.map((pub) => (
              <article
                key={pub.id}
                className="border border-[#E5DFD0] bg-white p-6"
              >
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#475569]">
                  <span className="text-[#9A7426] font-medium">
                    {pub.domain}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {pub.isVerified ? 'Verified Publication' : 'Draft Manuscript'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{pub.stage}</span>
                </div>
                <h2 className="mt-2 font-editorial text-2xl font-medium text-[#061129]">
                  {pub.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  {pub.summary}
                </p>
                <p className="mt-4 text-xs text-[#64748B]">
                  {pub.contributorLabel}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}

export function BooksPage() {
  const { navigate } = useRouter();
  const [books, setBooks] = useState<PublicationOrBook[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    safeFetchJson<{ items?: PublicationOrBook[] }>(
      '/api/publications?type=Book',
      { items: [] },
    )
      .then((data) => {
        if (active) setBooks(data.items ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout>
      <section className="border-b border-[#E5DFD0] bg-[#0B1F4B] py-14 text-[#FAF9F5] pattern-grid-dark">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <p className="font-mono text-xs text-[#DFBD69]">
            Collaborative Academic Publishing
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-medium md:text-4xl">
            Books & Monographs
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
            Structured book development tracks uniting domain editors, chapter
            authors, technical reviewers, and publishing partners.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <EditorialImage
              src={EDITORIAL_ASSETS.monographBooks}
              alt="Academic cloth-bound monographs and geometric drafting tools"
              caption="Structured monograph authoring with transparent contributor attribution."
              aspectClass="aspect-[4/3]"
            />
            <div className="mt-6 border border-[#E5DFD0] bg-[#F3EFE6] p-6">
              <h2 className="font-editorial text-lg font-medium text-[#061129]">
                Partner as an Editor or Publisher
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                Independent scholars and academic publishers can initiate book
                outlines or join editorial boards via our Contact or Researcher
                Portal workflows.
              </p>
              <Button
                variant="primary"
                size="sm"
                className="mt-4"
                onClick={() => navigate('/contact')}
              >
                Propose a Book Collaboration
              </Button>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <SectionHeading
              kicker="Active Editorial Outlines"
              title="Books in Development"
            />
            {loading ? (
              <Skeleton className="h-44 w-full" />
            ) : books.length === 0 ? (
              <EmptyState
                kicker="Monograph Pipeline"
                title="No book development tracks currently open"
                description="Verified researchers and administrators can add new collaborative book proposals from the portal."
              />
            ) : (
              books.map((book) => (
                <article
                  key={book.id}
                  className="border border-[#E5DFD0] bg-white p-6 space-y-4"
                >
                  <div className="font-mono text-xs text-[#9A7426]">
                    {book.domain} ·{' '}
                    {book.isDraft ? 'Development Draft' : 'Verified Edition'}
                  </div>
                  <h3 className="font-editorial text-2xl font-medium text-[#061129]">
                    {book.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#475569]">
                    {book.summary}
                  </p>
                  <StageProgressBar stage={book.stage} />
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE7DA] pt-3 text-xs text-[#64748B]">
                    <span>{book.contributorLabel}</span>
                    {book.targetRelease && (
                      <span className="font-mono">{book.targetRelease}</span>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

export function ResearchersPage() {
  const { navigate } = useRouter();
  const [researchers, setResearchers] = useState<PublicPerson[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    safeFetchJson<{ researchers?: PublicPerson[] }>('/api/researchers', {
      researchers: [],
    })
      .then((data) => {
        if (active) setResearchers(data.researchers ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout>
      <section className="relative overflow-hidden border-b border-white/10 bg-[#061129] py-16 text-[#F8FAFC]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#DFBD69]">
                Verified Scholarly Directory
              </p>
              <h1 className="mt-2 font-editorial text-3xl font-semibold md:text-5xl">
                Verified Researchers
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
                Independent researchers, principal investigators, publishers,
                and academic mentors verified by Eerevna Labs administration.
              </p>
            </div>
            <Button
              variant="ivory"
              onClick={() => navigate('/register-researcher')}
            >
              Register as a Researcher
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-14">
        {loading ? (
          <Skeleton className="h-44 w-full" />
        ) : researchers.length === 0 ? (
          <EmptyState
            kicker="Authentic Directory Policy"
            title="Founding researcher verification is currently open"
            description="Eerevna Labs does not display fabricated researcher profiles or unverified institutional affiliations. Independent researchers and institutional faculty can register for identity verification and lead structured research cohorts."
            action={
              <Button onClick={() => navigate('/register-researcher')}>
                Apply for Researcher Verification
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {researchers.map((person) => (
              <article
                key={person.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all hover:shadow-lg"
              >
                <p className="font-mono text-xs text-[#15803D]">
                  Verified Researcher
                </p>
                <h2 className="mt-2 font-editorial text-xl font-semibold text-[#061129]">
                  {person.fullName}
                </h2>
                {person.affiliationNote && (
                  <p className="mt-1 text-xs text-[#64748B]">
                    {person.affiliationNote}
                  </p>
                )}
                {person.bio && (
                  <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                    {person.bio}
                  </p>
                )}
                {person.domains.length > 0 && (
                  <p className="mt-4 font-mono text-xs text-[#1D4F91]">
                    {person.domains.join(' · ')}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}

export function HallOfExcellencePage() {
  const { navigate } = useRouter();
  const [interns, setInterns] = useState<PublicPerson[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    safeFetchJson<{ interns?: PublicPerson[] }>('/api/interns/featured', {
      interns: [],
    })
      .then((data) => {
        if (active) setInterns(data.interns ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout>
      <section className="border-b border-[#E5DFD0] bg-[#0B1F4B] py-14 text-[#FAF9F5] pattern-grid-dark">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <p className="font-mono text-xs text-[#DFBD69]">
            Consent-Governed Academic Recognition
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-medium md:text-4xl">
            Hall of Excellence
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
            Recognizing research interns and fellows who demonstrated rigorous
            empirical scholarship and explicitly opted into public listing.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-14">
        {loading ? (
          <Skeleton className="h-44 w-full" />
        ) : interns.length === 0 ? (
          <EmptyState
            kicker="Consent-First Registry"
            title="No public honorees listed yet"
            description="Only authentic fellows who explicitly enable public recognition consent inside their Intern Portal appear here. No fabricated names or placeholder awards are ever published."
            action={
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => navigate('/portal/intern')}>
                  Open Intern Portal
                </Button>
                <Button variant="outline" onClick={() => navigate('/verify')}>
                  Verify a Credential
                </Button>
              </div>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {interns.map((intern) => (
              <article
                key={intern.id}
                className="border border-[#E5DFD0] bg-white p-6"
              >
                <p className="font-mono text-xs text-[#1D4F91]">
                  {intern.internDistinction || 'Commended Research Intern'}
                </p>
                <h2 className="mt-2 font-editorial text-xl font-medium text-[#061129]">
                  {intern.fullName}
                </h2>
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
                {intern.domains.length > 0 && (
                  <p className="mt-4 font-mono text-xs text-[#9A7426]">
                    {intern.domains.join(' · ')}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
