import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Bell,
  BookMarked,
  BookOpen,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Compass,
  FolderOpen,
  GitBranch,
  GitCommitHorizontal,
  LayoutDashboard,
  Lightbulb,
  NotebookPen,
  Scale,
  Settings,
  Sparkles,
  UserCircle,
  Video,
} from 'lucide-react';
import { PortalShell } from '../../components/layout/PortalShell.tsx';
import {
  Button,
  EmptyState,
  Skeleton,
  StageProgressBar,
} from '../../components/ui/Primitives.tsx';
import {
  AssignedTasksView,
  CalendarView,
  LiveSessionsView,
  ResourcesView,
} from '../../components/portals/intern/TasksAndSessionsSection.tsx';
import {
  ResearchIdeasView,
  ResearchWorkspaceView,
} from '../../components/portals/intern/WorkspaceAndIdeasSection.tsx';
import {
  CertificatesView,
  ContributionsView,
  NotificationsView,
  PublicationsView,
  ResearchJournalView,
  ResearchProfileView,
  SupportSettingsView,
} from '../../components/portals/intern/ProfileCredentialsSection.tsx';
import { ResearchIntelligenceWorkspace } from '../../components/research/ResearchIntelligenceWorkspace.tsx';
import { ResearchKnowledgeGraph } from '../../components/research/ResearchKnowledgeGraph.tsx';
import { ResearchIntegrityAndEligibilityPanel } from '../../components/portals/ResearchIntegrityAndEligibilityPanel.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { AppLink } from '../../context/RouterContext.tsx';
import { authFetch } from '../../lib/firebase.ts';
import type {
  CohortSession,
  CredentialRecord,
  CreditContributionRecord,
  InternContribution,
  InternTask,
  InternshipApplication,
  PortalNotification,
  PublicationOrBook,
  ResearchIdea,
  ResearchJournalEntry,
  ResearchStage,
  SharedResource,
  SupportTicket,
  WorkspaceItem,
} from '../../types/research.ts';

interface OverviewPayload {
  activeApplication: {
    id: number;
    status: string;
    preferredDuration: string;
    submissionMode: string;
    projectId: number | null;
    projectTitle: string;
    projectDomain: string;
    projectStage: ResearchStage;
    enrolledAt: string | null;
    targetEndDate: string | null;
    remainingDays: number | null;
  } | null;
  mentor: { id: number; fullName: string; email: string } | null;
  taskStats: {
    total: number;
    pending: number;
    approved: number;
    completionPct: number | null;
  };
  attendanceStats: {
    present: number;
    recorded: number;
    ratePct: number | null;
  };
  approvedContributions: number;
  totalContributions: number;
  verifiedCredentialsCount: number;
  unreadNotifications: number;
  upcomingSessions: CohortSession[];
  recentFeedback: Array<{
    source: string;
    title: string;
    comment: string;
    date: string;
  }>;
}

