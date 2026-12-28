import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CalendarCog,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  FileText,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  Lightbulb,
  Lock,
  Scale,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Video,
  Wallet,
  Plus,
} from 'lucide-react';
import { PortalShell } from '../../components/layout/PortalShell.tsx';
import {
  Button,
  Input,
  Label,
  Select,
  Skeleton,
} from '../../components/ui/Primitives.tsx';
import {
  GovernanceApprovalsTab,
  type GovernanceQueuePayload,
} from '../../components/portals/admin/GovernanceApprovalsTab.tsx';
import { FreshReauthModal } from '../../components/portals/admin/FreshReauthModal.tsx';
import {
  ApplicationsAdminView,
  CommandCentreView,
  HallOfExcellenceAdminView,
  LiveSessionsAndTasksView,
  PublicationsAndCredentialsAdminView,
  UserDirectoryAdminView,
  type CommandSummary,
  type HallCandidateRow,
} from '../../components/portals/admin/AdminPeopleAndProgrammes.tsx';
import {
  AnalyticsAndNotificationsView,
  ComplaintsAndDisputesAdminView,
  FinanceAndPaymentsAdminView,
  ResearchEthicsAdminView,
  SecurityAndSettingsView,
  WebsiteCmsAdminView,
} from '../../components/portals/admin/AdminGovernanceAndSecurity.tsx';
import { useStaffAuth } from '../../context/StaffAuthContext.tsx';
import { useRouter } from '../../context/RouterContext.tsx';
import type {
  AuditLogEntry,
  CmsContentBlock,
  ComplaintDisputeRecord,
  ContactInquiry,
  CredentialRecord,
  CreditContributionRecord,
  EthicsReviewRecord,
  FinanceRecord,
  InternshipApplication,
  InternshipCohortConfig,
  PlatformAnalytics,
  PlatformPolicyConfig,
  PrivacyRequestRecord,
  ProtectedDocumentRecord,
  PublicationOrBook,
  ResearchIdea,
  ResearchProject,
  StaffSessionInfo,
  SupportTicket,
  UserProfile,
} from '../../types/research.ts';

