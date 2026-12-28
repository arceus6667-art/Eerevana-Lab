import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  History,
  Send,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  Input,
  Label,
  Select,
  Textarea,
} from '../../ui/Primitives.tsx';
import { authFetch } from '../../../lib/firebase.ts';
import type {
  CohortSession,
  InternTask,
  SharedResource,
} from '../../../types/research.ts';

function statusAccent(status: string): string {
  switch (status) {
    case 'Approved':
    case 'Present':
      return 'text-[#15803D]';
    case 'Revision Required':
    case 'Absent':
      return 'text-[#B91C1C]';
    case 'Under Review':
    case 'Submitted':
      return 'text-[#1D4F91]';
    default:
      return 'text-[#9A7426]';
  }
}

export function AssignedTasksView({
  tasks,
  onRefresh,
  onNotify,
}: {
  tasks: InternTask[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [activeSubmitId, setActiveSubmitId] = useState<number | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<number | null>(null);
  const [submissionLink, setSubmissionLink] = useState('');
  const [submissionNotes, setSubmissionNotes] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const filtered =
    statusFilter === 'All'
      ? tasks
      : tasks.filter((t) => t.status === statusFilter);

  const handleStart = async (taskId: number) => {
    setBusyId(taskId);
    try {
      const res = await authFetch(`/api/intern/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'start' }),
      });
      if (res.ok) {
        onNotify('Task moved to In Progress.');
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent, taskId: number) => {
    e.preventDefault();
    setBusyId(taskId);
    try {
      const res = await authFetch(`/api/intern/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'submit',
          submissionLink,
          submissionNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed.');
      setActiveSubmitId(null);
      setSubmissionLink('');
      setSubmissionNotes('');
      onNotify('Deliverable submitted and version snapshot recorded.');
      await onRefresh();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to submit task version.',
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD0] pb-4">
        <div>
          <p className="font-mono text-xs text-[#9A7426]">
            Lifecycle: Assigned → In Progress → Submitted → Under Review →
            Revision Required / Approved
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
            Assigned Research Tasks & Evaluation Rubrics
          </h1>
        </div>
        <div className="w-52">
          <Select
            aria-label="Filter tasks by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses ({tasks.length})</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Submitted">Submitted</option>
            <option value="Under Review">Under Review</option>
            <option value="Revision Required">Revision Required</option>
            <option value="Approved">Approved</option>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          kicker="Task Queue"
          title="No assigned tasks in this view"
          description="Tasks assigned by your research mentor will appear here with structured objectives, deadlines, evaluation rubrics, and versioned submission tracking."
        />
      ) : (
        <div className="space-y-5">
          {filtered.map((task) => {
            const totalMax = task.rubric.reduce((acc, r) => acc + r.maxScore, 0);
            const scoredItems = task.rubric.filter((r) => r.score !== null);
            const totalScore = scoredItems.reduce(
              (acc, r) => acc + (r.score ?? 0),
              0,
            );

            return (
              <article
                key={task.id}
                className="border border-[#E5DFD0] bg-white p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-2xl">
                    <p className="font-mono text-xs text-[#64748B]">
                      <span className={`font-medium ${statusAccent(task.status)}`}>
                        {task.status}
                      </span>{' '}
                      · Priority: {task.priority} · Due {task.deadline}
                      {task.projectTitle ? ` · ${task.projectTitle}` : ''}
                    </p>
                    <h2 className="mt-1.5 font-editorial text-xl font-medium text-[#061129]">
                      {task.title}
                    </h2>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Assigned by {task.mentorName || 'Research Mentor'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {task.status === 'Assigned' && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === task.id}
                        onClick={() => void handleStart(task.id)}
                      >
                        Start Task
                      </Button>
                    )}
                    {task.status !== 'Approved' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setActiveSubmitId(
                            activeSubmitId === task.id ? null : task.id,
                          );
                          setSubmissionLink(task.submissionLink || '');
                          setSubmissionNotes('');
                        }}
                      >
                        <Send className="h-3.5 w-3.5" />
                        {task.versionHistory.length > 0
                          ? `Submit Version ${task.versionHistory.length + 1}`
                          : 'Submit Deliverable'}
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 border-t border-[#ECE7DA] pt-4 md:grid-cols-2">
                  <div>
                    <p className="font-mono text-[11px] text-[#64748B]">
                      Description
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                      {task.description}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[11px] text-[#64748B]">
                      Research Objectives
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                      {task.objectives}
                    </p>
                  </div>
                </div>

                {(task.attachmentUrl || task.submissionLink) && (
                  <div className="flex flex-wrap gap-6 border-t border-[#ECE7DA] pt-3 text-xs">
                    {task.attachmentUrl && (
                      <a
                        href={task.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-[#0B1F4B] underline underline-offset-2"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#9A7426]" />
                        Mentor Reference Attachment
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {task.submissionLink && (
                      <a
                        href={task.submissionLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-[#1D4F91] underline underline-offset-2"
                      >
                        Latest Submission Link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}

                {task.mentorComments && (
                  <div className="border border-[#E5DFD0] bg-[#FAF9F5] p-4">
                    <p className="font-mono text-[11px] text-[#9A7426]">
                      Mentor Evaluation & Feedback
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#0F172A]">
                      {task.mentorComments}
                    </p>
                  </div>
                )}

                {task.rubric.length > 0 && (
                  <div className="border-t border-[#ECE7DA] pt-4">
                    <div className="flex items-center justify-between">
                      <p className="font-mono text-xs text-[#475569]">
                        Evaluation Rubric
                      </p>
                      {scoredItems.length > 0 && (
                        <p className="font-mono text-xs font-medium text-[#061129] tabular-nums">
                          Score: {totalScore} / {totalMax}
                        </p>
                      )}
                    </div>
                    <div className="mt-2 overflow-x-auto border border-[#ECE7DA]">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#ECE7DA] bg-[#FAF9F5] font-mono text-[11px] text-[#64748B]">
                          <tr>
                            <th className="px-3 py-2">Criterion</th>
                            <th className="px-3 py-2">Score</th>
                            <th className="px-3 py-2">Evaluator Note</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECE7DA]">
                          {task.rubric.map((r, i) => (
                            <tr key={`${task.id}-rubric-${i}`}>
                              <td className="px-3 py-2 font-medium text-[#061129]">
                                {r.criterion}
                              </td>
                              <td className="px-3 py-2 font-mono tabular-nums text-[#334155]">
                                {r.score !== null
                                  ? `${r.score} / ${r.maxScore}`
                                  : `Pending (max ${r.maxScore})`}
                              </td>
                              <td className="px-3 py-2 text-[#64748B]">
                                {r.comment || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {activeSubmitId === task.id && (
                  <form
                    onSubmit={(e) => void handleSubmit(e, task.id)}
                    className="space-y-4 border border-[#0B1F4B] bg-[#FAF9F5] p-5"
                  >
                    <p className="font-mono text-xs text-[#1D4F91]">
                      Record Deliverable Version {task.versionHistory.length + 1}
                    </p>
                    <div>
                      <Label htmlFor={`sub-link-${task.id}`}>
                        Submission Link (Google Doc, GitHub PR, Zenodo Draft, or
                        PDF URL)
                      </Label>
                      <Input
                        id={`sub-link-${task.id}`}
                        required
                        type="url"
                        value={submissionLink}
                        onChange={(e) => setSubmissionLink(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div>
                      <Label htmlFor={`sub-notes-${task.id}`}>
                        Submission Summary / Revision Notes
                      </Label>
                      <Textarea
                        id={`sub-notes-${task.id}`}
                        value={submissionNotes}
                        onChange={(e) => setSubmissionNotes(e.target.value)}
                        placeholder="Describe completed methodology, changes from prior feedback, or open questions for Friday/Sunday review."
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveSubmitId(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        disabled={busyId === task.id}
                      >
                        {busyId === task.id
                          ? 'Submitting...'
                          : 'Submit for Review'}
                      </Button>
                    </div>
                  </form>
                )}

                {task.versionHistory.length > 0 && (
                  <div className="border-t border-[#ECE7DA] pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedHistoryId(
                          expandedHistoryId === task.id ? null : task.id,
                        )
                      }
                      className="inline-flex items-center gap-1.5 font-mono text-xs text-[#9A7426] hover:text-[#061129] cursor-pointer"
                    >
                      <History className="h-3.5 w-3.5" />
                      {expandedHistoryId === task.id ? 'Hide' : 'View'} Version
                      History ({task.versionHistory.length})
                    </button>
                    {expandedHistoryId === task.id && (
                      <div className="mt-3 space-y-2 border-l border-[#CBD5E1] pl-4">
                        {task.versionHistory.map((v) => (
                          <div key={v.version} className="text-xs">
                            <p className="font-mono text-[#061129]">
                              Version {v.version} ·{' '}
                              {new Date(v.submittedAt).toLocaleString()}
                            </p>
                            <p className="text-[#475569]">{v.notes}</p>
                            <a
                              href={v.submissionLink}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#1D4F91] underline"
                            >
                              {v.submissionLink}
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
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

export function LiveSessionsView({ sessions }: { sessions: CohortSession[] }) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#1D4F91]">
          Remote · Every Friday & Sunday · 7:00 PM – 9:00 PM Asia/Kolkata
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Weekly Live Research Sessions & Individual Reviews
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Structured sessions cover research discussions, thesis reviews,
          literature reviews, paper analysis, experiments, academic writing,
          task follow-ups, and individual mentor progress reviews during either
          weekly session.
        </p>
      </div>

      {sessions.length === 0 ? (
        <EmptyState
          kicker="Session Schedule"
          title="No upcoming cohort sessions scheduled yet"
          description="Your mentor or administrator will publish Friday and Sunday 7:00 PM – 9:00 PM Asia/Kolkata sessions here along with meeting links and individual review availability."
        />
      ) : (
        <div className="space-y-4">
          {sessions.map((s) => (
            <article
              key={s.id}
              className="border border-[#E5DFD0] bg-white p-6 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-[#9A7426]">
                    {s.sessionDay} · {s.sessionDate} · 7:00 PM – 9:00 PM{' '}
                    {s.timezone} · {s.activityType}
                  </p>
                  <h2 className="mt-1 font-editorial text-xl font-medium text-[#061129]">
                    {s.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Host: {s.hostName}
                    {s.individualReviewSlots
                      ? ' · Includes individual mentor progress review slots'
                      : ''}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`font-mono text-xs font-medium ${
                      s.myAttendanceStatus
                        ? statusAccent(s.myAttendanceStatus)
                        : 'text-[#64748B]'
                    }`}
                  >
                    Attendance:{' '}
                    {s.myAttendanceStatus || 'Not recorded yet'}
                  </span>
                  {s.meetingLink && (
                    <a
                      href={s.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 border border-[#0B1F4B] bg-[#0B1F4B] px-3 py-1.5 text-xs font-medium text-[#FAF9F5] hover:bg-[#132E6B]"
                    >
                      <Video className="h-3.5 w-3.5" />
                      Join Live Session
                    </a>
                  )}
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#475569]">
                {s.agenda}
              </p>

              {s.myReviewNote && (
                <div className="border-t border-[#ECE7DA] pt-3 text-xs text-[#334155]">
                  <strong className="font-mono text-[#9A7426]">
                    Individual Mentor Review Note:
                  </strong>{' '}
                  {s.myReviewNote}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function CalendarView({
  sessions,
  tasks,
  enrolledAt,
  targetEndDate,
}: {
  sessions: CohortSession[];
  tasks: InternTask[];
  enrolledAt: string | null;
  targetEndDate: string | null;
}) {
  const [filter, setFilter] = useState<'all' | 'sessions' | 'deadlines'>('all');

  const events: Array<{
    id: string;
    date: string;
    kind: 'Session' | 'Deadline' | 'Milestone';
    title: string;
    detail: string;
  }> = [];

  if (filter === 'all' || filter === 'sessions') {
    for (const s of sessions) {
      events.push({
        id: `sess-${s.id}`,
        date: s.sessionDate,
        kind: 'Session',
        title: `${s.sessionDay}: ${s.title}`,
        detail: `7:00 PM – 9:00 PM Asia/Kolkata · ${s.activityType} · Host: ${s.hostName}`,
      });
    }
  }

  if (filter === 'all' || filter === 'deadlines') {
    for (const t of tasks) {
      events.push({
        id: `task-${t.id}`,
        date: t.deadline,
        kind: 'Deadline',
        title: `Task Due: ${t.title}`,
        detail: `Status: ${t.status} · Priority: ${t.priority}`,
      });
    }
  }

  if (filter === 'all' && enrolledAt) {
    events.push({
      id: 'cohort-start',
      date: enrolledAt.slice(0, 10),
      kind: 'Milestone',
      title: 'Internship Enrollment Start Date',
      detail: 'Active cohort research period commenced',
    });
  }
  if (filter === 'all' && targetEndDate) {
    events.push({
      id: 'cohort-end',
      date: targetEndDate.slice(0, 10),
      kind: 'Milestone',
      title: 'Target Internship Completion Date',
      detail: 'Final evaluation & milestone verification window',
    });
  }

  events.sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD0] pb-4">
        <div>
          <p className="font-mono text-xs text-[#9A7426]">
            Synchronized Research Timeline
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
            Programme Calendar
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Live Friday & Sunday 7:00 PM – 9:00 PM Asia/Kolkata sessions, task
            deadlines, and cohort completion dates.
          </p>
        </div>
        <div className="flex gap-2">
          {(
            [
              ['all', 'All Events'],
              ['sessions', 'Live Sessions'],
              ['deadlines', 'Task Deadlines'],
            ] as const
          ).map(([key, label]) => (
            <Button
              key={key}
              size="sm"
              variant={filter === key ? 'primary' : 'outline'}
              onClick={() => setFilter(key)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {events.length === 0 ? (
        <EmptyState
          kicker="Calendar Clear"
          title="No dated events recorded yet"
          description="Scheduled Friday/Sunday live sessions and assigned task deadlines will populate your timeline automatically."
        />
      ) : (
        <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="grid gap-3 p-5 sm:grid-cols-12 sm:items-center"
            >
              <div className="flex items-center gap-2 font-mono text-xs text-[#061129] tabular-nums sm:col-span-3">
                <CalendarIcon className="h-3.5 w-3.5 text-[#1D4F91]" />
                {ev.date}
              </div>
              <div className="sm:col-span-2">
                <span className="font-mono text-xs text-[#9A7426]">
                  {ev.kind}
                </span>
              </div>
              <div className="sm:col-span-7">
                <p className="font-medium text-[#061129]">{ev.title}</p>
                <p className="mt-0.5 text-xs text-[#64748B]">{ev.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ResourcesView({
  resources,
  currentUserId,
  onRefresh,
  onNotify,
}: {
  resources: SharedResource[];
  currentUserId: number;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [directionFilter, setDirectionFilter] = useState<string>('All');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Literature Paper');
  const [resourceUrl, setResourceUrl] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered =
    directionFilter === 'All'
      ? resources
      : resources.filter((r) => r.direction === directionFilter);

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/resources', {
        method: 'POST',
        body: JSON.stringify({
          title,
          category,
          resourceUrl,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to share resource.');
      setTitle('');
      setResourceUrl('');
      setDescription('');
      onNotify('Resource shared with your research mentor.');
      await onRefresh();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to share resource.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const res = await authFetch(`/api/resources/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onNotify('Shared resource removed.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#1D4F91]">
          Authorized Two-Way Research Exchange
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Shared Research Resources
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Exchange reading lists, datasets, experiment notebooks, and draft
          chapters bidirectionally between researchers and interns.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleShare(e)}
        className="space-y-4 border border-[#E5DFD0] bg-white p-6"
      >
        <div className="flex items-center gap-2 font-mono text-xs text-[#9A7426]">
          <Upload className="h-3.5 w-3.5" />
          Share Resource with Research Mentor (Intern to Researcher)
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <Label htmlFor="res-title">Resource Title</Label>
            <Input
              id="res-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Annotated paper packet, cleaned dataset, or draft script"
            />
          </div>
          <div>
            <Label htmlFor="res-cat">Category</Label>
            <Select
              id="res-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Literature Paper">Literature Paper</option>
              <option value="Dataset Reference">Dataset Reference</option>
              <option value="Experiment Code">Experiment Code</option>
              <option value="Manuscript Section">Manuscript Section</option>
              <option value="Reading Guide">Reading Guide</option>
            </Select>
          </div>
          <div className="md:col-span-3">
            <Label htmlFor="res-url">Authorized Resource URL</Label>
            <Input
              id="res-url"
              required
              type="url"
              value={resourceUrl}
              onChange={(e) => setResourceUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="md:col-span-3">
            <Label htmlFor="res-desc">Context & Usage Note</Label>
            <Textarea
              id="res-desc"
              required
              minLength={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain relevance to the assigned project or Friday/Sunday discussion agenda."
            />
          </div>
        </div>
        <Button type="submit" disabled={saving}>
          {saving ? 'Sharing...' : 'Share Resource'}
        </Button>
      </form>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-editorial text-xl font-medium text-[#061129]">
            Shared Library ({filtered.length})
          </h2>
          <div className="flex gap-2">
            {['All', 'Researcher to Intern', 'Intern to Researcher'].map((d) => (
              <Button
                key={d}
                size="sm"
                variant={directionFilter === d ? 'primary' : 'outline'}
                onClick={() => setDirectionFilter(d)}
              >
                {d}
              </Button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            kicker="No Resources Yet"
            title="No shared files in this direction"
            description="Resources shared by your mentor or uploaded by you will appear here immediately."
          />
        ) : (
          <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
            {filtered.map((r) => (
              <article
                key={r.id}
                className="flex flex-wrap items-start justify-between gap-4 p-5"
              >
                <div className="max-w-2xl space-y-1">
                  <p className="font-mono text-xs text-[#1D4F91]">
                    {r.direction} · {r.category} · Shared by {r.uploaderName}
                  </p>
                  <h3 className="font-medium text-[#061129]">{r.title}</h3>
                  <p className="text-sm text-[#475569]">{r.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={r.resourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[#E5DFD0] px-3 py-1.5 text-xs font-medium text-[#061129] hover:border-[#0B1F4B]"
                  >
                    Open Resource
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  {r.uploadedByUserId === currentUserId && (
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Delete resource"
                      onClick={() => void handleDelete(r.id)}
                    >
                      <Trash2 className="h-4 w-4 text-[#B91C1C]" />
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Keep unused icon imports clean if needed */}
      <span className="hidden">
        <Clock className="h-3 w-3" />
        <CheckCircle2 className="h-3 w-3" />
      </span>
    </div>
  );
}
