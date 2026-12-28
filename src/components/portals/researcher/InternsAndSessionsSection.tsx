import React, { useState } from 'react';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Star,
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
  CREDENTIAL_DOCUMENT_TYPES,
  INTERNSHIP_ACTIVITIES,
  INTERNSHIP_APPLICATION_STATES,
  type ApplicantSubmissionStatus,
  type CohortSession,
  type CredentialDocumentType,
  type CredentialRecommendationRecord,
  type InternshipApplication,
  type ResearchProject,
  type SharedResource,
} from '../../../types/research.ts';
import type { DirectoryUser } from './MentorshipPanel.tsx';

export interface ScopedInternItem {
  applicationId: number;
  userId: number;
  fullName: string;
  email: string;
  projectId: number | null;
  projectTitle: string;
  duration: string;
  status: string;
  enrolledAt: string | null;
  targetEndDate: string | null;
  tasksTotal: number;
  tasksApproved: number;
  attendancePresent: number;
  attendanceRecorded: number;
}

export function ScopedApplicationsView({
  applications,
  onRefresh,
  onNotify,
}: {
  applications: InternshipApplication[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#9A7426]">
          Scoped to Your Authorized Projects · Shortlist · Interview · Request
          Admin Enrollment
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Internship Applications ({applications.length})
        </h1>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          kicker="Review Queue Clear"
          title="No applications for your authorized projects yet"
          description="Only applicants targeting your projects or assigned directly to you appear here."
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <ScopedApplicationCard
              key={app.id}
              application={app}
              onRefresh={onRefresh}
              onNotify={onNotify}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ScopedApplicationCard({
  application,
  onRefresh,
  onNotify,
}: {
  application: InternshipApplication;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [status, setStatus] = useState<ApplicantSubmissionStatus>(
    application.status,
  );
  const [shortlisted, setShortlisted] = useState(
    Boolean(application.shortlisted),
  );
  const [interviewScheduledAt, setInterviewScheduledAt] = useState(
    application.interviewScheduledAt || '',
  );
  const [reviewerNote, setReviewerNote] = useState(
    application.reviewerNote || '',
  );
  const [saving, setSaving] = useState(false);

  const submitReview = async (requestEnrollmentApproval = false) => {
    setSaving(true);
    try {
      const res = await authFetch(
        `/api/researcher/applications/${application.id}/review`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: requestEnrollmentApproval ? 'Accepted' : status,
            shortlisted,
            interviewScheduledAt: interviewScheduledAt || null,
            reviewerNote: reviewerNote || null,
            requestEnrollmentApproval,
            enrollmentRequestNote: requestEnrollmentApproval
              ? reviewerNote || 'Recommended by project lead for enrollment.'
              : undefined,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Could not save application review.');
        return;
      }
      onNotify(
        requestEnrollmentApproval
          ? `Enrollment approval requested from Administrator for ${application.applicantName}.`
          : `Application review updated (${data.application.status}).`,
      );
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="border border-[#E5DFD0] bg-white p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-[#9A7426]">
            {application.projectTitle || 'General Track'} ·{' '}
            {application.preferredDuration} ·{' '}
            {application.submissionMode === 'own_idea'
              ? 'Original Research Idea'
              : 'Existing Project'}
          </p>
          <h3 className="mt-1 font-editorial text-xl font-medium text-[#061129]">
            {application.applicantName}
            {shortlisted && (
              <span className="ml-2 font-mono text-xs text-[#1D4F91]">
                · Shortlisted
              </span>
            )}
          </h3>
          <p className="font-mono text-xs text-[#64748B]">
            {application.applicantEmail}
            {application.phone ? ` · ${application.phone}` : ''}
          </p>
        </div>
        <div className="text-right font-mono text-xs">
          <span className="font-medium text-[#1D4F91]">
            {application.status}
          </span>
          {application.enrollmentApprovalRequested && (
            <p className="mt-1 text-[11px] text-[#9A7426]">
              Admin Enrollment Approval Pending
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-2 text-xs text-[#334155] sm:grid-cols-2">
        <p>
          <strong>Academic Profile:</strong>{' '}
          {[
            application.qualification,
            application.specialization,
            application.institution,
          ]
            .filter(Boolean)
            .join(' · ') || application.academicBackground}
        </p>
        <p>
          <strong>Skills & Availability:</strong>{' '}
          {[application.relevantSkills, application.weeklyAvailability]
            .filter(Boolean)
            .join(' · ') || 'Not specified'}
        </p>
      </div>

      {application.customIdeaTitle && (
        <div className="border border-[#ECE7DA] bg-[#FAF9F5] p-3 text-xs space-y-1">
          <p className="font-mono text-[#9A7426]">Applicant Proposed Idea</p>
          <p className="font-medium text-[#061129]">
            {application.customIdeaTitle}
          </p>
          {application.customIdeaAbstract && (
            <p className="text-[#475569]">{application.customIdeaAbstract}</p>
          )}
        </div>
      )}

      <p className="text-sm leading-relaxed text-[#475569]">
        {application.statementOfInterest}
      </p>

      {(application.cvUrl || application.portfolioUrl) && (
        <div className="flex flex-wrap gap-4 text-xs">
          {application.cvUrl && (
            <a
              href={application.cvUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#1D4F91] underline"
            >
              Inspect CV <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {application.portfolioUrl && (
            <a
              href={application.portfolioUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#1D4F91] underline"
            >
              Inspect Portfolio <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      <div className="grid gap-3 border-t border-[#ECE7DA] pt-4 md:grid-cols-12">
        <div className="md:col-span-3">
          <Label>Review Status</Label>
          <Select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as ApplicantSubmissionStatus)
            }
          >
            {INTERNSHIP_APPLICATION_STATES.filter((s) => s !== 'Draft').map(
              (st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ),
            )}
          </Select>
        </div>
        <div className="md:col-span-3">
          <Label>Interview Slot (IST)</Label>
          <Input
            value={interviewScheduledAt}
            onChange={(e) => setInterviewScheduledAt(e.target.value)}
            placeholder="e.g. Fri 7:30 PM IST"
          />
        </div>
        <div className="md:col-span-6">
          <Label>Reviewer Feedback Note</Label>
          <Input
            value={reviewerNote}
            onChange={(e) => setReviewerNote(e.target.value)}
            placeholder="Interview notes, feedback, or enrollment recommendation"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
          <input
            type="checkbox"
            checked={shortlisted}
            onChange={(e) => setShortlisted(e.target.checked)}
            className="h-4 w-4 accent-[#0B1F4B]"
          />
          <Star className="h-3.5 w-3.5 text-[#9A7426]" />
          Shortlist Candidate
        </label>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={saving}
            onClick={() => void submitReview(false)}
          >
            Save Review
          </Button>
          {application.status !== 'Enrolled' && (
            <Button
              size="sm"
              disabled={saving}
              onClick={() => void submitReview(true)}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Request Admin Enrollment Approval
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export function MyResearchInternsView({
  interns,
  projects,
  recommendations,
  onRefresh,
  onNotify,
}: {
  interns: ScopedInternItem[];
  projects: ResearchProject[];
  recommendations: CredentialRecommendationRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [recInternId, setRecInternId] = useState<string>(
    interns[0]?.userId ? String(interns[0].userId) : '',
  );
  const [recProjectId, setRecProjectId] = useState<string>('');
  const [recDocType, setRecDocType] = useState<CredentialDocumentType>(
    'Completion Certificate',
  );
  const [recRationale, setRecRationale] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRecommend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recInternId) return;
    setSubmitting(true);
    try {
      const res = await authFetch('/api/researcher/recommendations', {
        method: 'POST',
        body: JSON.stringify({
          internUserId: Number(recInternId),
          projectId: recProjectId ? Number(recProjectId) : null,
          documentCategory: recDocType,
          rationale: recRationale,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Could not submit credential recommendation.');
        return;
      }
      setRecRationale('');
      onNotify(
        `${recDocType} recommendation submitted to Administrator governance queue.`,
      );
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#1D4F91]">
          Active Mentorship Roster · Progress Tracking · Credential
          Recommendations
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          My Research Interns ({interns.length})
        </h1>
      </div>

      {interns.length === 0 ? (
        <EmptyState
          kicker="No Enrolled Interns"
          title="No accepted or enrolled interns assigned to your projects yet"
          description="Review incoming applications, shortlist candidates, and request enrollment approval from Administration."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {interns.map((intern) => (
            <article
              key={`${intern.applicationId}-${intern.userId}`}
              className="border border-[#E5DFD0] bg-white p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-[#9A7426]">
                    {intern.projectTitle} · {intern.duration}
                  </p>
                  <h3 className="mt-0.5 font-editorial text-lg font-medium text-[#061129]">
                    {intern.fullName}
                  </h3>
                  <p className="font-mono text-xs text-[#64748B]">
                    {intern.email}
                  </p>
                </div>
                <span className="font-mono text-xs font-medium text-[#15803D]">
                  {intern.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-[#ECE7DA] pt-3 text-xs">
                <div>
                  <span className="font-mono text-[#64748B]">Tasks Approved</span>
                  <p className="mt-0.5 font-mono text-sm font-medium text-[#061129] tabular-nums">
                    {intern.tasksApproved} / {intern.tasksTotal}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[#64748B]">
                    Fri/Sun Attendance
                  </span>
                  <p className="mt-0.5 font-mono text-sm font-medium text-[#061129] tabular-nums">
                    {intern.attendancePresent} / {intern.attendanceRecorded}{' '}
                    sessions
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Recommend Official Credential */}
      <form
        onSubmit={(e) => void handleRecommend(e)}
        className="space-y-4 border border-[#E5DFD0] bg-white p-6"
      >
        <div className="flex items-center gap-2 font-mono text-xs text-[#9A7426]">
          <Award className="h-4 w-4" />
          Recommend Official QR-Verified Credential (Administrator Authorization
          Required)
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <Label htmlFor="rec-intern">Select Research Intern *</Label>
            <Select
              id="rec-intern"
              required
              value={recInternId}
              onChange={(e) => setRecInternId(e.target.value)}
            >
              <option value="">Select intern...</option>
              {interns.map((i) => (
                <option key={i.userId} value={i.userId}>
                  {i.fullName} ({i.projectTitle})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="rec-doc">Document Category *</Label>
            <Select
              id="rec-doc"
              value={recDocType}
              onChange={(e) =>
                setRecDocType(e.target.value as CredentialDocumentType)
              }
            >
              {CREDENTIAL_DOCUMENT_TYPES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="rec-proj">Linked Project (Optional)</Label>
            <Select
              id="rec-proj"
              value={recProjectId}
              onChange={(e) => setRecProjectId(e.target.value)}
            >
              <option value="">General Programme</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-3">
            <Label htmlFor="rec-rat">Evaluation Rationale *</Label>
            <Textarea
              id="rec-rat"
              required
              minLength={10}
              rows={2}
              value={recRationale}
              onChange={(e) => setRecRationale(e.target.value)}
              placeholder="Summarize verified milestones, attendance, and research outputs supporting this credential..."
            />
          </div>
        </div>
        <Button type="submit" disabled={submitting || !recInternId}>
          {submitting ? 'Submitting...' : 'Submit Credential Recommendation'}
        </Button>
      </form>

      {recommendations.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-editorial text-xl font-medium text-[#061129]">
            Submitted Credential Recommendations ({recommendations.length})
          </h2>
          <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
            {recommendations.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
              >
                <div>
                  <p className="font-mono text-[#9A7426]">
                    {r.documentCategory} · {r.internName || `Intern #${r.internUserId}`}
                    {r.projectTitle ? ` · ${r.projectTitle}` : ''}
                  </p>
                  <p className="mt-1 text-[#334155]">{r.rationale}</p>
                </div>
                <span className="font-mono font-medium text-[#1D4F91]">
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ResearcherLiveSessionsView({
  projects,
  usersDirectory,
  sessions,
  onRefresh,
  onNotify,
}: {
  projects: ResearchProject[];
  usersDirectory: DirectoryUser[];
  sessions: CohortSession[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [projectId, setProjectId] = useState('');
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
  const [maxCapacity, setMaxCapacity] = useState(25);
  const [individualReviewSlots, setIndividualReviewSlots] = useState(true);
  const [proposing, setProposing] = useState(false);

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

  const handlePropose = async (e: React.FormEvent) => {
    e.preventDefault();
    setProposing(true);
    try {
      const res = await authFetch('/api/researcher/sessions/propose', {
        method: 'POST',
        body: JSON.stringify({
          projectId: projectId ? Number(projectId) : null,
          title,
          sessionDay,
          sessionDate,
          activityType,
          agenda,
          meetingLink: meetingLink || null,
          maxCapacity: Number(maxCapacity),
          individualReviewSlots,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Could not propose live session.');
        return;
      }
      setTitle('');
      setAgenda('');
      setMeetingLink('');
      onNotify(
        `Session ${data.session.approvalStatus === 'Approved' ? 'scheduled' : 'proposed for admin approval'} (${sessionDay} 7:00–9:00 PM Asia/Kolkata).`,
      );
      await onRefresh();
    } finally {
      setProposing(false);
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
        onNotify('Attendance and individual mentor progress review recorded.');
        await onRefresh();
      }
    } finally {
      setLoggingAtt(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#1D4F91]">
          Friday & Sunday · 7:00 PM – 9:00 PM Asia/Kolkata · Max 3 Concurrent
          Tracks per Window
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Live Research Sessions & Attendance
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={(e) => void handlePropose(e)}
          className="space-y-4 border border-[#E5DFD0] bg-white p-6"
        >
          <div className="flex items-center gap-2 font-mono text-xs text-[#9A7426]">
            <Video className="h-4 w-4" />
            Propose Live Session (Fri / Sun 7:00–9:00 PM Asia/Kolkata)
          </div>
          <div>
            <Label htmlFor="ps-title">Session Title *</Label>
            <Input
              id="ps-title"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. AFPI Methodology Critique & Individual Progress Reviews"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="ps-day">Session Day *</Label>
              <Select
                id="ps-day"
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
              <Label htmlFor="ps-date">Date *</Label>
              <Input
                id="ps-date"
                type="date"
                required
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="ps-proj">Linked Project (Optional)</Label>
              <Select
                id="ps-proj"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
              >
                <option value="">General Cohort Session</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="ps-cap">Cohort Capacity</Label>
              <Input
                id="ps-cap"
                type="number"
                min={5}
                max={60}
                value={maxCapacity}
                onChange={(e) => setMaxCapacity(Number(e.target.value))}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="ps-act">Primary Activity *</Label>
            <Select
              id="ps-act"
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
            <Label htmlFor="ps-link">Remote Meeting URL (Optional)</Label>
            <Input
              id="ps-link"
              type="url"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              placeholder="https://meet.google.com/..."
            />
          </div>
          <div>
            <Label htmlFor="ps-agenda">Agenda *</Label>
            <Textarea
              id="ps-agenda"
              required
              minLength={10}
              rows={3}
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={individualReviewSlots}
              onChange={(e) => setIndividualReviewSlots(e.target.checked)}
              className="h-4 w-4 accent-[#0B1F4B]"
            />
            Includes individual mentor progress review slots
          </label>
          <Button type="submit" disabled={proposing} className="w-full">
            <CalendarClock className="h-4 w-4" />
            {proposing ? 'Submitting...' : 'Submit Live Session Proposal'}
          </Button>
        </form>

        <form
          onSubmit={(e) => void handleRecordAttendance(e)}
          className="space-y-4 border border-[#E5DFD0] bg-white p-6"
        >
          <p className="font-mono text-xs text-[#1D4F91]">
            Record Attendance & Individual Progress Review Feedback
          </p>
          <div>
            <Label htmlFor="ra-sess">Cohort Session</Label>
            <Select
              id="ra-sess"
              required
              value={attSessionId}
              onChange={(e) => setAttSessionId(e.target.value)}
            >
              <option value="">Select session...</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.sessionDate} ({s.sessionDay}) — {s.title}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="ra-user">Intern</Label>
              <Select
                id="ra-user"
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
              <Label htmlFor="ra-stat">Attendance</Label>
              <Select
                id="ra-stat"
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
            <Label htmlFor="ra-note">Individual Progress Review Note</Label>
            <Textarea
              id="ra-note"
              rows={3}
              value={attNote}
              onChange={(e) => setAttNote(e.target.value)}
              placeholder="Feedback visible on the intern's dashboard..."
            />
          </div>
          <Button
            type="submit"
            disabled={loggingAtt || !attSessionId || !attUserId}
            className="w-full"
          >
            {loggingAtt ? 'Recording...' : 'Record Attendance & Feedback'}
          </Button>
        </form>
      </div>

      {/* Scheduled & Proposed Sessions List */}
      <div className="space-y-3">
        <h2 className="font-editorial text-xl font-medium text-[#061129]">
          Cohort Session Schedule ({sessions.length})
        </h2>
        <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-start justify-between gap-4 p-5 text-xs"
            >
              <div className="max-w-2xl space-y-1">
                <p className="font-mono text-[#9A7426]">
                  {s.sessionDay} · {s.sessionDate} · 7:00 PM – 9:00 PM{' '}
                  {s.timezone} · {s.activityType}
                </p>
                <h3 className="text-base font-editorial font-medium text-[#061129]">
                  {s.title}
                </h3>
                <p className="text-[#475569]">{s.agenda}</p>
              </div>
              <div className="text-right font-mono">
                <span
                  className={
                    s.approvalStatus === 'Proposed'
                      ? 'text-[#B45309]'
                      : s.approvalStatus === 'Declined'
                        ? 'text-[#B91C1C]'
                        : 'text-[#15803D]'
                  }
                >
                  {s.approvalStatus || 'Approved'}
                </span>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Host: {s.hostName}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ResearcherResourcesView({
  usersDirectory,
  resources,
  onRefresh,
  onNotify,
}: {
  usersDirectory: DirectoryUser[];
  resources: SharedResource[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [resTitle, setResTitle] = useState('');
  const [resCategory, setResCategory] = useState('Reading Guide');
  const [resUrl, setResUrl] = useState('');
  const [resDesc, setResDesc] = useState('');
  const [resTargetIntern, setResTargetIntern] = useState('');
  const [sharing, setSharing] = useState(false);

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setSharing(true);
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
        onNotify('Resource shared with research interns.');
        await onRefresh();
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#9A7426]">
          Authorized Two-Way Academic Repository (Researcher ↔ Intern)
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Shared Research Resources ({resources.length})
        </h1>
      </div>

      <form
        onSubmit={(e) => void handleShare(e)}
        className="space-y-4 border border-[#E5DFD0] bg-white p-6"
      >
        <div className="flex items-center gap-2 font-mono text-xs text-[#1D4F91]">
          <Upload className="h-3.5 w-3.5" />
          Share Resource (Researcher to Intern)
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="rrs-title">Resource Title *</Label>
            <Input
              id="rrs-title"
              required
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="rrs-target">Target Intern (Optional)</Label>
            <Select
              id="rrs-target"
              value={resTargetIntern}
              onChange={(e) => setResTargetIntern(e.target.value)}
            >
              <option value="">All Authorized Interns</option>
              {usersDirectory.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="rrs-cat">Category</Label>
            <Select
              id="rrs-cat"
              value={resCategory}
              onChange={(e) => setResCategory(e.target.value)}
            >
              <option value="Reading Guide">Reading Guide</option>
              <option value="Literature Paper">Literature Paper</option>
              <option value="Dataset Reference">Dataset Reference</option>
              <option value="LaTeX / Writing Template">
                LaTeX / Writing Template
              </option>
              <option value="Experimental Protocol">
                Experimental Protocol
              </option>
            </Select>
          </div>
          <div>
            <Label htmlFor="rrs-url">Resource URL *</Label>
            <Input
              id="rrs-url"
              type="url"
              required
              value={resUrl}
              onChange={(e) => setResUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="rrs-desc">Description *</Label>
            <Input
              id="rrs-desc"
              required
              minLength={5}
              value={resDesc}
              onChange={(e) => setResDesc(e.target.value)}
            />
          </div>
        </div>
        <Button type="submit" disabled={sharing}>
          {sharing ? 'Sharing...' : 'Share Resource'}
        </Button>
      </form>

      {resources.length === 0 ? (
        <EmptyState
          kicker="Resource Repository"
          title="No shared resources yet"
          description="Share datasets, literature matrices, or LaTeX templates above."
        />
      ) : (
        <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
          {resources.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs"
            >
              <div>
                <p className="font-mono text-[#1D4F91]">
                  {r.direction} · {r.category} · {r.uploaderName}
                </p>
                <p className="mt-1 text-sm font-medium text-[#061129]">
                  {r.title}
                </p>
                <p className="mt-0.5 text-[#475569]">{r.description}</p>
              </div>
              <a
                href={r.resourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#0B1F4B] underline"
              >
                Open <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
