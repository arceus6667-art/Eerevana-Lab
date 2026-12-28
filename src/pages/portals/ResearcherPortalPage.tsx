import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  FileText,
  FolderKanban,
  GitBranch,
  GraduationCap,
  HelpCircle,
  Inbox,
  Layers,
  LayoutDashboard,
  Scale,
  ShieldCheck,
  Sparkles,
  UserCircle,
  Users,
  Video,
} from 'lucide-react';
import { PortalShell } from '../../components/layout/PortalShell.tsx';
import {
  Button,
  Input,
  Label,
  Select,
  Skeleton,
  Textarea,
} from '../../components/ui/Primitives.tsx';
import {
  MentorshipTasksPanel,
  type DirectoryUser,
} from '../../components/portals/researcher/MentorshipPanel.tsx';
import {
  CreateResearchView,
  MyProjectsAndOpportunitiesView,
} from '../../components/portals/researcher/CreateAndProjectsSection.tsx';
import {
  CreditLedgerView,
  ProjectWorkspaceView,
} from '../../components/portals/researcher/WorkspaceAndCreditSection.tsx';
import {
  BooksAndManuscriptsView,
  ResearchAnalyticsView,
  ResearcherProfileView,
  ResearcherSupportView,
  type ResearcherDashboardData,
} from '../../components/portals/researcher/BooksAndAnalyticsSection.tsx';
import {
  MyResearchInternsView,
  ResearcherLiveSessionsView,
  ResearcherResourcesView,
  ScopedApplicationsView,
  type ScopedInternItem,
} from '../../components/portals/researcher/InternsAndSessionsSection.tsx';
import { ResearchIntelligenceWorkspace } from '../../components/research/ResearchIntelligenceWorkspace.tsx';
import { ResearchKnowledgeGraph } from '../../components/research/ResearchKnowledgeGraph.tsx';
import { ResearchIntegrityAndEligibilityPanel } from '../../components/portals/ResearchIntegrityAndEligibilityPanel.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { authFetch } from '../../lib/firebase.ts';
import {
  RESEARCH_DOMAINS,
  RESEARCH_STAGES,
  type BookProjectRecord,
  type CohortSession,
  type CredentialRecommendationRecord,
  type CreditContributionRecord,
  type InternContribution,
  type InternTask,
  type InternshipApplication,
  type ResearchDomain,
  type ResearchIdea,
  type ResearchProject,
  type ResearchStage,
  type SharedResource,
  type SupportTicket,
} from '../../types/research.ts';

