import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ExternalLink,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Video,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  Input,
  Label,
  Select,
} from '../../ui/Primitives.tsx';
import {
  CREDENTIAL_DOCUMENT_TYPES,
  INTERNSHIP_APPLICATION_STATES,
  RESEARCH_DOMAINS,
  type AuditLogEntry,
  type CredentialDocumentType,
  type CredentialRecord,
  type InternshipApplication,
  type InternshipCohortConfig,
  type PublicationOrBook,
  type ResearchDomain,
  type ResearchIdea,
  type UserProfile,
} from '../../../types/research.ts';
import type { GovernanceQueuePayload } from './GovernanceApprovalsTab.tsx';

export interface CommandSummary {
  totalUsers: number;
  internCount: number;
  researcherCount: number;
  adminCount: number;
  pendingResearcherVerifications: number;
  pendingProjectApprovals: number;
  totalProjects: number;
  pendingApplications: number;
  enrolledInterns: number;
  totalCohorts: number;
  scheduledLiveSessions: number;
  totalTasks: number;
  approvedTasks: number;
  pendingResearchIdeas: number;
  publicationsCount: number;
  verifiedCredentials: number;
  revokedCredentials: number;
  openComplaints: number;
  disputedContributions: number;
  pendingEthicsReviews: number;
  pendingPrivacyRequests: number;
  activeStaffSessions: number;
  livePaymentsEnabled: boolean;
}

export interface HallCandidateRow {
  id: number;
  fullName: string;
  email: string;
  publicInternConsent: boolean;
  hallNominationStatus: string;
  hallNominationNote: string | null;
  internDistinction: string | null;
  hallPhotoUrl: string | null;
  hallAchievementSummary: string | null;
  accountStatus: string;
  approvedTasks: number;
  totalTasks: number;
  approvedContributions: number;
  attendanceRate: number;
  sessionsAttended: number;
  mentorEvaluated: boolean;
}

