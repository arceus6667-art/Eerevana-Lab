import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Plus,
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
import {
  INTERNSHIP_ACTIVITIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type CohortSession,
  type InternContribution,
  type InternTask,
  type ResearchIdea,
  type ResearchProject,
  type SharedResource,
  type TaskPriority,
  type TaskRubricCriterion,
  type TaskStatus,
} from '../../../types/research.ts';

export interface DirectoryUser {
  id: number;
  fullName: string;
  email: string;
  role: string;
}

export function MentorshipTasksPanel({
  usersDirectory,
  projects,
  tasks,
  contributions,
  sharedIdeas,
  onRefresh,
  onNotify,
}: {
  usersDirectory: DirectoryUser[];
  projects: ResearchProject[];
  tasks: InternTask[];
  contributions: Array<InternContribution & { internName?: string }>;
  sharedIdeas: ResearchIdea[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [internUserId, setInternUserId] = useState<string>(
    usersDirectory[0]?.id ? String(usersDirectory[0].id) : '',
  );
  const [projectId, setProjectId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [objectives, setObjectives] = useState('');
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  );
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [creating, setCreating] = useState(false);

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!internUserId) return;
    setCreating(true);
    try {
      const res = await authFetch('/api/mentor/tasks', {
        method: 'POST',
        body: JSON.stringify({
          internUserId: Number(internUserId),
          projectId: projectId ? Number(projectId) : null,
          title,
          description,
          objectives,
          deadline,
          priority,
          attachmentUrl: attachmentUrl || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not assign task.');
      setTitle('');
      setDescription('');
      setObjectives('');
      setAttachmentUrl('');
      onNotify('Research task assigned with default 4-criterion rubric.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to assign task.');
    } finally {
      setCreating(false);
    }
  };

  const handleApproveContribution = async (
    id: number,
    nextStatus: 'Approved' | 'Logged',
  ) => {
    const res = await authFetch(`/api/mentor/contributions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      onNotify(`Contribution marked as ${nextStatus}.`);
      await onRefresh();
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E2DFD7] pb-4">
        <p className="font-mono text-xs text-[#5B4B8A]">
          Structured Task Assignment, Rubric Evaluation & Milestone Approvals
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
          Mentee Tasks, Contributions & Shared Ideas
        </h1>
      </div>

      {/* Assign Task Form */}
      <form
        onSubmit={(e) => void handleAssignTask(e)}
        className="space-y-4 border border-[#E2DFD7] bg-white p-6"
      >
        <p className="font-mono text-xs text-[#0891B2]">Assign New Research Task</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="mt-intern">Recipient Intern</Label>
            <Select
              id="mt-intern"
              required
              value={internUserId}
              onChange={(e) => setInternUserId(e.target.value)}
            >
              <option value="">Select intern...</option>
              {usersDirectory.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} ({u.email})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="mt-proj">Linked Project (Optional)</Label>
            <Select
              id="mt-proj"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">General Cohort Track</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="mt-title">Task Title</Label>
            <Input
              id="mt-title"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Systematic Literature Synthesis — 15 Peer-Reviewed Benchmarks"
            />
          </div>
          <div>
            <Label htmlFor="mt-deadline">Deadline</Label>
            <Input
              id="mt-deadline"
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="mt-prio">Priority</Label>
            <Select
              id="mt-prio"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="mt-desc">Task Description</Label>
            <Textarea
              id="mt-desc"
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="mt-obj">Measurable Objectives</Label>
            <Textarea
              id="mt-obj"
              required
              minLength={5}
              value={objectives}
              onChange={(e) => setObjectives(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="mt-att">Reference Attachment URL (Optional)</Label>
            <Input
              id="mt-att"
              type="url"
              value={attachmentUrl}
              onChange={(e) => setAttachmentUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
        </div>
        <Button type="submit" disabled={creating || !internUserId}>
          <Plus className="h-4 w-4" />
          {creating ? 'Assigning...' : 'Assign Task'}
        </Button>
      </form>

      {/* Active Tasks Review Queue */}
      <div className="space-y-4">
        <h2 className="font-editorial text-xl font-medium text-[#060B18]">
          Assigned & Submitted Tasks ({tasks.length})
        </h2>
        {tasks.length === 0 ? (
          <EmptyState
            kicker="No Tasks Assigned"
            title="No mentee tasks created yet"
            description="Use the form above to assign tasks with evaluation rubrics and versioned submissions."
          />
        ) : (
          <div className="space-y-4">
            {tasks.map((task) => (
              <MentorTaskReviewCard
                key={task.id}
                task={task}
                onRefresh={onRefresh}
                onNotify={onNotify}
              />
            ))}
          </div>
        )}
      </div>

      {/* Contributions Approval Queue */}
      <div className="space-y-4">
        <h2 className="font-editorial text-xl font-medium text-[#060B18]">
          Intern Contributions & Milestones ({contributions.length})
        </h2>
        {contributions.length === 0 ? (
          <EmptyState
            kicker="No Logged Contributions"
            title="No intern milestones submitted yet"
            description="Logged intern contributions will appear here for mentor approval."
          />
        ) : (
          <div className="divide-y divide-[#E2DFD7] border border-[#E2DFD7] bg-white">
            {contributions.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-start justify-between gap-4 p-5"
              >
                <div className="max-w-2xl space-y-1">
                  <p className="font-mono text-xs text-[#5B4B8A]">
                    {c.internName || `User #${c.userId}`} · {c.contributionType} ·{' '}
                    {c.status}
                  </p>
                  <h3 className="font-medium text-[#060B18]">{c.title}</h3>
                  <p className="text-sm text-[#475569]">{c.description}</p>
                </div>
                <Button
                  size="sm"
                  variant={c.status === 'Approved' ? 'outline' : 'primary'}
                  onClick={() =>
                    void handleApproveContribution(
                      c.id,
                      c.status === 'Approved' ? 'Logged' : 'Approved',
                    )
                  }
                >
                  {c.status === 'Approved'
                    ? 'Revoke Approval'
                    : 'Approve Contribution'}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Shared with Mentor Research Ideas (Private ideas strictly excluded server-side) */}
      <div className="space-y-4">
        <h2 className="font-editorial text-xl font-medium text-[#060B18]">
          Research Ideas Shared by Interns ({sharedIdeas.length})
        </h2>
        {sharedIdeas.length === 0 ? (
          <EmptyState
            kicker="Mentor Idea Review"
            title="No research ideas shared with mentors yet"
            description="Ideas remain strictly private until an intern explicitly updates visibility to Shared with Mentor."
          />
        ) : (
          <div className="space-y-4">
            {sharedIdeas.map((idea) => (
              <article
                key={idea.id}
                className="border border-[#E2DFD7] bg-white p-5 space-y-2"
              >
                <p className="font-mono text-xs text-[#0891B2]">
                  {idea.authorName || `Intern #${idea.userId}`} ·{' '}
                  {idea.visibility} · v{idea.versionNumber}
                </p>
                <h3 className="font-editorial text-lg font-medium text-[#060B18]">
                  {idea.title}
                </h3>
                <p className="text-sm text-[#334155]">{idea.abstract}</p>
                <p className="text-xs text-[#64748B]">
                  <strong>Hypothesis:</strong> {idea.hypothesis}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MentorTaskReviewCard({
  task,
  onRefresh,
  onNotify,
}: {
  task: InternTask;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [comments, setComments] = useState(task.mentorComments || '');
  const [rubric, setRubric] = useState<TaskRubricCriterion[]>(task.rubric);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await authFetch(`/api/mentor/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          mentorComments: comments,
          rubric,
        }),
      });
      if (res.ok) {
        onNotify(`Task review saved (${status}).`);
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="border border-[#E2DFD7] bg-white p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-[#5B4B8A]">
            Intern: {task.internName || `User #${task.internUserId}`} · Due{' '}
            {task.deadline} · Priority: {task.priority}
          </p>
          <h3 className="mt-1 font-editorial text-xl font-medium text-[#060B18]">
            {task.title}
          </h3>
        </div>
        <span className="font-mono text-xs font-medium text-[#0891B2]">
          {task.status}
        </span>
      </div>

      {task.submissionLink && (
        <div className="border border-[#ECE9E1] bg-[#FAF9F6] p-3 text-xs space-y-1">
          <a
            href={task.submissionLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-[#0891B2] underline"
          >
            Inspect Latest Intern Submission (v{task.versionHistory.length || 1})
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          {task.submissionNotes && (
            <p className="text-[#475569]">{task.submissionNotes}</p>
          )}
        </div>
      )}

      {rubric.length > 0 && (
        <div className="space-y-2 border-t border-[#ECE9E1] pt-3">
          <p className="font-mono text-xs text-[#64748B]">
            Evaluation Rubric Scoring
          </p>
          <div className="grid gap-2 md:grid-cols-2">
            {rubric.map((r, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 border border-[#ECE9E1] p-2.5 text-xs"
              >
                <span className="font-medium text-[#060B18]">{r.criterion}</span>
                <div className="flex items-center gap-1.5">
                  <Input
                    type="number"
                    min={0}
                    max={r.maxScore}
                    value={r.score ?? ''}
                    onChange={(e) => {
                      const val =
                        e.target.value === '' ? null : Number(e.target.value);
                      setRubric((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, score: val } : item,
                        ),
                      );
                    }}
                    className="h-7 w-16 text-xs"
                  />
                  <span className="font-mono text-[#64748B]">/{r.maxScore}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-3 border-t border-[#ECE9E1] pt-4 md:grid-cols-12">
        <div className="md:col-span-3">
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
          >
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
        <div className="md:col-span-7">
          <Input
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="Mentor review comments or revision instructions"
          />
        </div>
        <div className="md:col-span-2">
          <Button
            className="w-full"
            disabled={saving}
            onClick={() => void handleSave()}
          >
            {saving ? 'Saving' : 'Save Review'}
          </Button>
        </div>
      </div>
    </article>
  );
}

export function SessionsAndResourcesPanel({
  usersDirectory,
  sessions,
  resources,
  onRefresh,
  onNotify,
}: {
  usersDirectory: DirectoryUser[];
  sessions: CohortSession[];
  resources: SharedResource[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  // Schedule Fri/Sun 7-9 PM IST session
  const [title, setTitle] = useState('');
  const [sessionDay, setSessionDay] = useState<'Friday' | 'Sunday'>('Friday');
  const [sessionDate, setSessionDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [activityType, setActivityType] = useState<string>(
    INTERNSHIP_ACTIVITIES[0],
  );
  const [agenda, setAgenda] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [individualReviewSlots, setIndividualReviewSlots] = useState(true);
  const [scheduling, setScheduling] = useState(false);

  // Attendance logger
  const [attSessionId, setAttSessionId] = useState<string>(
    sessions[0]?.id ? String(sessions[0].id) : '',
  );
  const [attUserId, setAttUserId] = useState<string>(
    usersDirectory[0]?.id ? String(usersDirectory[0].id) : '',
  );
  const [attStatus, setAttStatus] = useState<'Present' | 'Excused' | 'Absent'>(
    'Present',
  );
  const [attNote, setAttNote] = useState('');
  const [loggingAtt, setLoggingAtt] = useState(false);

  // Share Researcher -> Intern resource
  const [resTitle, setResTitle] = useState('');
  const [resCategory, setResCategory] = useState('Reading Guide');
  const [resUrl, setResUrl] = useState('');
  const [resDesc, setResDesc] = useState('');
  const [resTargetIntern, setResTargetIntern] = useState('');
  const [sharingRes, setSharingRes] = useState(false);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setScheduling(true);
    try {
      const res = await authFetch('/api/sessions', {
        method: 'POST',
        body: JSON.stringify({
          title,
          sessionDay,
          sessionDate,
          activityType,
          agenda,
          meetingLink: meetingLink || null,
          individualReviewSlots,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not schedule session.');
      setTitle('');
      setAgenda('');
      setMeetingLink('');
      onNotify(
        `Live ${sessionDay} session (7:00 PM – 9:00 PM Asia/Kolkata) scheduled.`,
      );
      await onRefresh();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to schedule session.',
      );
    } finally {
      setScheduling(false);
    }
  };

  const handleRecordAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attSessionId || !attUserId) return;
    setLoggingAtt(true);
    try {
      const res = await authFetch(`/api/sessions/${attSessionId}/attendance`, {
        method: 'POST',
        body: JSON.stringify({
          userId: Number(attUserId),
          status: attStatus,
          mentorReviewNote: attNote || null,
        }),
      });
      if (res.ok) {
        setAttNote('');
        onNotify('Attendance and individual review note recorded.');
        await onRefresh();
      }
    } finally {
      setLoggingAtt(false);
    }
  };

  const handleShareResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setSharingRes(true);
    try {
      const res = await authFetch('/api/resources', {
        method: 'POST',
        body: JSON.stringify({
          title: resTitle,
          category: resCategory,
          resourceUrl: resUrl,
          description: resDesc,
          targetInternId: resTargetIntern ? Number(resTargetIntern) : null,
        }),
      });
      if (res.ok) {
        setResTitle('');
        setResUrl('');
        setResDesc('');
        onNotify('Resource shared with intern cohort.');
        await onRefresh();
      }
    } finally {
      setSharingRes(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E2DFD7] pb-4">
        <p className="font-mono text-xs text-[#0891B2]">
          Friday & Sunday · 7:00 PM – 9:00 PM Asia/Kolkata · Two-Way Resources
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
          Weekly Live Sessions, Attendance & Shared Resources
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={(e) => void handleSchedule(e)}
          className="space-y-4 border border-[#E2DFD7] bg-white p-6"
        >
          <div className="flex items-center gap-2 font-mono text-xs text-[#5B4B8A]">
            <Video className="h-3.5 w-3.5" />
            Schedule Fri / Sun Session (7:00–9:00 PM Asia/Kolkata)
          </div>
          <div>
            <Label htmlFor="sess-title">Session Title</Label>
            <Input
              id="sess-title"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Literature Matrix Review & Individual Progress Checks"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="sess-day">Session Day</Label>
              <Select
                id="sess-day"
                value={sessionDay}
                onChange={(e) =>
                  setSessionDay(e.target.value as 'Friday' | 'Sunday')
                }
              >
                <option value="Friday">Friday (7:00–9:00 PM IST)</option>
                <option value="Sunday">Sunday (7:00–9:00 PM IST)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="sess-date">Date</Label>
              <Input
                id="sess-date"
                type="date"
                required
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="sess-act">Primary Activity</Label>
            <Select
              id="sess-act"
              value={activityType}
              onChange={(e) => setActivityType(e.target.value)}
            >
              {INTERNSHIP_ACTIVITIES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="sess-link">Remote Meeting URL (Optional)</Label>
            <Input
              id="sess-link"
              type="url"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              placeholder="https://meet.google.com/..."
            />
          </div>
          <div>
            <Label htmlFor="sess-agenda">Session Agenda</Label>
            <Textarea
              id="sess-agenda"
              required
              minLength={10}
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={individualReviewSlots}
              onChange={(e) => setIndividualReviewSlots(e.target.checked)}
              className="h-4 w-4 accent-[#0C1427]"
            />
            Includes individual mentor progress review slots during this session
          </label>
          <Button type="submit" disabled={scheduling} className="w-full">
            {scheduling ? 'Scheduling...' : 'Schedule Live Session'}
          </Button>
        </form>

        <div className="space-y-6">
          {/* Attendance & Individual Review Logger */}
          <form
            onSubmit={(e) => void handleRecordAttendance(e)}
            className="space-y-4 border border-[#E2DFD7] bg-white p-6"
          >
            <p className="font-mono text-xs text-[#0891B2]">
              Record Attendance & Individual Progress Review Note
            </p>
            <div>
              <Label htmlFor="att-sess">Cohort Session</Label>
              <Select
                id="att-sess"
                required
                value={attSessionId}
                onChange={(e) => setAttSessionId(e.target.value)}
              >
                <option value="">Select scheduled session...</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.sessionDate} ({s.sessionDay}) — {s.title}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="att-user">Intern</Label>
                <Select
                  id="att-user"
                  required
                  value={attUserId}
                  onChange={(e) => setAttUserId(e.target.value)}
                >
                  <option value="">Select intern...</option>
                  {usersDirectory.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="att-status">Attendance</Label>
                <Select
                  id="att-status"
                  value={attStatus}
                  onChange={(e) =>
                    setAttStatus(
                      e.target.value as 'Present' | 'Excused' | 'Absent',
                    )
                  }
                >
                  <option value="Present">Present</option>
                  <option value="Excused">Excused</option>
                  <option value="Absent">Absent</option>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="att-note">
                Individual Mentor Review Feedback (Visible on Intern Dashboard)
              </Label>
              <Input
                id="att-note"
                value={attNote}
                onChange={(e) => setAttNote(e.target.value)}
                placeholder="Progress feedback or follow-up action from this session"
              />
            </div>
            <Button
              type="submit"
              disabled={loggingAtt || !attSessionId || !attUserId}
              className="w-full"
            >
              {loggingAtt ? 'Recording...' : 'Record Attendance & Note'}
            </Button>
          </form>

          {/* Share Researcher -> Intern Resource */}
          <form
            onSubmit={(e) => void handleShareResource(e)}
            className="space-y-4 border border-[#E2DFD7] bg-white p-6"
          >
            <div className="flex items-center gap-2 font-mono text-xs text-[#5B4B8A]">
              <Upload className="h-3.5 w-3.5" />
              Share Resource with Interns (Researcher to Intern)
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="mr-title">Title</Label>
                <Input
                  id="mr-title"
                  required
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="mr-target">Target Intern (Optional)</Label>
                <Select
                  id="mr-target"
                  value={resTargetIntern}
                  onChange={(e) => setResTargetIntern(e.target.value)}
                >
                  <option value="">All Cohort Interns</option>
                  {usersDirectory.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="mr-cat">Category</Label>
                <Select
                  id="mr-cat"
                  value={resCategory}
                  onChange={(e) => setResCategory(e.target.value)}
                >
                  <option value="Reading Guide">Reading Guide</option>
                  <option value="Literature Paper">Literature Paper</option>
                  <option value="Dataset Reference">Dataset Reference</option>
                  <option value="LaTeX / Writing Template">
                    LaTeX / Writing Template
                  </option>
                </Select>
              </div>
              <div>
                <Label htmlFor="mr-url">Resource URL</Label>
                <Input
                  id="mr-url"
                  type="url"
                  required
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>
            <div>
              <Label htmlFor="mr-desc">Description</Label>
              <Input
                id="mr-desc"
                required
                minLength={5}
                value={resDesc}
                onChange={(e) => setResDesc(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={sharingRes} className="w-full">
              {sharingRes ? 'Sharing...' : 'Share Resource'}
            </Button>
          </form>
        </div>
      </div>

      {/* Two-way resources overview */}
      {resources.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-editorial text-xl font-medium text-[#060B18]">
            Recent Two-Way Shared Resources ({resources.length})
          </h2>
          <div className="divide-y divide-[#E2DFD7] border border-[#E2DFD7] bg-white">
            {resources.slice(0, 8).map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
              >
                <div>
                  <p className="font-mono text-[#0891B2]">
                    {r.direction} · {r.category} · {r.uploaderName}
                  </p>
                  <p className="mt-0.5 font-medium text-[#060B18]">{r.title}</p>
                </div>
                <a
                  href={r.resourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#0C1427] underline"
                >
                  Open
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      <span className="hidden">
        <CheckCircle2 className="h-3 w-3" />
      </span>
    </div>
  );
}