export function InternPortalPage() {
  const { profile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [applications, setApplications] = useState<InternshipApplication[]>([]);
  const [tasks, setTasks] = useState<InternTask[]>([]);
  const [workspaceItems, setWorkspaceItems] = useState<WorkspaceItem[]>([]);
  const [sessions, setSessions] = useState<CohortSession[]>([]);
  const [resources, setResources] = useState<SharedResource[]>([]);
  const [ideas, setIdeas] = useState<ResearchIdea[]>([]);
  const [contributions, setContributions] = useState<InternContribution[]>([]);
  const [creditRecords, setCreditRecords] = useState<
    CreditContributionRecord[]
  >([]);
  const [journalEntries, setJournalEntries] = useState<ResearchJournalEntry[]>(
    [],
  );
  const [publications, setPublications] = useState<PublicationOrBook[]>([]);
  const [credentials, setCredentials] = useState<CredentialRecord[]>([]);
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [
        ovRes,
        appRes,
        taskRes,
        wsRes,
        sessRes,
        resRes,
        ideaRes,
        contribRes,
        jourRes,
        pubRes,
        credRes,
        notifRes,
        supRes,
        creditRes,
      ] = await Promise.all([
        authFetch('/api/intern/overview'),
        authFetch('/api/applications/mine'),
        authFetch('/api/intern/tasks'),
        authFetch('/api/intern/workspace'),
        authFetch('/api/sessions'),
        authFetch('/api/resources'),
        authFetch('/api/intern/ideas'),
        authFetch('/api/intern/contributions'),
        authFetch('/api/intern/journal'),
        fetch('/api/publications'),
        authFetch('/api/credentials/mine'),
        authFetch('/api/notifications'),
        authFetch('/api/support'),
        authFetch('/api/credit-ledger'),
      ]);

      if (ovRes.ok) setOverview((await ovRes.json()).overview ?? null);
      if (appRes.ok) setApplications((await appRes.json()).applications ?? []);
      if (taskRes.ok) setTasks((await taskRes.json()).tasks ?? []);
      if (wsRes.ok) setWorkspaceItems((await wsRes.json()).items ?? []);
      if (sessRes.ok) setSessions((await sessRes.json()).sessions ?? []);
      if (resRes.ok) setResources((await resRes.json()).resources ?? []);
      if (ideaRes.ok) setIdeas((await ideaRes.json()).ideas ?? []);
      if (contribRes.ok)
        setContributions((await contribRes.json()).contributions ?? []);
      if (jourRes.ok) setJournalEntries((await jourRes.json()).entries ?? []);
      if (pubRes.ok) setPublications((await pubRes.json()).items ?? []);
      if (credRes.ok) setCredentials((await credRes.json()).credentials ?? []);
      if (notifRes.ok)
        setNotifications((await notifRes.json()).notifications ?? []);
      if (supRes.ok) setTickets((await supRes.json()).tickets ?? []);
      if (creditRes.ok)
        setCreditRecords((await creditRes.json()).records ?? []);
    } catch (err) {
      console.error('Failed to load Intern Portal data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (profile) {
      void loadAll();
    }
  }, [profile, loadAll]);

  const handleSubmitDraftApplication = async (appId: number) => {
    const res = await authFetch(`/api/intern/applications/${appId}`, {
      method: 'PATCH',
      body: JSON.stringify({ submitNow: true, policyConsent: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      setToast(data.error || 'Unable to submit draft application.');
      return;
    }
    setToast('Draft application submitted for formal review.');
    await loadAll();
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navItems = [
    {
      id: 'overview',
      label: 'Overview',
      icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'my-research',
      label: 'My Research',
      icon: <Compass className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'tasks',
      label: 'Assigned Tasks',
      icon: <CheckSquare className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'workspace',
      label: 'Research Workspace',
      icon: <BookMarked className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'sessions',
      label: 'Live Sessions',
      icon: <Video className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'calendar',
      label: 'Calendar',
      icon: <Calendar className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'resources',
      label: 'Resources',
      icon: <FolderOpen className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'ideas',
      label: 'Research Ideas',
      icon: <Lightbulb className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'contributions',
      label: 'Contributions',
      icon: <GitCommitHorizontal className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'journal',
      label: 'Research Journal',
      icon: <NotebookPen className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'publications',
      label: 'Publications',
      icon: <BookOpen className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'certificates',
      label: 'Certificates',
      icon: <Award className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'intelligence',
      label: 'Research Intelligence',
      icon: <Sparkles className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'knowledge-graph',
      label: 'Knowledge Graph',
      icon: <GitBranch className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'integrity',
      label: 'Integrity & Eligibility',
      icon: <Scale className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'profile',
      label: 'Research Profile',
      icon: <UserCircle className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'notifications',
      label:
        unreadCount > 0 ? `Notifications (${unreadCount})` : 'Notifications',
      icon: <Bell className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'support',
      label: 'Support and Settings',
      icon: <Settings className="h-4 w-4 shrink-0" />,
    },
  ];

  return (
    <PortalShell
      portalName="Intern Portal"
      portalRoleLabel="Research Interns"
      allowedRoles={['intern']}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      navItems={navItems}
      headerAction={
        <AppLink to="/apply">
          <Button size="sm" variant="outline">
            New Application
          </Button>
        </AppLink>
      }
    >
      {toast && (
        <div className="mb-6 flex items-center justify-between border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs font-medium text-[#15803D]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <>
          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="border-b border-[#E2DFD7] pb-4">
                <p className="font-mono text-xs text-[#0891B2]">
                  Remote Research Cohort · Friday & Sunday · 7:00 PM – 9:00 PM
                  Asia/Kolkata
                </p>
                <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
                  Welcome, {profile?.fullName}
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                  Every progress figure below reflects live PostgreSQL records
                  for your enrollment, tasks, attendance, and mentor reviews.
                </p>
              </div>

              {/* Active Project & Mentor Banner */}
              {overview?.activeApplication ? (
                <div className="border border-[#0C1427] bg-white p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-mono text-xs text-[#5B4B8A]">
                        Assigned Research Track ·{' '}
                        {overview.activeApplication.projectDomain} · Status:{' '}
                        <span className="text-[#0891B2] font-medium">
                          {overview.activeApplication.status}
                        </span>
                      </p>
                      <h2 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
                        {overview.activeApplication.projectTitle}
                      </h2>
                    </div>
                    <div className="text-right font-mono text-xs text-[#475569]">
                      <p>
                        Duration: {overview.activeApplication.preferredDuration}
                      </p>
                      <p className="mt-1 text-[#060B18] tabular-nums">
                        {overview.activeApplication.remainingDays !== null
                          ? `${overview.activeApplication.remainingDays} days remaining`
                          : 'Remaining duration starts upon Enrolled status'}
                      </p>
                    </div>
                  </div>

                  <StageProgressBar
                    stage={overview.activeApplication.projectStage}
                  />

                  <div className="grid gap-4 border-t border-[#ECE9E1] pt-4 text-xs sm:grid-cols-2">
                    <div>
                      <p className="font-mono text-[#64748B]">Assigned Mentor</p>
                      <p className="mt-1 text-sm font-medium text-[#060B18]">
                        {overview.mentor
                          ? `${overview.mentor.fullName} (${overview.mentor.email})`
                          : 'Awaiting mentor assignment'}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[#64748B]">
                        Weekly Live Cadence
                      </p>
                      <p className="mt-1 text-sm text-[#334155]">
                        Every Friday & Sunday · 7:00 PM – 9:00 PM Asia/Kolkata
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyState
                  kicker="Enrollment Pending"
                  title="No active research internship enrollment yet"
                  description="Apply to an open 3-month or 6-month remote research project, or submit your own research idea to begin."
                  action={
                    <AppLink to="/apply">
                      <Button>Start Internship Application</Button>
                    </AppLink>
                  }
                />
              )}

              {/* Live Metric Strip (strictly genuine DB data, never fabricated) */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="border border-[#E2DFD7] bg-white p-5">
                  <p className="font-mono text-xs text-[#64748B]">
                    Task Progress
                  </p>
                  <p className="mt-2 font-mono text-2xl font-medium text-[#060B18] tabular-nums">
                    {overview?.taskStats.completionPct !== null &&
                    overview?.taskStats.completionPct !== undefined
                      ? `${overview.taskStats.completionPct}%`
                      : 'No tasks yet'}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {overview?.taskStats.approved ?? 0} approved of{' '}
                    {overview?.taskStats.total ?? 0} assigned
                  </p>
                </div>

                <div className="border border-[#E2DFD7] bg-white p-5">
                  <p className="font-mono text-xs text-[#64748B]">
                    Pending Tasks
                  </p>
                  <p className="mt-2 font-mono text-2xl font-medium text-[#060B18] tabular-nums">
                    {overview?.taskStats.pending ?? 0}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('tasks')}
                    className="mt-1 text-xs font-medium text-[#0891B2] hover:underline cursor-pointer"
                  >
                    Open Assigned Tasks
                  </button>
                </div>

                <div className="border border-[#E2DFD7] bg-white p-5">
                  <p className="font-mono text-xs text-[#64748B]">
                    Live Session Attendance
                  </p>
                  <p className="mt-2 font-mono text-2xl font-medium text-[#060B18] tabular-nums">
                    {overview?.attendanceStats.ratePct !== null &&
                    overview?.attendanceStats.ratePct !== undefined
                      ? `${overview.attendanceStats.ratePct}%`
                      : 'Not recorded'}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {overview?.attendanceStats.present ?? 0} present /{' '}
                    {overview?.attendanceStats.recorded ?? 0} logged sessions
                  </p>
                </div>

                <div className="border border-[#E2DFD7] bg-white p-5">
                  <p className="font-mono text-xs text-[#64748B]">
                    Approved Milestones & Credentials
                  </p>
                  <p className="mt-2 font-mono text-2xl font-medium text-[#060B18] tabular-nums">
                    {overview?.approvedContributions ?? 0} /{' '}
                    {overview?.verifiedCredentialsCount ?? 0}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Contributions approved · Verified credentials
                  </p>
                </div>
              </div>

              {/* Upcoming Live Sessions & Recent Mentor Feedback */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="border border-[#E2DFD7] bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-editorial text-lg font-medium text-[#060B18]">
                      Upcoming Live Sessions (IST)
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('sessions')}
                      className="font-mono text-xs text-[#0891B2] hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {!overview?.upcomingSessions.length ? (
                    <p className="text-sm text-[#64748B]">
                      No upcoming Friday or Sunday sessions have been scheduled
                      yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#ECE9E1]">
                      {overview.upcomingSessions.map((s) => (
                        <div key={s.id} className="py-3 first:pt-0 last:pb-0">
                          <p className="font-mono text-xs text-[#5B4B8A]">
                            {s.sessionDay} · {s.sessionDate} · 7:00 PM – 9:00 PM
                            Asia/Kolkata
                          </p>
                          <p className="mt-0.5 font-medium text-sm text-[#060B18]">
                            {s.title}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {s.activityType} · Host: {s.hostName}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border border-[#E2DFD7] bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-editorial text-lg font-medium text-[#060B18]">
                      Recent Mentor Feedback
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('tasks')}
                      className="font-mono text-xs text-[#0891B2] hover:underline cursor-pointer"
                    >
                      Task Reviews
                    </button>
                  </div>
                  {!overview?.recentFeedback.length ? (
                    <p className="text-sm text-[#64748B]">
                      Mentor comments from task reviews, weekly individual
                      progress checks, and application evaluations will appear
                      here once recorded.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#ECE9E1]">
                      {overview.recentFeedback.map((fb, idx) => (
                        <div key={idx} className="py-3 first:pt-0 last:pb-0">
                          <p className="font-mono text-xs text-[#0891B2]">
                            {fb.source} · {fb.title}
                          </p>
                          <p className="mt-1 text-sm text-[#334155]">
                            {fb.comment}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. MY RESEARCH */}
          {activeTab === 'my-research' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DFD7] pb-4">
                <div>
                  <p className="font-mono text-xs text-[#5B4B8A]">
                    Enrollment States: Draft · Submitted · Under Review ·
                    Interview Requested · Accepted · Waitlisted · Rejected ·
                    Enrolled
                  </p>
                  <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
                    My Research & Applications
                  </h1>
                </div>
                <AppLink to="/apply">
                  <Button size="sm">Apply to Project / Submit Idea</Button>
                </AppLink>
              </div>

              {applications.length === 0 ? (
                <EmptyState
                  kicker="No Applications Recorded"
                  title="You have not applied to a research track yet"
                  description="Select an existing research project or propose your own original research idea through the structured 3-month or 6-month remote internship application."
                  action={
                    <AppLink to="/apply">
                      <Button>Open Enrollment Application</Button>
                    </AppLink>
                  }
                />
              ) : (
                <div className="space-y-4">
                  {applications.map((app) => (
                    <article
                      key={app.id}
                      className="border border-[#E2DFD7] bg-white p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="font-mono text-xs text-[#5B4B8A]">
                            {app.submissionMode === 'own_idea'
                              ? 'Original Research Idea Track'
                              : app.projectDomain}{' '}
                            · {app.preferredDuration} · Remote
                          </p>
                          <h2 className="mt-1 font-editorial text-xl font-medium text-[#060B18]">
                            {app.projectTitle}
                          </h2>
                          <p className="mt-1 font-mono text-xs text-[#64748B]">
                            Submitted{' '}
                            {new Date(app.createdAt).toLocaleDateString()}
                            {app.assignedMentorName
                              ? ` · Assigned Mentor: ${app.assignedMentorName}`
                              : ''}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="font-mono text-xs font-medium text-[#0891B2]">
                            Status: {app.status}
                          </span>
                          {app.status === 'Draft' && (
                            <div className="mt-2">
                              <Button
                                size="sm"
                                onClick={() =>
                                  void handleSubmitDraftApplication(app.id)
                                }
                              >
                                Submit Draft Application
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>

                      {app.projectStage && (
                        <StageProgressBar stage={app.projectStage} />
                      )}

                      <div className="grid gap-3 border-t border-[#ECE9E1] pt-3 text-xs text-[#475569] sm:grid-cols-3">
                        <p>
                          <strong className="text-[#060B18]">Institution:</strong>{' '}
                          {app.institution || app.academicBackground}
                        </p>
                        <p>
                          <strong className="text-[#060B18]">
                            Availability:
                          </strong>{' '}
                          {app.weeklyAvailability || 'Fri & Sun 7–9 PM IST'}
                        </p>
                        <p>
                          <strong className="text-[#060B18]">
                            Target Window:
                          </strong>{' '}
                          {app.enrolledAt && app.targetEndDate
                            ? `${new Date(app.enrolledAt).toLocaleDateString()} → ${new Date(app.targetEndDate).toLocaleDateString()}`
                            : 'Activated upon Enrolled status'}
                        </p>
                      </div>

                      {app.reviewerNote && (
                        <div className="border border-[#ECE9E1] bg-[#FAF9F6] p-3.5 text-xs text-[#334155]">
                          <strong className="font-mono text-[#5B4B8A]">
                            Review Note:
                          </strong>{' '}
                          {app.reviewerNote}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. ASSIGNED TASKS */}
          {activeTab === 'tasks' && (
            <AssignedTasksView
              tasks={tasks}
              onRefresh={loadAll}
              onNotify={setToast}
            />
          )}

          {/* 4. RESEARCH WORKSPACE */}
          {activeTab === 'workspace' && (
            <ResearchWorkspaceView
              items={workspaceItems}
              onRefresh={loadAll}
              onNotify={setToast}
            />
          )}

          {/* 5. LIVE SESSIONS */}
          {activeTab === 'sessions' && <LiveSessionsView sessions={sessions} />}

          {/* 6. CALENDAR */}
          {activeTab === 'calendar' && (
            <CalendarView
              sessions={sessions}
              tasks={tasks}
              enrolledAt={overview?.activeApplication?.enrolledAt ?? null}
              targetEndDate={overview?.activeApplication?.targetEndDate ?? null}
            />
          )}

          {/* 7. RESOURCES */}
          {activeTab === 'resources' && profile && (
            <ResourcesView
              resources={resources}
              currentUserId={profile.id}
              onRefresh={loadAll}
              onNotify={setToast}
            />
          )}

          {/* 8. RESEARCH IDEAS */}
          {activeTab === 'ideas' && (
            <ResearchIdeasView
              ideas={ideas}
              onRefresh={loadAll}
              onNotify={setToast}
            />
          )}

          {/* 9. CONTRIBUTIONS */}
          {activeTab === 'contributions' && (
            <ContributionsView
              contributions={contributions}
              creditRecords={creditRecords}
              onRefresh={loadAll}
              onNotify={setToast}
            />
          )}

          {/* 10. RESEARCH JOURNAL */}
          {activeTab === 'journal' && (
            <ResearchJournalView
              entries={journalEntries}
              onRefresh={loadAll}
              onNotify={setToast}
            />
          )}

          {/* 11. PUBLICATIONS */}
          {activeTab === 'publications' && (
            <PublicationsView publications={publications} />
          )}

          {/* 12. CERTIFICATES */}
          {activeTab === 'certificates' && (
            <CertificatesView credentials={credentials} onNotify={setToast} />
          )}

          {/* 13. RESEARCH PROFILE */}
          {activeTab === 'profile' && profile && (
            <ResearchProfileView
              profile={profile}
              onProfileSaved={async () => {
                await refreshProfile();
              }}
              onNotify={setToast}
            />
          )}

          {/* 14. NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <NotificationsView
              notifications={notifications}
              onRefresh={loadAll}
              onJumpTab={setActiveTab}
            />
          )}

          {/* 15. SUPPORT AND SETTINGS */}
          {activeTab === 'support' && (
            <SupportSettingsView
              tickets={tickets}
              onRefresh={loadAll}
              onNotify={setToast}
            />
          )}

          {/* 16. EEREVNA RESEARCH INTELLIGENCE (OPTIONAL AI WORKSPACE) */}
          {activeTab === 'intelligence' && (
            <ResearchIntelligenceWorkspace
              defaultProjectId={overview?.activeApplication?.projectId ?? null}
              projects={
                overview?.activeApplication?.projectId
                  ? [
                      {
                        id: overview.activeApplication.projectId,
                        title: overview.activeApplication.projectTitle,
                        confidentialityClassification: 'Internal Consortium',
                      },
                    ]
                  : []
              }
            />
          )}

          {/* 17. AUTHORIZED RESEARCH KNOWLEDGE GRAPH */}
          {activeTab === 'knowledge-graph' && (
            <ResearchKnowledgeGraph useAuthenticatedScope />
          )}

          {/* 18. RESEARCH INTEGRITY, COMPLETION ELIGIBILITY & INTEGRATIONS */}
          {activeTab === 'integrity' && (
            <ResearchIntegrityAndEligibilityPanel
              showEligibility
              projects={
                overview?.activeApplication?.projectId
                  ? [
                      {
                        id: overview.activeApplication.projectId,
                        title: overview.activeApplication.projectTitle,
                      },
                    ]
                  : []
              }
            />
          )}
        </>
      )}
    </PortalShell>
  );
}