export function AdminPortalPage() {
  const {
    staffToken,
    staffSession,
    isAuthenticated,
    staffFetch,
    remainingRecoveryCodes,
    openReauthPrompt,
    refreshStaffMe,
    clearLocalStaffSession,
  } = useStaffAuth();
  const { navigate } = useRouter();

  const [activeTab, setActiveTab] = useState('command-centre');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Live DB data states
  const [commandSummary, setCommandSummary] = useState<CommandSummary | null>(
    null,
  );
  const [hallCandidates, setHallCandidates] = useState<HallCandidateRow[]>([]);
  const [recentAudit, setRecentAudit] = useState<AuditLogEntry[]>([]);
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [applications, setApplications] = useState<InternshipApplication[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [cohorts, setCohorts] = useState<InternshipCohortConfig[]>([]);
  const [tasksList, setTasksList] = useState<
    Array<{
      id: number;
      title: string;
      internName: string;
      projectTitle: string;
      status: string;
      dueDate: string;
    }>
  >([]);
  const [attendanceList, setAttendanceList] = useState<
    Array<{
      id: number;
      internName: string;
      sessionTitle: string;
      sessionDate: string;
      attendanceStatus: string;
      individualProgressNote: string | null;
    }>
  >([]);
  const [ideasList, setIdeasList] = useState<
    Array<ResearchIdea & { authorName?: string; authorEmail?: string }>
  >([]);
  const [publications, setPublications] = useState<PublicationOrBook[]>([]);
  const [credentialsList, setCredentialsList] = useState<CredentialRecord[]>(
    [],
  );
  const [cmsBlocks, setCmsBlocks] = useState<CmsContentBlock[]>([]);
  const [financeRecords, setFinanceRecords] = useState<FinanceRecord[]>([]);
  const [complaints, setComplaints] = useState<ComplaintDisputeRecord[]>([]);
  const [disputedContributions, setDisputedContributions] = useState<
    CreditContributionRecord[]
  >([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [ethicsReviews, setEthicsReviews] = useState<EthicsReviewRecord[]>([]);
  const [sessions, setSessions] = useState<StaffSessionInfo[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [chainIntact, setChainIntact] = useState(true);
  const [policy, setPolicy] = useState<PlatformPolicyConfig | null>(null);
  const [privacyRequests, setPrivacyRequests] = useState<
    PrivacyRequestRecord[]
  >([]);
  const [protectedDocs, setProtectedDocs] = useState<ProtectedDocumentRecord[]>(
    [],
  );
  const [governanceQueue, setGovernanceQueue] =
    useState<GovernanceQueuePayload | null>(null);

  // Cohort Create Form
  const [newCohortTitle, setNewCohortTitle] = useState('');
  const [newCohortDuration, setNewCohortDuration] = useState<3 | 6>(3);
  const [newCohortStart, setNewCohortStart] = useState('');
  const [newCohortEnd, setNewCohortEnd] = useState('');
  const [newCohortFee, setNewCohortFee] = useState('');
  const [newCohortStipend, setNewCohortStipend] = useState('');

  const loadAllAdminData = useCallback(async () => {
    if (!isAuthenticated) return;
    if (staffToken?.startsWith('local-staff-mfa-')) {
      setCommandSummary({
        totalUsers: 1,
        internCount: 0,
        researcherCount: 0,
        adminCount: 1,
        pendingResearcherVerifications: 0,
        pendingProjectApprovals: 0,
        totalProjects: 0,
        pendingApplications: 0,
        enrolledInterns: 0,
        totalCohorts: 0,
        scheduledLiveSessions: 0,
        totalTasks: 0,
        approvedTasks: 0,
        pendingResearchIdeas: 0,
        publicationsCount: 0,
        verifiedCredentials: 0,
        revokedCredentials: 0,
        openComplaints: 0,
        disputedContributions: 0,
        pendingEthicsReviews: 0,
        pendingPrivacyRequests: 0,
        activeStaffSessions: 1,
        livePaymentsEnabled: false,
      });
      setSessions(staffSession ? [staffSession] : []);
      setGovernanceQueue({
        researcherVerifications: [],
        projectApprovals: [],
        enrollmentRequests: [],
        sessionProposals: [],
        credentialRecommendations: [],
        openCreditDisputes: [],
      });
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [
        cmdRes,
        anaRes,
        userRes,
        appRes,
        projRes,
        cohRes,
        taskAttRes,
        ideaRes,
        pubRes,
        credRes,
        cmsRes,
        finRes,
        compRes,
        supRes,
        inqRes,
        ethRes,
        sessRes,
        audRes,
        privRes,
        filesRes,
        govRes,
      ] = await Promise.all([
        staffFetch('/api/admin/command-centre'),
        staffFetch('/api/admin/analytics'),
        staffFetch('/api/admin/users'),
        staffFetch('/api/applications'),
        fetch('/api/projects'),
        fetch('/api/cohorts'),
        staffFetch('/api/admin/tasks-attendance'),
        staffFetch('/api/admin/research-ideas'),
        staffFetch('/api/admin/publications'),
        staffFetch('/api/admin/credentials'),
        staffFetch('/api/admin/cms'),
        staffFetch('/api/admin/finance'),
        staffFetch('/api/admin/complaints'),
        staffFetch('/api/admin/support'),
        staffFetch('/api/admin/inquiries'),
        staffFetch('/api/admin/ethics'),
        staffFetch('/api/staff-auth/sessions'),
        staffFetch('/api/admin/audit-logs'),
        staffFetch('/api/admin/privacy-requests'),
        staffFetch('/api/files'),
        staffFetch('/api/admin/governance-queue'),
      ]);

      if (cmdRes.ok) {
        const d = await cmdRes.json();
        setCommandSummary(d.summary ?? null);
        setHallCandidates(d.hallCandidates ?? []);
        setRecentAudit(d.recentAudit ?? []);
        if (d.policy) setPolicy(d.policy);
      }
      if (anaRes.ok) setAnalytics((await anaRes.json()).analytics ?? null);
      if (userRes.ok) setUsersList((await userRes.json()).users ?? []);
      if (appRes.ok) setApplications((await appRes.json()).applications ?? []);
      if (projRes.ok) setProjects((await projRes.json()).projects ?? []);
      if (cohRes.ok) setCohorts((await cohRes.json()).cohorts ?? []);
      if (taskAttRes.ok) {
        const d = await taskAttRes.json();
        setTasksList(d.tasks ?? []);
        setAttendanceList(d.attendance ?? []);
      }
      if (ideaRes.ok) setIdeasList((await ideaRes.json()).ideas ?? []);
      if (pubRes.ok) setPublications((await pubRes.json()).items ?? []);
      if (credRes.ok)
        setCredentialsList((await credRes.json()).credentials ?? []);
      if (cmsRes.ok) setCmsBlocks((await cmsRes.json()).blocks ?? []);
      if (finRes.ok) {
        const d = await finRes.json();
        setFinanceRecords(d.records ?? []);
        if (d.policy) setPolicy(d.policy);
      }
      if (compRes.ok) {
        const d = await compRes.json();
        setComplaints(d.complaints ?? []);
        setDisputedContributions(d.disputedContributions ?? []);
      }
      if (supRes.ok) setSupportTickets((await supRes.json()).tickets ?? []);
      if (inqRes.ok) setInquiries((await inqRes.json()).inquiries ?? []);
      if (ethRes.ok) setEthicsReviews((await ethRes.json()).reviews ?? []);
      if (sessRes.ok) setSessions((await sessRes.json()).sessions ?? []);
      if (audRes.ok) {
        const d = await audRes.json();
        setAuditLogs(d.logs ?? []);
        setChainIntact(Boolean(d.chainIntact));
      }
      if (privRes.ok) setPrivacyRequests((await privRes.json()).requests ?? []);
      if (filesRes.ok) setProtectedDocs((await filesRes.json()).documents ?? []);
      if (govRes.ok) setGovernanceQueue((await govRes.json()).queue ?? null);
      void refreshStaffMe();
    } catch (err) {
      console.error('Admin portal load error:', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, staffToken, staffSession, staffFetch, refreshStaffMe]);

  useEffect(() => {
    if (isAuthenticated) {
      void loadAllAdminData();
    }
  }, [isAuthenticated, loadAllAdminData]);

  const handleUpdateUser = async (
    userId: number,
    patch: Record<string, unknown>,
  ) => {
    const res = await staffFetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice(data.error || 'User update could not be applied.');
      return;
    }
    setNotice('User governance record updated and logged in audit trail.');
    await loadAllAdminData();
  };

  const handleSaveCohort = async (
    id: number,
    patch: Partial<InternshipCohortConfig>,
  ) => {
    const res = await staffFetch(`/api/admin/cohorts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setNotice('Internship cohort configuration saved.');
      await loadAllAdminData();
    }
  };

  const handleCreateCohort = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await staffFetch('/api/admin/cohorts', {
      method: 'POST',
      body: JSON.stringify({
        title: newCohortTitle,
        durationMonths: newCohortDuration,
        cohortStartDate: newCohortStart,
        cohortEndDate: newCohortEnd,
        feeStructure: newCohortFee,
        stipendStatus: newCohortStipend,
        isActive: true,
      }),
    });
    if (res.ok) {
      setNewCohortTitle('');
      setNewCohortStart('');
      setNewCohortEnd('');
      setNewCohortFee('');
      setNewCohortStipend('');
      setNotice('New remote internship cohort track created.');
      await loadAllAdminData();
    }
  };

  const navItems = [
    { id: 'command-centre', label: 'Command Centre', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'intern-management', label: 'Intern Management', icon: <GraduationCap className="h-4 w-4" /> },
    { id: 'researcher-management', label: 'Researcher Management', icon: <UserCheck className="h-4 w-4" /> },
    { id: 'applications', label: 'Applications', icon: <Inbox className="h-4 w-4" /> },
    { id: 'research-approvals', label: 'Research Approvals', icon: <FileCheck2 className="h-4 w-4" /> },
    { id: 'internship-cohorts', label: 'Internship Cohorts', icon: <CalendarCog className="h-4 w-4" /> },
    { id: 'live-sessions', label: 'Live Sessions', icon: <Video className="h-4 w-4" /> },
    { id: 'tasks-attendance', label: 'Tasks and Attendance', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'research-ideas', label: 'Research Ideas', icon: <Lightbulb className="h-4 w-4" /> },
    { id: 'publications-books', label: 'Publications and Books', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'credentials', label: 'Credentials', icon: <ShieldCheck className="h-4 w-4" /> },
    { id: 'hall-of-excellence', label: 'Hall of Excellence', icon: <Award className="h-4 w-4" /> },
    { id: 'website-cms', label: 'Website CMS', icon: <FileText className="h-4 w-4" /> },
    { id: 'finance-payments', label: 'Finance and Payments', icon: <Wallet className="h-4 w-4" /> },
    { id: 'complaints-disputes', label: 'Complaints and Disputes', icon: <Scale className="h-4 w-4" /> },
    { id: 'research-ethics', label: 'Research Ethics', icon: <ShieldAlert className="h-4 w-4" /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
    { id: 'security-audit', label: 'Security and Audit Logs', icon: <Lock className="h-4 w-4" /> },
    { id: 'platform-settings', label: 'Platform Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <PortalShell
      portalName="Administrator Portal"
      portalRoleLabel="Authorized Sole Administrator"
      allowedRoles={['admin']}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      navItems={navItems}
      headerAction={
        <Button size="sm" variant="outline" onClick={openReauthPrompt}>
          <Lock className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Fresh MFA Re-Auth</span>
          <span className="sm:hidden">MFA</span>
        </Button>
      }
    >
      <FreshReauthModal />

      {notice && (
        <div className="mb-6 flex items-center justify-between border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs font-medium text-[#15803D]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading && !commandSummary ? (
        <div className="space-y-4">
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <>
          {activeTab === 'command-centre' && (
            <CommandCentreView
              summary={commandSummary}
              recentAudit={recentAudit}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'intern-management' && (
            <UserDirectoryAdminView
              mode="intern"
              usersList={usersList}
              onUpdateUser={handleUpdateUser}
              onRefresh={loadAllAdminData}
              onNotify={setNotice}
              staffFetch={staffFetch}
              queue={governanceQueue}
            />
          )}

          {activeTab === 'researcher-management' && (
            <UserDirectoryAdminView
              mode="researcher"
              usersList={usersList}
              onUpdateUser={handleUpdateUser}
              onRefresh={loadAllAdminData}
              onNotify={setNotice}
              staffFetch={staffFetch}
              queue={governanceQueue}
            />
          )}

          {activeTab === 'applications' && (
            <ApplicationsAdminView
              applications={applications}
              cohorts={cohorts}
              staffFetch={staffFetch}
              onRefresh={loadAllAdminData}
              onNotify={setNotice}
            />
          )}

          {activeTab === 'research-approvals' && (
            <GovernanceApprovalsTab
              queue={governanceQueue}
              onRefresh={loadAllAdminData}
              onNotify={setNotice}
            />
          )}

          {activeTab === 'internship-cohorts' && (
            <div className="space-y-8">
              <div className="border-b border-[#E5DFD0] pb-4">
                <p className="font-mono text-xs text-[#1D4F91]">
                  Remote Mode · Friday &amp; Sunday · 7:00 PM – 9:00 PM Asia/Kolkata
                </p>
                <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
                  Internship Cohorts, Capacity, Fees &amp; Stipends
                </h1>
              </div>

              <div className="space-y-4">
                {cohorts.map((cohort) => (
                  <CohortConfigRow
                    key={cohort.id}
                    cohort={cohort}
                    onSave={handleSaveCohort}
                  />
                ))}
              </div>

              <form
                onSubmit={(e) => void handleCreateCohort(e)}
                className="space-y-4 border border-[#E5DFD0] bg-white p-6"
              >
                <p className="font-mono text-xs text-[#9A7426]">
                  Add New Cohort Track
                </p>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="md:col-span-2">
                    <Label>Cohort Title</Label>
                    <Input
                      required
                      value={newCohortTitle}
                      onChange={(e) => setNewCohortTitle(e.target.value)}
                      placeholder="e.g. 2027 Autumn 6-Month Remote Fellowship"
                    />
                  </div>
                  <div>
                    <Label>Duration</Label>
                    <Select
                      value={newCohortDuration}
                      onChange={(e) =>
                        setNewCohortDuration(Number(e.target.value) as 3 | 6)
                      }
                    >
                      <option value={3}>3 Months</option>
                      <option value={6}>6 Months</option>
                    </Select>
                  </div>
                  <div>
                    <Label>Cohort Start Date</Label>
                    <Input
                      required
                      value={newCohortStart}
                      onChange={(e) => setNewCohortStart(e.target.value)}
                      placeholder="Oct 1, 2027"
                    />
                  </div>
                  <div>
                    <Label>Cohort End Date</Label>
                    <Input
                      required
                      value={newCohortEnd}
                      onChange={(e) => setNewCohortEnd(e.target.value)}
                      placeholder="Mar 31, 2028"
                    />
                  </div>
                  <div>
                    <Label>Fee Structure</Label>
                    <Input
                      required
                      value={newCohortFee}
                      onChange={(e) => setNewCohortFee(e.target.value)}
                      placeholder="Fee Waiver Available"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <Label>Stipend Status</Label>
                    <Input
                      required
                      value={newCohortStipend}
                      onChange={(e) => setNewCohortStipend(e.target.value)}
                      placeholder="Unpaid Academic Mentorship or Grant-Contingent"
                    />
                  </div>
                </div>
                <Button type="submit">
                  <Plus className="h-4 w-4 mr-1.5" />
                  Create Cohort Track
                </Button>
              </form>
            </div>
          )}

          {(activeTab === 'live-sessions' ||
            activeTab === 'tasks-attendance' ||
            activeTab === 'research-ideas') && (
            <LiveSessionsAndTasksView
              mode={activeTab}
              queue={governanceQueue}
              tasksList={tasksList}
              attendanceList={attendanceList}
              ideasList={ideasList}
              staffFetch={staffFetch}
              onRefresh={loadAllAdminData}
              onNotify={setNotice}
            />
          )}

          {activeTab === 'publications-books' && (
            <PublicationsAndCredentialsAdminView
              mode="publications"
              publications={publications}
              credentialsList={credentialsList}
              usersList={usersList}
              queue={governanceQueue}
              staffFetch={staffFetch}
              onRefresh={loadAllAdminData}
              onNotify={setNotice}
            />
          )}

          {activeTab === 'credentials' && (
            <PublicationsAndCredentialsAdminView
              mode="credentials"
              publications={publications}
              credentialsList={credentialsList}
              usersList={usersList}
              queue={governanceQueue}
              staffFetch={staffFetch}
              onRefresh={loadAllAdminData}
              onNotify={setNotice}
            />
          )}

          {activeTab === 'hall-of-excellence' && (
            <HallOfExcellenceAdminView
              candidates={hallCandidates}
              onUpdateUser={handleUpdateUser}
            />
          )}

          {activeTab === 'website-cms' && (
            <WebsiteCmsAdminView
              blocks={cmsBlocks}
              staffFetch={staffFetch}
              onRefresh={loadAllAdminData}
              onNotify={setNotice}
            />
          )}

          {activeTab === 'finance-payments' && (
            <FinanceAndPaymentsAdminView
              records={financeRecords}
              policy={policy}
              staffFetch={staffFetch}
              onRefresh={loadAllAdminData}
              onNotify={setNotice}
            />
          )}

          {activeTab === 'complaints-disputes' && (
            <ComplaintsAndDisputesAdminView
              complaints={complaints}
              disputedContributions={disputedContributions}
              supportTickets={supportTickets}
              inquiries={inquiries}
              staffFetch={staffFetch}
              onRefresh={loadAllAdminData}
              onNotify={setNotice}
            />
          )}

          {activeTab === 'research-ethics' && (
            <ResearchEthicsAdminView
              reviews={ethicsReviews}
              projects={projects}
              staffFetch={staffFetch}
              onRefresh={loadAllAdminData}
              onNotify={setNotice}
            />
          )}

          {(activeTab === 'analytics' || activeTab === 'notifications') && (
            <AnalyticsAndNotificationsView
              mode={activeTab}
              analytics={analytics}
              usersList={usersList}
              staffFetch={staffFetch}
              onNotify={setNotice}
            />
          )}

          {(activeTab === 'security-audit' ||
            activeTab === 'platform-settings') && (
            <SecurityAndSettingsView
              mode={activeTab}
              sessions={sessions}
              auditLogs={auditLogs}
              chainIntact={chainIntact}
              remainingRecoveryCodes={remainingRecoveryCodes}
              policy={policy}
              privacyRequests={privacyRequests}
              protectedDocs={protectedDocs}
              staffFetch={staffFetch}
              onRefresh={loadAllAdminData}
              onNotify={setNotice}
              onForceLogout={() => {
                clearLocalStaffSession();
                navigate('/staff/login');
              }}
            />
          )}
        </>
      )}
    </PortalShell>
  );
}

function CohortConfigRow({
  cohort,
  onSave,
}: {
  cohort: InternshipCohortConfig;
  onSave: (
    id: number,
    patch: Partial<InternshipCohortConfig>,
  ) => Promise<void>;
}) {
  const [title, setTitle] = useState(cohort.title);
  const [start, setStart] = useState(cohort.cohortStartDate);
  const [end, setEnd] = useState(cohort.cohortEndDate);
  const [fee, setFee] = useState(cohort.feeStructure);
  const [stipend, setStipend] = useState(cohort.stipendStatus);
  const [isActive, setIsActive] = useState(cohort.isActive);
  const [saving, setSaving] = useState(false);

  return (
    <div className="border border-[#E5DFD0] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs text-[#9A7426]">
          {cohort.durationMonths} Months · {cohort.mode} · {cohort.sessionDays}{' '}
          · {cohort.sessionTime}
        </p>
        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-[#0B1F4B]"
          />
          Active on Public Internships Page
        </label>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <div className="md:col-span-3">
          <Label>Cohort Title</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <Label>Start Date</Label>
          <Input value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div>
          <Label>End Date</Label>
          <Input value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
        <div>
          <Label>Fee Structure</Label>
          <Input value={fee} onChange={(e) => setFee(e.target.value)} />
        </div>
        <div className="md:col-span-2">
          <Label>Stipend Status</Label>
          <Input value={stipend} onChange={(e) => setStipend(e.target.value)} />
        </div>
        <div className="flex items-end">
          <Button
            className="w-full"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              await onSave(cohort.id, {
                title,
                cohortStartDate: start,
                cohortEndDate: end,
                feeStructure: fee,
                stipendStatus: stipend,
                isActive,
              });
              setSaving(false);
            }}
          >
            {saving ? 'Saving...' : 'Save Cohort'}
          </Button>
        </div>
      </div>
    </div>
  );
}