export function ResearcherPortalPage() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [workspaceProjectId, setWorkspaceProjectId] = useState<number | null>(
    null,
  );

  const [dashboard, setDashboard] = useState<ResearcherDashboardData | null>(
    null,
  );
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [applications, setApplications] = useState<InternshipApplication[]>([]);
  const [interns, setInterns] = useState<ScopedInternItem[]>([]);
  const [usersDirectory, setUsersDirectory] = useState<DirectoryUser[]>([]);
  const [mentorTasks, setMentorTasks] = useState<InternTask[]>([]);
  const [contributions, setContributions] = useState<
    Array<InternContribution & { internName?: string }>
  >([]);
  const [sharedIdeas, setSharedIdeas] = useState<ResearchIdea[]>([]);
  const [sessions, setSessions] = useState<CohortSession[]>([]);
  const [resources, setResources] = useState<SharedResource[]>([]);
  const [creditRecords, setCreditRecords] = useState<
    CreditContributionRecord[]
  >([]);
  const [books, setBooks] = useState<BookProjectRecord[]>([]);
  const [recommendations, setRecommendations] = useState<
    CredentialRecommendationRecord[]
  >([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Publications & Public Colloquium editorial draft form state
  const [pubType, setPubType] = useState<
    'Publication' | 'Book' | 'Library Brief'
  >('Publication');
  const [pubTitle, setPubTitle] = useState('');
  const [pubDomain, setPubDomain] = useState<ResearchDomain>('Interdisciplinary');
  const [pubStage, setPubStage] = useState<ResearchStage>(
    'Manuscript Preparation',
  );
  const [pubSummary, setPubSummary] = useState('');
  const [pubContributor, setPubContributor] = useState('');

  const [discTitle, setDiscTitle] = useState('');
  const [discDomain, setDiscDomain] = useState<ResearchDomain>('AI');
  const [discSchedule, setDiscSchedule] = useState('');
  const [discSummary, setDiscSummary] = useState('');
  const [discHost, setDiscHost] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [
        dashRes,
        projRes,
        appRes,
        internsRes,
        dirRes,
        tasksRes,
        contribRes,
        ideasRes,
        sessRes,
        resRes,
        creditRes,
        booksRes,
        recsRes,
        ticketsRes,
      ] = await Promise.all([
        authFetch('/api/researcher/dashboard'),
        authFetch('/api/researcher/projects'),
        authFetch('/api/researcher/applications'),
        authFetch('/api/researcher/interns'),
        authFetch('/api/mentor/users-directory'),
        authFetch('/api/mentor/tasks'),
        authFetch('/api/mentor/contributions'),
        authFetch('/api/mentor/ideas'),
        authFetch('/api/sessions'),
        authFetch('/api/resources'),
        authFetch('/api/credit-ledger'),
        authFetch('/api/researcher/books'),
        authFetch('/api/researcher/recommendations'),
        authFetch('/api/support'),
      ]);

      if (dashRes.ok) setDashboard((await dashRes.json()).dashboard ?? null);
      if (projRes.ok) setProjects((await projRes.json()).projects ?? []);
      if (appRes.ok) setApplications((await appRes.json()).applications ?? []);
      if (internsRes.ok) setInterns((await internsRes.json()).interns ?? []);
      if (dirRes.ok) setUsersDirectory((await dirRes.json()).users ?? []);
      if (tasksRes.ok) setMentorTasks((await tasksRes.json()).tasks ?? []);
      if (contribRes.ok)
        setContributions((await contribRes.json()).contributions ?? []);
      if (ideasRes.ok) setSharedIdeas((await ideasRes.json()).ideas ?? []);
      if (sessRes.ok) setSessions((await sessRes.json()).sessions ?? []);
      if (resRes.ok) setResources((await resRes.json()).resources ?? []);
      if (creditRes.ok) setCreditRecords((await creditRes.json()).records ?? []);
      if (booksRes.ok) setBooks((await booksRes.json()).books ?? []);
      if (recsRes.ok)
        setRecommendations((await recsRes.json()).recommendations ?? []);
      if (ticketsRes.ok) setTickets((await ticketsRes.json()).tickets ?? []);
    } catch (err) {
      console.error('Failed to load researcher portal:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleCreateEditorial = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/publications', {
      method: 'POST',
      body: JSON.stringify({
        entryType: pubType,
        title: pubTitle,
        domain: pubDomain,
        stage: pubStage,
        summary: pubSummary,
        contributorLabel:
          pubContributor || profile?.fullName || 'Verified Researcher Track',
        isDraft: true,
      }),
    });
    if (res.ok) {
      setPubTitle('');
      setPubSummary('');
      setPubContributor('');
      setFeedback(`${pubType} record added to editorial publication pipeline.`);
    }
  };

  const handleCreateDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/discussions', {
      method: 'POST',
      body: JSON.stringify({
        title: discTitle,
        domain: discDomain,
        scheduledAt: discSchedule,
        topicSummary: discSummary,
        format: 'Live Research Colloquium',
        hostLabel: discHost || profile?.fullName || 'Research Lead Session',
        isDraft: false,
      }),
    });
    if (res.ok) {
      setDiscTitle('');
      setDiscSchedule('');
      setDiscSummary('');
      setDiscHost('');
      setFeedback('Public research colloquium scheduled.');
    }
  };

  return (
    <PortalShell
      portalName="Researcher Portal"
      portalRoleLabel={
        profile?.researcherCategory || 'Verified Researchers'
      }
      allowedRoles={['researcher']}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      navItems={[
        {
          id: 'dashboard',
          label: 'Research Dashboard',
          icon: <LayoutDashboard className="h-4 w-4" />,
        },
        {
          id: 'projects',
          label: 'My Research Projects',
          icon: <FolderKanban className="h-4 w-4" />,
        },
        {
          id: 'create-research',
          label: 'Create Research',
          icon: <FilePlus2 className="h-4 w-4" />,
        },
        {
          id: 'opportunities',
          label: 'Internship Opportunities',
          icon: <Briefcase className="h-4 w-4" />,
        },
        {
          id: 'applications',
          label: 'Applications',
          icon: <Inbox className="h-4 w-4" />,
        },
        {
          id: 'interns',
          label: 'My Research Interns',
          icon: <GraduationCap className="h-4 w-4" />,
        },
        {
          id: 'tasks',
          label: 'Task Management',
          icon: <ClipboardCheck className="h-4 w-4" />,
        },
        {
          id: 'sessions',
          label: 'Live Sessions',
          icon: <Video className="h-4 w-4" />,
        },
        {
          id: 'workspace',
          label: 'Research Workspace',
          icon: <Layers className="h-4 w-4" />,
        },
        {
          id: 'resources',
          label: 'Resources',
          icon: <FileText className="h-4 w-4" />,
        },
        {
          id: 'books',
          label: 'Manuscripts and Books',
          icon: <BookOpen className="h-4 w-4" />,
        },
        {
          id: 'contributions',
          label: 'Contribution Records',
          icon: <Scale className="h-4 w-4" />,
        },
        {
          id: 'publications',
          label: 'Publications',
          icon: <BookMarked className="h-4 w-4" />,
        },
        {
          id: 'analytics',
          label: 'Research Analytics',
          icon: <BarChart3 className="h-4 w-4" />,
        },
        {
          id: 'intelligence',
          label: 'Research Intelligence',
          icon: <Sparkles className="h-4 w-4" />,
        },
        {
          id: 'knowledge-graph',
          label: 'Knowledge Graph',
          icon: <GitBranch className="h-4 w-4" />,
        },
        {
          id: 'integrity',
          label: 'Research Integrity',
          icon: <ShieldCheck className="h-4 w-4" />,
        },
        {
          id: 'profile',
          label: 'Research Profile',
          icon: <UserCircle className="h-4 w-4" />,
        },
        {
          id: 'support',
          label: 'Settings and Support',
          icon: <HelpCircle className="h-4 w-4" />,
        },
      ]}
      headerAction={
        <Button size="sm" onClick={() => setActiveTab('create-research')}>
          <FilePlus2 className="h-4 w-4" />
          Create Research
        </Button>
      }
    >
      {feedback && (
        <div className="mb-6 flex items-center justify-between border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs font-medium text-[#15803D]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. Research Dashboard */}
      {activeTab === 'dashboard' && (
        <div className="space-y-8">
          <div className="border-b border-[#E5DFD0] pb-4">
            <p className="font-mono text-xs text-[#9A7426]">
              {profile?.researcherCategory || 'Researcher Workspace'} ·
              Verification: {profile?.researcherVerificationStatus || 'Verified'}
            </p>
            <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
              Research Dashboard — {profile?.fullName}
            </h1>
          </div>

          {loading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: 'Authorized Projects',
                    value: dashboard?.summary.totalProjects ?? projects.length,
                    sub: `${dashboard?.summary.approvedProjects ?? 0} approved · ${dashboard?.summary.draftOrPendingProjects ?? 0} draft/pending`,
                    tab: 'projects',
                  },
                  {
                    label: 'Scoped Applications',
                    value:
                      dashboard?.summary.totalApplications ?? applications.length,
                    sub: `${dashboard?.summary.shortlistedApplicants ?? 0} shortlisted`,
                    tab: 'applications',
                  },
                  {
                    label: 'My Research Interns',
                    value: dashboard?.summary.activeInterns ?? interns.length,
                    sub: `${dashboard?.summary.pendingTaskReviews ?? 0} tasks awaiting review`,
                    tab: 'interns',
                  },
                  {
                    label: 'CRediT & Books',
                    value: `${dashboard?.summary.creditRecordsCount ?? creditRecords.length} / ${dashboard?.summary.bookProjectsCount ?? books.length}`,
                    sub: `${dashboard?.summary.openDisputesCount ?? 0} open disputes`,
                    tab: 'contributions',
                  },
                ].map((card) => (
                  <button
                    key={card.label}
                    type="button"
                    onClick={() => setActiveTab(card.tab)}
                    className="border border-[#E5DFD0] bg-white p-5 text-left transition-colors hover:border-[#0B1F4B] cursor-pointer"
                  >
                    <p className="font-mono text-xs text-[#64748B]">
                      {card.label}
                    </p>
                    <p className="mt-1 font-editorial text-3xl font-medium text-[#061129] tabular-nums">
                      {card.value}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#1D4F91]">
                      {card.sub}
                    </p>
                  </button>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="border border-[#E5DFD0] bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-editorial text-lg font-medium text-[#061129]">
                      Quick Governance & Collaboration Actions
                    </h2>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Button
                      variant="outline"
                      className="justify-start"
                      onClick={() => setActiveTab('create-research')}
                    >
                      <FilePlus2 className="h-4 w-4" />
                      Draft New Research Project
                    </Button>
                    <Button
                      variant="outline"
                      className="justify-start"
                      onClick={() => setActiveTab('applications')}
                    >
                      <Users className="h-4 w-4" />
                      Review Scoped Applicants
                    </Button>
                    <Button
                      variant="outline"
                      className="justify-start"
                      onClick={() => setActiveTab('contributions')}
                    >
                      <Scale className="h-4 w-4" />
                      Log CRediT Authorship
                    </Button>
                    <Button
                      variant="outline"
                      className="justify-start"
                      onClick={() => setActiveTab('books')}
                    >
                      <BookOpen className="h-4 w-4" />
                      Plan Book & Chapters
                    </Button>
                  </div>
                </div>

                <div className="border border-[#E5DFD0] bg-white p-6 space-y-3">
                  <h2 className="font-editorial text-lg font-medium text-[#061129]">
                    Upcoming Fri / Sun Sessions (7:00–9:00 PM IST)
                  </h2>
                  {sessions.length === 0 ? (
                    <p className="text-xs text-[#64748B]">
                      No live sessions scheduled yet. Propose a Friday or Sunday
                      7–9 PM Asia/Kolkata slot from Live Sessions.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#ECE7DA]">
                      {sessions.slice(0, 4).map((s) => (
                        <div key={s.id} className="py-2.5 text-xs">
                          <p className="font-mono text-[#9A7426]">
                            {s.sessionDay} · {s.sessionDate} ·{' '}
                            {s.approvalStatus || 'Approved'}
                          </p>
                          <p className="mt-0.5 font-medium text-[#061129]">
                            {s.title}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* 2. My Research Projects */}
      {activeTab === 'projects' && (
        <MyProjectsAndOpportunitiesView
          mode="projects"
          projects={projects}
          onRefresh={loadData}
          onNotify={setFeedback}
          onOpenCreate={() => setActiveTab('create-research')}
          onOpenWorkspace={(pid) => {
            setWorkspaceProjectId(pid);
            setActiveTab('workspace');
          }}
        />
      )}

      {/* 3. Create Research */}
      {activeTab === 'create-research' && (
        <CreateResearchView
          onCreated={async () => {
            await loadData();
            setActiveTab('projects');
          }}
          onNotify={setFeedback}
        />
      )}

      {/* 4. Internship Opportunities */}
      {activeTab === 'opportunities' && (
        <MyProjectsAndOpportunitiesView
          mode="opportunities"
          projects={projects}
          onRefresh={loadData}
          onNotify={setFeedback}
          onOpenCreate={() => setActiveTab('create-research')}
          onOpenWorkspace={(pid) => {
            setWorkspaceProjectId(pid);
            setActiveTab('workspace');
          }}
        />
      )}

      {/* 5. Applications */}
      {activeTab === 'applications' && (
        <ScopedApplicationsView
          applications={applications}
          onRefresh={loadData}
          onNotify={setFeedback}
        />
      )}

      {/* 6. My Research Interns */}
      {activeTab === 'interns' && (
        <MyResearchInternsView
          interns={interns}
          projects={projects}
          recommendations={recommendations}
          onRefresh={loadData}
          onNotify={setFeedback}
        />
      )}

      {/* 7. Task Management */}
      {activeTab === 'tasks' && (
        <MentorshipTasksPanel
          usersDirectory={usersDirectory}
          projects={projects}
          tasks={mentorTasks}
          contributions={contributions}
          sharedIdeas={sharedIdeas}
          onRefresh={loadData}
          onNotify={setFeedback}
        />
      )}

      {/* 8. Live Sessions */}
      {activeTab === 'sessions' && (
        <ResearcherLiveSessionsView
          projects={projects}
          usersDirectory={usersDirectory}
          sessions={sessions}
          onRefresh={loadData}
          onNotify={setFeedback}
        />
      )}

      {/* 9. Research Workspace */}
      {activeTab === 'workspace' && (
        <ProjectWorkspaceView
          projects={projects}
          initialProjectId={workspaceProjectId}
          tasks={mentorTasks}
          onNotify={setFeedback}
        />
      )}

      {/* 10. Resources */}
      {activeTab === 'resources' && (
        <ResearcherResourcesView
          usersDirectory={usersDirectory}
          resources={resources}
          onRefresh={loadData}
          onNotify={setFeedback}
        />
      )}

      {/* 11. Manuscripts and Books */}
      {activeTab === 'books' && (
        <BooksAndManuscriptsView
          books={books}
          projects={projects}
          usersDirectory={usersDirectory}
          onRefresh={loadData}
          onNotify={setFeedback}
        />
      )}

      {/* 12. Contribution Records (CRediT) */}
      {activeTab === 'contributions' && (
        <CreditLedgerView
          projects={projects}
          usersDirectory={usersDirectory}
          records={creditRecords}
          onRefresh={loadData}
          onNotify={setFeedback}
        />
      )}

      {/* 13. Publications */}
      {activeTab === 'publications' && (
        <div className="space-y-6">
          <div className="border-b border-[#E5DFD0] pb-4">
            <p className="font-mono text-xs text-[#9A7426]">
              Editorial Dissemination · Publications & Public Research Colloquia
            </p>
            <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
              Publications & Scholarly Colloquia
            </h1>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            <form
              onSubmit={(e) => void handleCreateEditorial(e)}
              className="space-y-4 border border-[#E5DFD0] bg-white p-6"
            >
              <p className="font-mono text-xs text-[#9A7426]">
                Submit Publication / Library Brief Draft
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Entry Type</Label>
                  <Select
                    value={pubType}
                    onChange={(e) =>
                      setPubType(
                        e.target.value as
                          | 'Publication'
                          | 'Book'
                          | 'Library Brief',
                      )
                    }
                  >
                    <option value="Publication">Publication Manuscript</option>
                    <option value="Library Brief">
                      Library Methodological Brief
                    </option>
                    <option value="Book">Book Announcement Draft</option>
                  </Select>
                </div>
                <div>
                  <Label>Domain</Label>
                  <Select
                    value={pubDomain}
                    onChange={(e) =>
                      setPubDomain(e.target.value as ResearchDomain)
                    }
                  >
                    {RESEARCH_DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div>
                <Label>Title *</Label>
                <Input
                  required
                  value={pubTitle}
                  onChange={(e) => setPubTitle(e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Stage</Label>
                  <Select
                    value={pubStage}
                    onChange={(e) =>
                      setPubStage(e.target.value as ResearchStage)
                    }
                  >
                    {RESEARCH_STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Authors / Editorial Attribution</Label>
                  <Input
                    value={pubContributor}
                    onChange={(e) => setPubContributor(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label>Abstract / Summary *</Label>
                <Textarea
                  required
                  minLength={15}
                  value={pubSummary}
                  onChange={(e) => setPubSummary(e.target.value)}
                />
              </div>
              <Button type="submit">Add to Publication Pipeline</Button>
            </form>

            <form
              onSubmit={(e) => void handleCreateDiscussion(e)}
              className="space-y-4 border border-[#E5DFD0] bg-white p-6"
            >
              <p className="font-mono text-xs text-[#1D4F91]">
                Schedule Public Research Colloquium
              </p>
              <div>
                <Label>Colloquium Title *</Label>
                <Input
                  required
                  value={discTitle}
                  onChange={(e) => setDiscTitle(e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Domain</Label>
                  <Select
                    value={discDomain}
                    onChange={(e) =>
                      setDiscDomain(e.target.value as ResearchDomain)
                    }
                  >
                    {RESEARCH_DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Date & Time *</Label>
                  <Input
                    required
                    value={discSchedule}
                    onChange={(e) => setDiscSchedule(e.target.value)}
                    placeholder="e.g. Fri · 7:00 PM IST"
                  />
                </div>
              </div>
              <div>
                <Label>Chair / Host</Label>
                <Input
                  value={discHost}
                  onChange={(e) => setDiscHost(e.target.value)}
                />
              </div>
              <div>
                <Label>Topic Summary *</Label>
                <Textarea
                  required
                  minLength={15}
                  value={discSummary}
                  onChange={(e) => setDiscSummary(e.target.value)}
                />
              </div>
              <Button type="submit">Schedule Colloquium</Button>
            </form>
          </div>
        </div>
      )}

      {/* 14. Research Analytics */}
      {activeTab === 'analytics' && (
        <ResearchAnalyticsView dashboard={dashboard} />
      )}

      {/* 15. Research Profile */}
      {activeTab === 'profile' && <ResearcherProfileView />}

      {/* 16. Settings and Support */}
      {activeTab === 'support' && (
        <ResearcherSupportView
          tickets={tickets}
          onRefresh={loadData}
          onNotify={setFeedback}
        />
      )}

      {/* 17. Eerevna Research Intelligence */}
      {activeTab === 'intelligence' && (
        <ResearchIntelligenceWorkspace
          projects={projects.map((p) => ({
            id: p.id,
            title: p.title,
            confidentialityClassification: p.confidentialityClassification,
          }))}
        />
      )}

      {/* 18. Authorized Research Knowledge Graph */}
      {activeTab === 'knowledge-graph' && (
        <ResearchKnowledgeGraph useAuthenticatedScope />
      )}

      {/* 19. Research Integrity & Ethics Compliance */}
      {activeTab === 'integrity' && (
        <ResearchIntegrityAndEligibilityPanel
          showEligibility={false}
          projects={projects.map((p) => ({ id: p.id, title: p.title }))}
        />
      )}
    </PortalShell>
  );
}