export function CommandCentreView({
  summary,
  recentAudit,
  onNavigateTab,
}: {
  summary: CommandSummary | null;
  recentAudit: AuditLogEntry[];
  onNavigateTab: (tab: string) => void;
}) {
  if (!summary) {
    return (
      <EmptyState
        kicker="Command Centre"
        title="Loading institutional telemetry..."
        description="Synchronizing live PostgreSQL metrics and security posture."
      />
    );
  }

  const kpis = [
    { label: 'Registered Interns', value: summary.internCount, tab: 'intern-management' },
    { label: 'Researchers', value: summary.researcherCount, tab: 'researcher-management' },
    { label: 'Research Projects', value: summary.totalProjects, tab: 'research-approvals' },
    { label: 'Pending Applications', value: summary.pendingApplications, tab: 'applications' },
    { label: 'Enrolled Interns', value: summary.enrolledInterns, tab: 'internship-cohorts' },
    { label: 'Verified Credentials', value: summary.verifiedCredentials, tab: 'credentials' },
    { label: 'Active Staff Sessions', value: summary.activeStaffSessions, tab: 'security-audit' },
    { label: 'Open Disputes & Cases', value: summary.openComplaints + summary.disputedContributions, tab: 'complaints-disputes' },
  ];

  const pendingQueues = [
    { label: 'Researcher Identity Verifications', count: summary.pendingResearcherVerifications, tab: 'researcher-management' },
    { label: 'Research Project Approvals', count: summary.pendingProjectApprovals, tab: 'research-approvals' },
    { label: 'Internship Applications to Review', count: summary.pendingApplications, tab: 'applications' },
    { label: 'Research Ideas Under Review', count: summary.pendingResearchIdeas, tab: 'research-ideas' },
    { label: 'Ethics Protocol Reviews', count: summary.pendingEthicsReviews, tab: 'research-ethics' },
    { label: 'Privacy & Deletion Requests', count: summary.pendingPrivacyRequests, tab: 'platform-settings' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DFD7] pb-4">
        <div>
          <p className="font-mono text-xs text-[#0891B2]">
            Single-Administrator Sovereign Governance · Live PostgreSQL State
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
            Administrator Command Centre
          </h1>
        </div>
        <div className="flex flex-wrap gap-2 font-mono text-[11px]">
          <span className="border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1 text-[#15803D]">
            Single Admin Enforced ({summary.adminCount}/1)
          </span>
          <span className="border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-[#B45309]">
            Live Payments: {summary.livePaymentsEnabled ? 'ENABLED' : 'LOCKED OFF'}
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onNavigateTab(item.tab)}
            className="border border-[#E2DFD7] bg-white p-5 text-left transition-colors hover:border-[#0C1427] cursor-pointer"
          >
            <p className="font-mono text-[11px] text-[#64748B]">{item.label}</p>
            <p className="mt-2 font-mono text-3xl font-medium text-[#060B18] tabular-nums">
              {item.value}
            </p>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="border border-[#E2DFD7] bg-white p-6 lg:col-span-5 space-y-4">
          <h2 className="font-editorial text-lg font-medium text-[#060B18]">
            Action Queues Requiring Review
          </h2>
          <div className="divide-y divide-[#ECE9E1]">
            {pendingQueues.map((q) => (
              <div
                key={q.label}
                className="flex items-center justify-between py-3 text-sm"
              >
                <span className="text-[#334155]">{q.label}</span>
                <button
                  type="button"
                  onClick={() => onNavigateTab(q.tab)}
                  className="font-mono text-xs font-medium text-[#0891B2] hover:underline cursor-pointer"
                >
                  {q.count} pending →
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-[#E2DFD7] bg-white p-6 lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-lg font-medium text-[#060B18]">
              Recent Hash-Chained Audit Trail
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('security-audit')}
              className="font-mono text-xs text-[#0891B2] hover:underline cursor-pointer"
            >
              Open Full Audit Log →
            </button>
          </div>
          {recentAudit.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              Audit events appear automatically for every authentication and
              privileged governance action.
            </p>
          ) : (
            <div className="divide-y divide-[#ECE9E1] text-xs">
              {recentAudit.slice(0, 8).map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <span
                      className={`font-mono font-medium ${
                        log.severity === 'critical'
                          ? 'text-[#B91C1C]'
                          : log.severity === 'warning'
                            ? 'text-[#B45309]'
                            : 'text-[#0891B2]'
                      }`}
                    >
                      [{log.severity}] {log.action}
                    </span>
                    <p className="text-[#64748B]">
                      {log.actorEmail || 'System'} · {log.targetType || 'Platform'}
                      {log.targetId ? ` #${log.targetId}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[#64748B]">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function UserDirectoryAdminView({
  mode,
  usersList,
  onUpdateUser,
  onRefresh,
  onNotify,
  staffFetch,
  queue,
}: {
  mode: 'intern' | 'researcher';
  usersList: UserProfile[];
  onUpdateUser: (
    userId: number,
    patch: Record<string, unknown>,
  ) => Promise<void>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  staffFetch: (url: string, init?: RequestInit) => Promise<Response>;
  queue: GovernanceQueuePayload | null;
}) {
  const [search, setSearch] = useState('');
  const [reasonMap, setReasonMap] = useState<Record<number, string>>({});

  const filtered = usersList.filter((u) => {
    if (mode === 'intern' && u.role !== 'intern') return false;
    if (mode === 'researcher' && u.role !== 'researcher') return false;
    if (!search.trim()) return true;
    const hay = `${u.fullName} ${u.email} ${u.organizationName ?? ''} ${u.researcherCategory ?? ''}`.toLowerCase();
    return hay.includes(search.toLowerCase());
  });

  const handleVerifyResearcher = async (
    userId: number,
    status: 'Verified' | 'Changes Requested',
  ) => {
    const res = await staffFetch(
      `/api/admin/researcher-verifications/${userId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          researcherVerificationStatus: status,
          affiliationVerificationStatus:
            status === 'Verified' ? 'Verified' : 'Pending Review',
          verificationNotes: reasonMap[userId] || null,
        }),
      },
    );
    if (res.ok) {
      onNotify(`Researcher identity & affiliation marked ${status}.`);
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DFD7] pb-4">
        <div>
          <p className="font-mono text-xs text-[#5B4B8A]">
            {mode === 'intern'
              ? 'Intern Roster & Account Governance'
              : 'Researcher Accounts & Institutional Affiliation Verification'}
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
            {mode === 'intern' ? 'Intern Management' : 'Researcher Management'}
          </h1>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, org..."
            className="pl-9 text-xs"
          />
        </div>
      </div>

      {mode === 'researcher' &&
        queue &&
        queue.researcherVerifications.length > 0 && (
          <div className="space-y-3 border border-[#DDD6FE] bg-[#FAF8FF] p-5">
            <h2 className="font-editorial text-lg font-medium text-[#060B18]">
              Pending Researcher Identity &amp; Affiliation Queue (
              {queue.researcherVerifications.length})
            </h2>
            {queue.researcherVerifications.map((r) => (
              <div
                key={r.id}
                className="border border-[#E2DFD7] bg-white p-4 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[#5B4B8A]">
                      {r.researcherCategory || 'Researcher'} ·{' '}
                      {r.organizationName || 'Independent Researcher'}
                    </p>
                    <p className="font-medium text-sm text-[#060B18]">
                      {r.fullName} ({r.email})
                    </p>
                  </div>
                  <div className="flex gap-3">
                    {r.cvUrl && (
                      <a
                        href={r.cvUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#0891B2] underline"
                      >
                        CV <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {r.affiliationProofUrl && (
                      <a
                        href={r.affiliationProofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#0891B2] underline"
                      >
                        Affiliation Proof <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Input
                    className="max-w-sm text-xs"
                    placeholder="Verification note"
                    value={reasonMap[r.id] || ''}
                    onChange={(e) =>
                      setReasonMap((p) => ({ ...p, [r.id]: e.target.value }))
                    }
                  />
                  <Button
                    size="sm"
                    onClick={() => void handleVerifyResearcher(r.id, 'Verified')}
                  >
                    Verify &amp; Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void handleVerifyResearcher(r.id, 'Changes Requested')
                    }
                  >
                    Request Changes
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

      {filtered.length === 0 ? (
        <EmptyState
          kicker={mode === 'intern' ? 'Intern Roster' : 'Researcher Directory'}
          title={`No matching ${mode} accounts`}
          description="Registered accounts appear here once users sign in or complete registration."
        />
      ) : (
        <div className="overflow-x-auto border border-[#E2DFD7] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2DFD7] bg-[#F7F5EF] font-mono text-[#475569]">
              <tr>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Portal Role</th>
                <th className="px-4 py-3">Account Status (Fresh Re-Auth)</th>
                <th className="px-4 py-3">Verification / Consent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE9E1]">
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-sm text-[#060B18]">
                      {u.fullName}
                    </p>
                    <p className="font-mono text-[#64748B]">{u.email}</p>
                    {u.organizationName && (
                      <p className="text-[#5B4B8A]">{u.organizationName}</p>
                    )}
                    {u.deletionRequestedAt && (
                      <p className="mt-1 font-mono text-[#B91C1C]">
                        Deletion Requested
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Select
                      value={u.role}
                      onChange={(e) =>
                        void onUpdateUser(u.id, { role: e.target.value })
                      }
                      className="h-8 max-w-[130px] text-xs"
                    >
                      <option value="intern">intern</option>
                      <option value="researcher">researcher</option>
                    </Select>
                  </td>
                  <td className="px-4 py-3 space-y-1.5">
                    <Select
                      value={u.accountStatus || 'Active'}
                      onChange={(e) =>
                        void onUpdateUser(u.id, {
                          accountStatus: e.target.value,
                          restrictionReason:
                            e.target.value === 'Active'
                              ? null
                              : reasonMap[u.id] ||
                                'Administrative governance restriction',
                        })
                      }
                      className="h-8 max-w-[140px] text-xs"
                    >
                      <option value="Active">Active</option>
                      <option value="Restricted">Restricted (Read-Only)</option>
                      <option value="Suspended">Suspended (Blocked)</option>
                    </Select>
                    <Input
                      placeholder="Restriction note (optional)"
                      value={reasonMap[u.id] ?? u.restrictionReason ?? ''}
                      onChange={(e) =>
                        setReasonMap((p) => ({ ...p, [u.id]: e.target.value }))
                      }
                      className="h-7 max-w-[200px] text-[11px]"
                    />
                  </td>
                  <td className="px-4 py-3 space-y-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={u.isVerifiedResearcher}
                        onChange={(e) =>
                          void onUpdateUser(u.id, {
                            isVerifiedResearcher: e.target.checked,
                          })
                        }
                      />
                      Verified Researcher
                    </label>
                    <p className="font-mono text-[#64748B]">
                      Intern Public Consent:{' '}
                      {u.publicInternConsent ? 'Granted' : 'Private'}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function ApplicationsAdminView({
  applications,
  cohorts,
  staffFetch,
  onRefresh,
  onNotify,
}: {
  applications: InternshipApplication[];
  cohorts: InternshipCohortConfig[];
  staffFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [noteMap, setNoteMap] = useState<Record<number, string>>({});
  const [cohortMap, setCohortMap] = useState<Record<number, string>>({});

  const filtered = applications.filter((a) =>
    statusFilter === 'All' ? true : a.status === statusFilter,
  );

  const handleDecision = async (appId: number, status: string) => {
    const res = await staffFetch(`/api/admin/applications/${appId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        reviewerNote: noteMap[appId] || null,
        cohortId: cohortMap[appId] ? Number(cohortMap[appId]) : undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Could not update application.');
      return;
    }
    onNotify(`Application #${appId} updated to ${status} (transaction-safe).`);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DFD7] pb-4">
        <div>
          <p className="font-mono text-xs text-[#0891B2]">
            Transaction-Safe Seat Capacity &amp; Cohort Enrollment
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
            Internship Applications ({applications.length})
          </h1>
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="max-w-[200px] text-xs"
        >
          <option value="All">All States</option>
          {INTERNSHIP_APPLICATION_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          kicker="Admissions"
          title="No applications in this filter"
          description="Submitted internship applications appear here for review, interview scheduling, and transaction-safe enrollment."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => (
            <article
              key={app.id}
              className="border border-[#E2DFD7] bg-white p-5 space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[#5B4B8A]">
                    Status: {app.status} · {app.preferredDuration} ·{' '}
                    {app.projectTitle || 'Custom Research Idea'}
                  </p>
                  <h3 className="mt-1 font-editorial text-lg font-medium text-[#060B18]">
                    {app.applicantName}{' '}
                    <span className="font-mono text-xs text-[#64748B]">
                      ({app.applicantEmail})
                    </span>
                  </h3>
                  <p className="text-[#475569]">
                    {app.institution || app.academicBackground}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[#64748B]">
                  Submitted {new Date(app.createdAt).toLocaleDateString()}
                </span>
              </div>

              <p className="text-[#334155] leading-relaxed">
                {app.statementOfInterest}
              </p>

              <div className="grid gap-3 border-t border-[#ECE9E1] pt-3 md:grid-cols-12">
                <div className="md:col-span-4">
                  <Select
                    value={cohortMap[app.id] ?? (app.cohortId ? String(app.cohortId) : '')}
                    onChange={(e) =>
                      setCohortMap((p) => ({ ...p, [app.id]: e.target.value }))
                    }
                    className="h-8 text-xs"
                  >
                    <option value="">Assign Cohort (Optional)</option>
                    {cohorts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.durationMonths} Months · {c.mode})
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="md:col-span-5">
                  <Input
                    value={noteMap[app.id] ?? app.reviewerNote ?? ''}
                    onChange={(e) =>
                      setNoteMap((p) => ({ ...p, [app.id]: e.target.value }))
                    }
                    placeholder="Reviewer feedback / enrollment note"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="md:col-span-3">
                  <Select
                    value={app.status}
                    onChange={(e) => void handleDecision(app.id, e.target.value)}
                    className="h-8 text-xs"
                  >
                    {INTERNSHIP_APPLICATION_STATES.map((st) => (
                      <option key={st} value={st}>
                        Set: {st}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function HallOfExcellenceAdminView({
  candidates,
  onUpdateUser,
}: {
  candidates: HallCandidateRow[];
  onUpdateUser: (
    userId: number,
    patch: Record<string, unknown>,
  ) => Promise<void>;
}) {
  const [drafts, setDrafts] = useState<
    Record<
      number,
      { distinction: string; photoUrl: string; summary: string }
    >
  >({});

  const getDraft = (c: HallCandidateRow) =>
    drafts[c.id] ?? {
      distinction: c.internDistinction || '',
      photoUrl: c.hallPhotoUrl || '',
      summary: c.hallAchievementSummary || '',
    };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-4">
        <p className="font-mono text-xs text-[#0891B2]">
          Consent-First Merit Selection · Real Contribution, Task &amp; Attendance Data
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
          Hall of Excellence Governance
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Only interns who explicitly enabled public showcase consent may be
          published to the public Hall of Excellence. Publication is enforced at
          the server layer.
        </p>
      </div>

      {candidates.length === 0 ? (
        <EmptyState
          kicker="Hall of Excellence"
          title="No intern candidates recorded yet"
          description="Intern accounts and their verified task, attendance, and contribution metrics appear here."
        />
      ) : (
        <div className="space-y-4">
          {candidates.map((c) => {
            const d = getDraft(c);
            return (
              <article
                key={c.id}
                className="border border-[#E2DFD7] bg-white p-5 space-y-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-[#5B4B8A]">
                      Status: {c.hallNominationStatus} · Public Consent:{' '}
                      <strong
                        className={
                          c.publicInternConsent
                            ? 'text-[#15803D]'
                            : 'text-[#B91C1C]'
                        }
                      >
                        {c.publicInternConsent ? 'GRANTED' : 'NOT CONSENTED (LOCKED)'}
                      </strong>
                    </p>
                    <h3 className="mt-1 font-editorial text-lg font-medium text-[#060B18]">
                      {c.fullName} ({c.email})
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-3 font-mono text-[11px]">
                    <span className="border border-[#E2DFD7] bg-[#FAF9F6] px-2.5 py-1">
                      Approved Tasks: {c.approvedTasks}/{c.totalTasks}
                    </span>
                    <span className="border border-[#E2DFD7] bg-[#FAF9F6] px-2.5 py-1">
                      Contributions: {c.approvedContributions}
                    </span>
                    <span className="border border-[#E2DFD7] bg-[#FAF9F6] px-2.5 py-1">
                      Attendance: {c.attendanceRate}% ({c.sessionsAttended} sessions)
                    </span>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                  <div>
                    <Label>Distinction Title</Label>
                    <Input
                      value={d.distinction}
                      onChange={(e) =>
                        setDrafts((p) => ({
                          ...p,
                          [c.id]: { ...d, distinction: e.target.value },
                        }))
                      }
                      placeholder="e.g. Distinguished Computational Fellow"
                    />
                  </div>
                  <div>
                    <Label>Consented Portrait URL (Optional)</Label>
                    <Input
                      value={d.photoUrl}
                      onChange={(e) =>
                        setDrafts((p) => ({
                          ...p,
                          [c.id]: { ...d, photoUrl: e.target.value },
                        }))
                      }
                      placeholder="https://..."
                    />
                  </div>
                  <div>
                    <Label>Verified Achievement Summary</Label>
                    <Input
                      value={d.summary}
                      onChange={(e) =>
                        setDrafts((p) => ({
                          ...p,
                          [c.id]: { ...d, summary: e.target.value },
                        }))
                      }
                      placeholder="Summary of verified research impact"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-[#ECE9E1] pt-3">
                  <Button
                    size="sm"
                    disabled={!c.publicInternConsent}
                    onClick={() =>
                      void onUpdateUser(c.id, {
                        hallNominationStatus: 'Approved',
                        internDistinction: d.distinction || null,
                        hallPhotoUrl: d.photoUrl || null,
                        hallAchievementSummary: d.summary || null,
                      })
                    }
                  >
                    <Award className="h-3.5 w-3.5 mr-1" />
                    Approve &amp; Publish to Hall
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void onUpdateUser(c.id, {
                        hallNominationStatus: 'None',
                      })
                    }
                  >
                    Unpublish
                  </Button>
                  {!c.publicInternConsent && (
                    <span className="inline-flex items-center gap-1 text-[#B45309]">
                      <Lock className="h-3.5 w-3.5" /> Intern must opt in from
                      their Research Profile first.
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PublicationsAndCredentialsAdminView({
  mode,
  publications,
  credentialsList,
  usersList,
  queue,
  staffFetch,
  onRefresh,
  onNotify,
}: {
  mode: 'publications' | 'credentials';
  publications: PublicationOrBook[];
  credentialsList: CredentialRecord[];
  usersList: UserProfile[];
  queue: GovernanceQueuePayload | null;
  staffFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  // Credential form state
  const [selectedRecipientId, setSelectedRecipientId] = useState('');
  const [holderName, setHolderName] = useState('');
  const [documentCategory, setDocumentCategory] =
    useState<CredentialDocumentType>('Completion Certificate');
  const [credentialType, setCredentialType] = useState(
    'Research Internship Completion Certificate',
  );
  const [projectTitle, setProjectTitle] = useState('');
  const [domain, setDomain] = useState<ResearchDomain>('Interdisciplinary');
  const [expiresAt, setExpiresAt] = useState('');
  const [credNotes, setCredNotes] = useState('');
  const [revokeReasonMap, setRevokeReasonMap] = useState<Record<number, string>>({});
  const [issuing, setIssuing] = useState(false);

  if (mode === 'publications') {
    const handlePubPatch = async (
      id: number,
      patch: { visibility?: 'Public' | 'Internal' | 'Hidden'; isVerified?: boolean },
    ) => {
      const res = await staffFetch(`/api/admin/publications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        onNotify('Publication / Book visibility updated.');
        await onRefresh();
      }
    };

    return (
      <div className="space-y-6">
        <div className="border-b border-[#E2DFD7] pb-4">
          <p className="font-mono text-xs text-[#5B4B8A]">
            Editorial Governance · Public, Internal &amp; Hidden Visibility Controls
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
            Publications and Books ({publications.length})
          </h1>
        </div>

        {publications.length === 0 ? (
          <EmptyState
            kicker="Editorial Catalog"
            title="No publications or books recorded"
            description="Researcher publications, library briefs, and co-authored books appear here."
          />
        ) : (
          <div className="divide-y divide-[#E2DFD7] border border-[#E2DFD7] bg-white">
            {publications.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs"
              >
                <div className="max-w-2xl">
                  <p className="font-mono text-[#5B4B8A]">
                    {item.entryType} · {item.domain} · {item.stage} ·{' '}
                    {item.isVerified ? 'Verified' : 'Unverified'}
                  </p>
                  <p className="mt-1 font-editorial text-base font-medium text-[#060B18]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[#475569]">{item.summary}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={item.visibility || 'Public'}
                    onChange={(e) =>
                      void handlePubPatch(item.id, {
                        visibility: e.target.value as
                          | 'Public'
                          | 'Internal'
                          | 'Hidden',
                      })
                    }
                    className="h-8 max-w-[130px] text-xs"
                  >
                    <option value="Public">Public</option>
                    <option value="Internal">Internal Only</option>
                    <option value="Hidden">Hidden</option>
                  </Select>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void handlePubPatch(item.id, {
                        isVerified: !item.isVerified,
                      })
                    }
                  >
                    {item.isVerified ? 'Unverify' : 'Verify'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const handleIssueCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    setIssuing(true);
    try {
      const res = await staffFetch('/api/admin/credentials', {
        method: 'POST',
        body: JSON.stringify({
          userId: selectedRecipientId ? Number(selectedRecipientId) : null,
          holderName,
          documentCategory,
          credentialType,
          projectTitle,
          domain,
          expiresAt: expiresAt || null,
          notes: credNotes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Unable to issue credential.');
        return;
      }
      setSelectedRecipientId('');
      setHolderName('');
      setProjectTitle('');
      setExpiresAt('');
      setCredNotes('');
      onNotify(
        `Credential issued with verification code ${data.credential.verificationCode}.`,
      );
      await onRefresh();
    } finally {
      setIssuing(false);
    }
  };

  const handleCredentialState = async (
    id: number,
    nextStatus: 'Verified' | 'Revoked',
  ) => {
    const res = await staffFetch(`/api/admin/credentials/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: nextStatus,
        revocationReason: revokeReasonMap[id] || null,
      }),
    });
    if (res.ok) {
      onNotify(`Credential updated to ${nextStatus} and logged in audit history.`);
      await onRefresh();
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E2DFD7] pb-4">
        <p className="font-mono text-xs text-[#0891B2]">
          QR Public Verification · Expiration Control · Audit History · Fresh Re-Auth for Revocation
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
          Verifiable Credentials Registry
        </h1>
      </div>

      {queue && queue.credentialRecommendations.length > 0 && (
        <div className="border border-[#DDD6FE] bg-[#FAF8FF] p-5 space-y-3">
          <h2 className="font-editorial text-lg font-medium text-[#060B18]">
            Pending Researcher Credential Recommendations (
            {queue.credentialRecommendations.length})
          </h2>
          {queue.credentialRecommendations.map((rec) => (
            <div
              key={rec.id}
              className="flex flex-wrap items-center justify-between gap-3 border border-[#E2DFD7] bg-white p-4 text-xs"
            >
              <div>
                <p className="font-mono text-[#0891B2]">
                  {rec.documentCategory} · {rec.internName || `#${rec.internUserId}`}
                </p>
                <p className="mt-1 text-[#334155]">{rec.rationale}</p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={async () => {
                    const res = await staffFetch(
                      `/api/admin/credential-recommendations/${rec.id}`,
                      { method: 'PATCH', body: JSON.stringify({ approve: true }) },
                    );
                    if (res.ok) {
                      onNotify('Recommended credential authorized and issued.');
                      await onRefresh();
                    }
                  }}
                >
                  Approve &amp; Issue
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const res = await staffFetch(
                      `/api/admin/credential-recommendations/${rec.id}`,
                      { method: 'PATCH', body: JSON.stringify({ approve: false }) },
                    );
                    if (res.ok) {
                      onNotify('Recommendation declined.');
                      await onRefresh();
                    }
                  }}
                >
                  Decline
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleIssueCredential}
          className="space-y-4 border border-[#E2DFD7] bg-white p-6 lg:col-span-5"
        >
          <h2 className="font-editorial text-xl font-medium text-[#060B18]">
            Issue New Credential
          </h2>
          <div>
            <Label>Link Registered Account</Label>
            <Select
              value={selectedRecipientId}
              onChange={(e) => {
                setSelectedRecipientId(e.target.value);
                const found = usersList.find(
                  (u) => String(u.id) === e.target.value,
                );
                if (found) setHolderName(found.fullName);
              }}
            >
              <option value="">Manual recipient entry...</option>
              {usersList.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} ({u.email})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Holder Full Name</Label>
            <Input
              required
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
            />
          </div>
          <div>
            <Label>Document Category</Label>
            <Select
              value={documentCategory}
              onChange={(e) => {
                const next = e.target.value as CredentialDocumentType;
                setDocumentCategory(next);
                setCredentialType(`Research Internship ${next}`);
              }}
            >
              {CREDENTIAL_DOCUMENT_TYPES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Display Title</Label>
            <Input
              required
              value={credentialType}
              onChange={(e) => setCredentialType(e.target.value)}
            />
          </div>
          <div>
            <Label>Project / Programme Title</Label>
            <Input
              required
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Domain</Label>
              <Select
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
              <Label>Expiration Date (Optional)</Label>
              <Input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label>Verification Notes</Label>
            <Input
              value={credNotes}
              onChange={(e) => setCredNotes(e.target.value)}
              placeholder="Optional milestone notes"
            />
          </div>
          <Button type="submit" disabled={issuing} className="w-full">
            <ShieldCheck className="h-4 w-4 mr-1.5" />
            {issuing ? 'Issuing…' : 'Authorize & Issue QR Credential'}
          </Button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          <h2 className="font-editorial text-xl font-medium text-[#060B18]">
            Issued Registry ({credentialsList.length})
          </h2>
          {credentialsList.length === 0 ? (
            <EmptyState
              kicker="Registry"
              title="No credentials issued yet"
              description="Issued credentials generate a unique code, scannable QR code linked to /verify, and immutable audit history."
            />
          ) : (
            <div className="divide-y divide-[#E2DFD7] border border-[#E2DFD7] bg-white">
              {credentialsList.map((c) => {
                const verifyUrl =
                  typeof window !== 'undefined'
                    ? `${window.location.origin}/verify?code=${encodeURIComponent(c.verificationCode)}`
                    : `/verify?code=${encodeURIComponent(c.verificationCode)}`;
                const auditEvents = Array.isArray(c.auditHistory)
                  ? c.auditHistory
                  : [];
                return (
                  <div key={c.id} className="p-5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="border border-[#ECE9E1] bg-[#FAF9F6] p-1.5 shrink-0">
                          <QRCodeSVG value={verifyUrl} size={56} />
                        </div>
                        <div>
                          <p className="font-mono font-medium text-[#0891B2]">
                            {c.verificationCode} · {c.status}
                            {c.expiresAt
                              ? ` · Expires ${new Date(c.expiresAt).toLocaleDateString()}`
                              : ''}
                          </p>
                          <p className="mt-1 text-sm font-medium text-[#060B18]">
                            {c.holderName} — {c.credentialType}
                          </p>
                          <p className="text-[#64748B]">
                            {c.projectTitle} ({c.domain})
                          </p>
                          {c.revocationReason && (
                            <p className="mt-1 text-[#B91C1C]">
                              Revocation Reason: {c.revocationReason}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-1.5 min-w-[180px]">
                        <Input
                          placeholder="Reason for revocation"
                          value={revokeReasonMap[c.id] || ''}
                          onChange={(e) =>
                            setRevokeReasonMap((p) => ({
                              ...p,
                              [c.id]: e.target.value,
                            }))
                          }
                          className="h-7 text-[11px]"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void handleCredentialState(
                              c.id,
                              c.status === 'Revoked' ? 'Verified' : 'Revoked',
                            )
                          }
                        >
                          {c.status === 'Revoked'
                            ? 'Reinstate Credential'
                            : 'Revoke (Fresh Re-Auth)'}
                        </Button>
                      </div>
                    </div>
                    {auditEvents.length > 0 && (
                      <div className="border-t border-[#ECE9E1] pt-2 font-mono text-[11px] text-[#64748B] space-y-1">
                        {auditEvents.map((ev, i) => (
                          <div key={i}>
                            • {ev.action} by {ev.actorEmail} ({new Date(ev.timestamp).toLocaleString()})
                            {ev.reason ? ` — ${ev.reason}` : ''}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function LiveSessionsAndTasksView({
  mode,
  queue,
  tasksList,
  attendanceList,
  ideasList,
  staffFetch,
  onRefresh,
  onNotify,
}: {
  mode: 'live-sessions' | 'tasks-attendance' | 'research-ideas';
  queue: GovernanceQueuePayload | null;
  tasksList: Array<{
    id: number;
    title: string;
    internName: string;
    projectTitle: string;
    status: string;
    dueDate: string;
  }>;
  attendanceList: Array<{
    id: number;
    internName: string;
    sessionTitle: string;
    sessionDate: string;
    attendanceStatus: string;
    individualProgressNote: string | null;
  }>;
  ideasList: Array<ResearchIdea & { authorName?: string; authorEmail?: string }>;
  staffFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  if (mode === 'live-sessions') {
    const proposals = queue?.sessionProposals ?? [];
    return (
      <div className="space-y-6">
        <div className="border-b border-[#E2DFD7] pb-4">
          <p className="font-mono text-xs text-[#0891B2]">
            Fixed Cohort Schedule · Fridays &amp; Sundays · 7:00 PM – 9:00 PM Asia/Kolkata
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
            Live Sessions Governance
          </h1>
        </div>
        {proposals.length === 0 ? (
          <EmptyState
            kicker="Session Schedule"
            title="No pending live session proposals"
            description="Researcher-proposed Friday and Sunday 7:00–9:00 PM IST mentorship sessions awaiting approval appear here."
          />
        ) : (
          <div className="divide-y divide-[#E2DFD7] border border-[#E2DFD7] bg-white">
            {proposals.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs"
              >
                <div>
                  <p className="font-mono text-[#5B4B8A] inline-flex items-center gap-1.5">
                    <Video className="h-3.5 w-3.5" />
                    {s.sessionDay} · {s.sessionDate} · 7:00–9:00 PM {s.timezone} · Host: {s.hostName}
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#060B18]">{s.title}</p>
                  <p className="text-[#475569]">{s.agenda}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={async () => {
                      const res = await staffFetch(`/api/admin/session-proposals/${s.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ approvalStatus: 'Approved' }),
                      });
                      if (res.ok) {
                        onNotify('Live session approved.');
                        await onRefresh();
                      }
                    }}
                  >
                    Approve Session
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      const res = await staffFetch(`/api/admin/session-proposals/${s.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ approvalStatus: 'Declined' }),
                      });
                      if (res.ok) {
                        onNotify('Live session declined.');
                        await onRefresh();
                      }
                    }}
                  >
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'tasks-attendance') {
    return (
      <div className="space-y-8">
        <div className="border-b border-[#E2DFD7] pb-4">
          <h1 className="font-editorial text-2xl font-medium text-[#060B18]">
            Tasks and Attendance Oversight
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Live cross-programme log of assigned intern tasks and weekly Friday/Sunday session attendance.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="font-editorial text-lg font-medium text-[#060B18]">
            Assigned Research Tasks ({tasksList.length})
          </h2>
          {tasksList.length === 0 ? (
            <p className="text-sm text-[#64748B]">No research tasks assigned yet.</p>
          ) : (
            <div className="overflow-x-auto border border-[#E2DFD7] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2DFD7] bg-[#F7F5EF] font-mono text-[#475569]">
                  <tr>
                    <th className="px-4 py-2.5">Task</th>
                    <th className="px-4 py-2.5">Intern</th>
                    <th className="px-4 py-2.5">Project</th>
                    <th className="px-4 py-2.5">Due</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE9E1]">
                  {tasksList.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-2.5 font-medium text-[#060B18]">{t.title}</td>
                      <td className="px-4 py-2.5">{t.internName}</td>
                      <td className="px-4 py-2.5 text-[#475569]">{t.projectTitle}</td>
                      <td className="px-4 py-2.5 font-mono">{t.dueDate}</td>
                      <td className="px-4 py-2.5 font-mono text-[#0891B2]">{t.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-editorial text-lg font-medium text-[#060B18]">
            Session Attendance Records ({attendanceList.length})
          </h2>
          {attendanceList.length === 0 ? (
            <p className="text-sm text-[#64748B]">No attendance records logged yet.</p>
          ) : (
            <div className="overflow-x-auto border border-[#E2DFD7] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2DFD7] bg-[#F7F5EF] font-mono text-[#475569]">
                  <tr>
                    <th className="px-4 py-2.5">Intern</th>
                    <th className="px-4 py-2.5">Session</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Progress Review Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE9E1]">
                  {attendanceList.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-2.5 font-medium text-[#060B18]">{a.internName}</td>
                      <td className="px-4 py-2.5">{a.sessionTitle} ({a.sessionDate})</td>
                      <td className="px-4 py-2.5 font-mono text-[#15803D]">{a.attendanceStatus}</td>
                      <td className="px-4 py-2.5 text-[#475569]">{a.individualProgressNote || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-4">
        <h1 className="font-editorial text-2xl font-medium text-[#060B18]">
          Research Ideas Governance ({ideasList.length})
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Review intern-submitted research proposals and approve public discovery visibility.
        </p>
      </div>
      {ideasList.length === 0 ? (
        <EmptyState
          kicker="Research Ideas"
          title="No submitted research ideas"
          description="Intern proposals submitted via the Intern Portal appear here."
        />
      ) : (
        <div className="divide-y divide-[#E2DFD7] border border-[#E2DFD7] bg-white">
          {ideasList.map((idea) => (
            <div key={idea.id} className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs">
              <div className="max-w-2xl">
                <p className="font-mono text-[#5B4B8A]">
                  {idea.authorName || 'Intern'} · Visibility: {idea.visibility} ·{' '}
                  {idea.adminDiscoveryApproved ? 'Discovery Approved' : 'Internal Only'}
                </p>
                <p className="mt-1 text-sm font-medium text-[#060B18]">{idea.title}</p>
                <p className="mt-1 text-[#475569]">{idea.researchProblem}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={idea.adminDiscoveryApproved ? 'outline' : 'primary'}
                  onClick={async () => {
                    const res = await staffFetch(`/api/admin/research-ideas/${idea.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ adminDiscoveryApproved: !idea.adminDiscoveryApproved }),
                    });
                    if (res.ok) {
                      onNotify('Idea public discovery setting updated.');
                      await onRefresh();
                    }
                  }}
                >
                  {idea.adminDiscoveryApproved ? 'Revoke Discovery' : 'Approve Discovery'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Keep unused icon warnings quiet
void AlertTriangle;
void CheckCircle2;
void Plus;
