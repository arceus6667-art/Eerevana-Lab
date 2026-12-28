import React, { useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  HelpCircle,
  Plus,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Button,
  EmptyState,
  Input,
  Label,
  Select,
  Textarea,
} from '../../ui/Primitives.tsx';
import { ResearcherRegistrationForm } from '../../researcher/ResearcherRegistrationForm.tsx';
import { authFetch } from '../../../lib/firebase.ts';
import { PrivacyAndProtectedVaultPanel } from '../PrivacyAndProtectedVaultPanel.tsx';
import {
  BOOK_MANUSCRIPT_STATUSES,
  CHAPTER_EDITORIAL_STATUSES,
  RESEARCH_DOMAINS,
  type BookChapterRecord,
  type BookManuscriptStatus,
  type BookProjectRecord,
  type ChapterEditorialStatus,
  type ResearchDomain,
  type ResearchProject,
  type SupportTicket,
} from '../../../types/research.ts';
import type { DirectoryUser } from './MentorshipPanel.tsx';

export interface ResearcherDashboardData {
  summary: {
    totalProjects: number;
    approvedProjects: number;
    draftOrPendingProjects: number;
    openInternshipTracks: number;
    totalApplications: number;
    shortlistedApplicants: number;
    activeInterns: number;
    totalTasks: number;
    pendingTaskReviews: number;
    approvedTasks: number;
    bookProjectsCount: number;
    creditRecordsCount: number;
    openDisputesCount: number;
    unreadNotifications: number;
  };
  projectsByStage: Array<{ stage: string; count: number }>;
  applicationsByStatus: Array<{ status: string; count: number }>;
  tasksByStatus: Array<{ status: string; count: number }>;
  creditRoleDistribution: Array<{ role: string; count: number }>;
}

export function BooksAndManuscriptsView({
  books,
  projects,
  usersDirectory,
  onRefresh,
  onNotify,
}: {
  books: BookProjectRecord[];
  projects: ResearchProject[];
  usersDirectory: DirectoryUser[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [domain, setDomain] = useState<ResearchDomain>('Interdisciplinary');
  const [linkedProjectId, setLinkedProjectId] = useState('');
  const [targetPublisher, setTargetPublisher] = useState('');
  const [isbnOrMetadata, setIsbnOrMetadata] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [referencesText, setReferencesText] = useState('');
  const [creatingBook, setCreatingBook] = useState(false);

  const [expandedBookId, setExpandedBookId] = useState<number | null>(
    books[0]?.id ?? null,
  );

  // Add Chapter form state
  const [chNum, setChNum] = useState(1);
  const [chTitle, setChTitle] = useState('');
  const [chAssignee, setChAssignee] = useState('');
  const [chAbstract, setChAbstract] = useState('');
  const [chUrl, setChUrl] = useState('');
  const [chRefs, setChRefs] = useState('');
  const [addingChapter, setAddingChapter] = useState(false);

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingBook(true);
    try {
      const res = await authFetch('/api/researcher/books', {
        method: 'POST',
        body: JSON.stringify({
          title,
          subtitle: subtitle || null,
          domain,
          linkedProjectId: linkedProjectId ? Number(linkedProjectId) : null,
          synopsis,
          targetPublisher: targetPublisher || null,
          isbnOrMetadata: isbnOrMetadata || null,
          referencesText,
          manuscriptStatus: 'Proposal',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Could not create book project.');
        return;
      }
      setTitle('');
      setSubtitle('');
      setTargetPublisher('');
      setIsbnOrMetadata('');
      setSynopsis('');
      setReferencesText('');
      setExpandedBookId(data.book.id);
      onNotify('Book project created with chapter planning workspace.');
      await onRefresh();
    } finally {
      setCreatingBook(false);
    }
  };

  const handleUpdateBookStatus = async (
    bookId: number,
    manuscriptStatus: BookManuscriptStatus,
  ) => {
    const res = await authFetch(`/api/researcher/books/${bookId}`, {
      method: 'PATCH',
      body: JSON.stringify({ manuscriptStatus }),
    });
    if (res.ok) {
      onNotify(`Book manuscript status updated to ${manuscriptStatus}.`);
      await onRefresh();
    }
  };

  const handleAddChapter = async (e: React.FormEvent, bookId: number) => {
    e.preventDefault();
    setAddingChapter(true);
    try {
      const res = await authFetch(`/api/researcher/books/${bookId}/chapters`, {
        method: 'POST',
        body: JSON.stringify({
          chapterNumber: Number(chNum),
          title: chTitle,
          assignedUserId: chAssignee ? Number(chAssignee) : null,
          abstract: chAbstract,
          manuscriptUrl: chUrl || null,
          referencesText: chRefs,
          editorialStatus: chAssignee ? 'Assigned' : 'Planned',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Could not add chapter.');
        return;
      }
      setChNum((n) => n + 1);
      setChTitle('');
      setChAbstract('');
      setChUrl('');
      setChRefs('');
      onNotify(`Chapter ${data.chapter.chapterNumber} added to book plan.`);
      await onRefresh();
    } finally {
      setAddingChapter(false);
    }
  };

  const handleUpdateChapter = async (
    bookId: number,
    chapter: BookChapterRecord,
    editorialStatus: ChapterEditorialStatus,
    editorialFeedback: string,
    wordCount: number,
  ) => {
    const res = await authFetch(
      `/api/researcher/books/${bookId}/chapters/${chapter.id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          editorialStatus,
          editorialFeedback: editorialFeedback || null,
          wordCount,
        }),
      },
    );
    if (res.ok) {
      onNotify(`Chapter ${chapter.chapterNumber} editorial review saved.`);
      await onRefresh();
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#9A7426]">
          Monographs & Edited Volumes · Chapter Assignment · Editorial Review
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Manuscripts & Book Development Module
        </h1>
      </div>

      {/* Create Book Project */}
      <form
        onSubmit={(e) => void handleCreateBook(e)}
        className="space-y-4 border border-[#E5DFD0] bg-white p-6"
      >
        <div className="flex items-center gap-2 font-mono text-xs text-[#1D4F91]">
          <BookOpen className="h-3.5 w-3.5" />
          Initiate Book / Monograph Project
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="bk-title">Book Title *</Label>
            <Input
              id="bk-title"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title of monograph or edited research volume"
            />
          </div>
          <div>
            <Label htmlFor="bk-sub">Subtitle (Optional)</Label>
            <Input
              id="bk-sub"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="bk-domain">Domain *</Label>
            <Select
              id="bk-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value as ResearchDomain)}
            >
              {RESEARCH_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="bk-proj">Linked Research Project (Optional)</Label>
            <Select
              id="bk-proj"
              value={linkedProjectId}
              onChange={(e) => setLinkedProjectId(e.target.value)}
            >
              <option value="">Standalone Book Project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="bk-pub">Target Publisher / Imprint</Label>
            <Input
              id="bk-pub"
              value={targetPublisher}
              onChange={(e) => setTargetPublisher(e.target.value)}
              placeholder="e.g. Academic Press, Springer, Independent Monograph"
            />
          </div>
          <div>
            <Label htmlFor="bk-meta">ISBN / Publication Metadata</Label>
            <Input
              id="bk-meta"
              value={isbnOrMetadata}
              onChange={(e) => setIsbnOrMetadata(e.target.value)}
              placeholder="Edition, series, or planned ISBN / DOI metadata"
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="bk-syn">Book Synopsis & Editorial Scope *</Label>
            <Textarea
              id="bk-syn"
              required
              minLength={15}
              rows={3}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="bk-refs">Shared Reference Bibliography</Label>
            <Textarea
              id="bk-refs"
              rows={2}
              value={referencesText}
              onChange={(e) => setReferencesText(e.target.value)}
              placeholder="Core bibliographic references or citation style notes (APA / IEEE / BibTeX)"
            />
          </div>
        </div>
        <Button type="submit" disabled={creatingBook}>
          <Plus className="h-4 w-4" />
          {creatingBook ? 'Creating Book Project...' : 'Create Book Project'}
        </Button>
      </form>

      {/* Book Projects & Chapter Boards */}
      {books.length === 0 ? (
        <EmptyState
          kicker="No Book Projects"
          title="No book manuscripts initiated yet"
          description="Create a book project above to plan chapters, assign authors, manage references, and track editorial review."
        />
      ) : (
        <div className="space-y-6">
          {books.map((book) => {
            const isExpanded = expandedBookId === book.id;
            const totalWords = book.chapters.reduce(
              (sum, ch) => sum + (ch.wordCount || 0),
              0,
            );
            return (
              <article
                key={book.id}
                className="border border-[#E5DFD0] bg-white p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-2xl space-y-1">
                    <p className="font-mono text-xs text-[#9A7426]">
                      {book.domain} · {book.chapters.length} Chapters ·{' '}
                      {totalWords.toLocaleString()} Words
                      {book.targetPublisher ? ` · ${book.targetPublisher}` : ''}
                    </p>
                    <h2 className="font-editorial text-2xl font-medium text-[#061129]">
                      {book.title}
                    </h2>
                    {book.subtitle && (
                      <p className="text-sm text-[#475569]">{book.subtitle}</p>
                    )}
                    {book.isbnOrMetadata && (
                      <p className="font-mono text-xs text-[#64748B]">
                        Metadata: {book.isbnOrMetadata}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      aria-label="Book manuscript status"
                      value={book.manuscriptStatus}
                      onChange={(e) =>
                        void handleUpdateBookStatus(
                          book.id,
                          e.target.value as BookManuscriptStatus,
                        )
                      }
                      className="h-9 text-xs"
                    >
                      {BOOK_MANUSCRIPT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setExpandedBookId(isExpanded ? null : book.id)
                      }
                    >
                      {isExpanded ? 'Hide Chapters' : 'Manage Chapters'}
                    </Button>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#334155]">
                  {book.synopsis}
                </p>

                {isExpanded && (
                  <div className="space-y-5 border-t border-[#ECE7DA] pt-5">
                    {/* Chapter List */}
                    <div className="space-y-3">
                      <p className="font-mono text-xs text-[#1D4F91]">
                        Chapter Plan & Editorial Review ({book.chapters.length})
                      </p>
                      {book.chapters.length === 0 ? (
                        <p className="text-xs text-[#64748B]">
                          No chapters planned yet. Add Chapter 1 below.
                        </p>
                      ) : (
                        book.chapters.map((ch) => (
                          <ChapterReviewRow
                            key={ch.id}
                            bookId={book.id}
                            chapter={ch}
                            onSave={handleUpdateChapter}
                          />
                        ))
                      )}
                    </div>

                    {/* Add Chapter Form */}
                    <form
                      onSubmit={(e) => void handleAddChapter(e, book.id)}
                      className="space-y-3 border border-[#E5DFD0] bg-[#FAF9F5] p-4"
                    >
                      <p className="font-mono text-xs text-[#9A7426]">
                        Plan & Assign New Chapter
                      </p>
                      <div className="grid gap-3 md:grid-cols-12">
                        <div className="md:col-span-2">
                          <Label>Ch. #</Label>
                          <Input
                            type="number"
                            min={1}
                            required
                            value={chNum}
                            onChange={(e) => setChNum(Number(e.target.value))}
                          />
                        </div>
                        <div className="md:col-span-6">
                          <Label>Chapter Title *</Label>
                          <Input
                            required
                            minLength={2}
                            value={chTitle}
                            onChange={(e) => setChTitle(e.target.value)}
                          />
                        </div>
                        <div className="md:col-span-4">
                          <Label>Assign Author (Optional)</Label>
                          <Select
                            value={chAssignee}
                            onChange={(e) => setChAssignee(e.target.value)}
                          >
                            <option value="">Unassigned</option>
                            {usersDirectory.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.fullName} ({u.role})
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div className="md:col-span-6">
                          <Label>Chapter Abstract / Outline</Label>
                          <Input
                            value={chAbstract}
                            onChange={(e) => setChAbstract(e.target.value)}
                          />
                        </div>
                        <div className="md:col-span-6">
                          <Label>Draft Manuscript URL (Optional)</Label>
                          <Input
                            type="url"
                            value={chUrl}
                            onChange={(e) => setChUrl(e.target.value)}
                            placeholder="https://..."
                          />
                        </div>
                        <div className="md:col-span-12">
                          <Label>Chapter References</Label>
                          <Input
                            value={chRefs}
                            onChange={(e) => setChRefs(e.target.value)}
                            placeholder="Key citations for this chapter"
                          />
                        </div>
                      </div>
                      <Button size="sm" type="submit" disabled={addingChapter}>
                        <Plus className="h-3.5 w-3.5" />
                        {addingChapter ? 'Adding...' : 'Add Chapter'}
                      </Button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ChapterReviewRow({
  bookId,
  chapter,
  onSave,
}: {
  bookId: number;
  chapter: BookChapterRecord;
  onSave: (
    bookId: number,
    chapter: BookChapterRecord,
    editorialStatus: ChapterEditorialStatus,
    editorialFeedback: string,
    wordCount: number,
  ) => Promise<void>;
}) {
  const [status, setStatus] = useState<ChapterEditorialStatus>(
    chapter.editorialStatus,
  );
  const [feedback, setFeedback] = useState(chapter.editorialFeedback || '');
  const [wordCount, setWordCount] = useState(chapter.wordCount || 0);
  const [saving, setSaving] = useState(false);

  return (
    <div className="border border-[#E5DFD0] bg-white p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[#9A7426]">
            Chapter {chapter.chapterNumber} · Author: {chapter.assignedAuthorName}{' '}
            · {chapter.wordCount.toLocaleString()} words
          </p>
          <p className="mt-0.5 text-sm font-medium text-[#061129]">
            {chapter.title}
          </p>
        </div>
        {chapter.manuscriptUrl && (
          <a
            href={chapter.manuscriptUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[#1D4F91] underline"
          >
            Draft Link
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
      {chapter.abstract && (
        <p className="text-[#475569]">{chapter.abstract}</p>
      )}
      <div className="grid gap-2 md:grid-cols-12">
        <div className="md:col-span-3">
          <Select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as ChapterEditorialStatus)
            }
          >
            {CHAPTER_EDITORIAL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
        <div className="md:col-span-2">
          <Input
            type="number"
            min={0}
            value={wordCount}
            onChange={(e) => setWordCount(Number(e.target.value))}
            placeholder="Words"
          />
        </div>
        <div className="md:col-span-5">
          <Input
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Editorial review comments"
          />
        </div>
        <div className="md:col-span-2">
          <Button
            size="sm"
            className="w-full"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              await onSave(bookId, chapter, status, feedback, wordCount);
              setSaving(false);
            }}
          >
            {saving ? 'Saving' : 'Save'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ResearchAnalyticsView({
  dashboard,
}: {
  dashboard: ResearcherDashboardData | null;
}) {
  if (!dashboard) {
    return (
      <EmptyState
        kicker="Research Analytics"
        title="Analytics telemetry unavailable"
        description="Real PostgreSQL metrics will populate as soon as your researcher dashboard finishes loading."
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#1D4F91]">
          Live PostgreSQL Queries · Scoped to Your Authorized Portfolio
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Research Analytics & Mentorship Metrics
        </h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total Authorized Projects',
            value: dashboard.summary.totalProjects,
          },
          {
            label: 'Active Interns Mentored',
            value: dashboard.summary.activeInterns,
          },
          {
            label: 'Tasks Approved / Total',
            value: `${dashboard.summary.approvedTasks}/${dashboard.summary.totalTasks}`,
          },
          {
            label: 'CRediT Ledger Entries',
            value: dashboard.summary.creditRecordsCount,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="border border-[#E5DFD0] bg-white p-5 space-y-1"
          >
            <p className="font-mono text-xs text-[#64748B]">{kpi.label}</p>
            <p className="font-editorial text-3xl font-medium text-[#061129] tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="border border-[#E5DFD0] bg-white p-6 space-y-4">
          <h2 className="font-editorial text-lg font-medium text-[#061129]">
            Projects by Seven-Stage Progression
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboard.projectsByStage}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DA" />
                <XAxis
                  dataKey="stage"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={52}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0B1F4B" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border border-[#E5DFD0] bg-white p-6 space-y-4">
          <h2 className="font-editorial text-lg font-medium text-[#061129]">
            CRediT Contribution Role Distribution
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboard.creditRoleDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DA" />
                <XAxis
                  dataKey="role"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={58}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#9A7426" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border border-[#E5DFD0] bg-white p-6 space-y-4">
          <h2 className="font-editorial text-lg font-medium text-[#061129]">
            Application Funnel Breakdown
          </h2>
          {dashboard.applicationsByStatus.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              No applications received for your authorized projects yet.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard.applicationsByStatus}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DA" />
                  <XAxis
                    dataKey="status"
                    tick={{ fontSize: 10, fill: '#475569' }}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1D4F91" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="border border-[#E5DFD0] bg-white p-6 space-y-4">
          <h2 className="font-editorial text-lg font-medium text-[#061129]">
            Mentored Task Lifecycle Status
          </h2>
          {dashboard.tasksByStatus.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              No mentee tasks assigned yet.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard.tasksByStatus}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DA" />
                  <XAxis
                    dataKey="status"
                    tick={{ fontSize: 10, fill: '#475569' }}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0F172A" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ResearcherProfileView() {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#9A7426]">
          Scholarly Credentials, Identity Links & Affiliation Verification
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Research Profile & Verification Record
        </h1>
      </div>
      <div className="border border-[#E5DFD0] bg-white p-6 md:p-8">
        <ResearcherRegistrationForm embeddedInPortal />
      </div>
    </div>
  );
}

export function ResearcherSupportView({
  tickets,
  onRefresh,
  onNotify,
}: {
  tickets: SupportTicket[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('Project Governance');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await authFetch('/api/support', {
        method: 'POST',
        body: JSON.stringify({ subject, category, message }),
      });
      if (res.ok) {
        setSubject('');
        setMessage('');
        onNotify('Support request submitted to Eerevna Labs administration.');
        await onRefresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#1D4F91]">
          Researcher Governance Desk · Editorial & Scheduling Support
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Settings & Administrative Support
        </h1>
      </div>

      <form
        onSubmit={(e) => void handleCreateTicket(e)}
        className="space-y-4 border border-[#E5DFD0] bg-white p-6"
      >
        <div className="flex items-center gap-2 font-mono text-xs text-[#9A7426]">
          <HelpCircle className="h-3.5 w-3.5" />
          Open Researcher Support Ticket
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="rs-subj">Subject *</Label>
            <Input
              id="rs-subj"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Request for IRB addendum or cohort slot coordination"
            />
          </div>
          <div>
            <Label htmlFor="rs-cat">Category</Label>
            <Select
              id="rs-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Project Governance">Project Governance</option>
              <option value="Cohort Scheduling">Cohort Scheduling</option>
              <option value="CRediT & Authorship Mediation">
                CRediT & Authorship Mediation
              </option>
              <option value="Book & Publisher Coordination">
                Book & Publisher Coordination
              </option>
              <option value="Technical Support">Technical Support</option>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="rs-msg">Message *</Label>
            <Textarea
              id="rs-msg"
              required
              minLength={10}
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
        </div>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit Support Request'}
        </Button>
      </form>

      <div className="space-y-3">
        <h2 className="font-editorial text-xl font-medium text-[#061129]">
          Your Support Tickets ({tickets.length})
        </h2>
        {tickets.length === 0 ? (
          <EmptyState
            kicker="Support Desk"
            title="No support tickets opened"
            description="Reach Eerevna Labs administration anytime regarding project approvals, cohort capacity, or authorship mediation."
          />
        ) : (
          <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
            {tickets.map((t) => (
              <div key={t.id} className="p-5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[#9A7426]">
                    {t.category} · {t.status}
                  </span>
                  <span className="font-mono text-[#64748B]">
                    {new Date(t.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm font-medium text-[#061129]">{t.subject}</p>
                <p className="text-[#475569]">{t.message}</p>
                {t.adminReply && (
                  <p className="mt-2 border-l-2 border-[#1D4F91] pl-3 text-[#061129]">
                    <strong>Admin Reply:</strong> {t.adminReply}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <PrivacyAndProtectedVaultPanel />
    </div>
  );
}
