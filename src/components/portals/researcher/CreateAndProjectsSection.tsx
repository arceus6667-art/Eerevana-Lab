import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Lock,
  Plus,
  Send,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  Input,
  Label,
  Select,
  StageProgressBar,
  Textarea,
} from '../../ui/Primitives.tsx';
import { authFetch } from '../../../lib/firebase.ts';
import {
  APPLICATION_STATUSES,
  CONFIDENTIALITY_CLASSIFICATIONS,
  PROJECT_VISIBILITIES,
  RESEARCH_DOMAINS,
  RESEARCH_OUTPUT_TYPES,
  RESEARCH_STAGES,
  type ConfidentialityClassification,
  type ProjectApplicationStatus,
  type ProjectCollaborator,
  type ProjectVisibility,
  type ResearchDomain,
  type ResearchOutputType,
  type ResearchProject,
  type ResearchStage,
} from '../../../types/research.ts';

export function CreateResearchView({
  onCreated,
  onNotify,
}: {
  onCreated: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [abstract, setAbstract] = useState('');
  const [domain, setDomain] = useState<ResearchDomain>('AI');
  const [keywords, setKeywords] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [objectives, setObjectives] = useState('');
  const [hypothesis, setHypothesis] = useState('');
  const [methodologyNote, setMethodologyNote] = useState('');
  const [expectedOutcomes, setExpectedOutcomes] = useState('');
  const [stage, setStage] = useState<ResearchStage>('Proposed');
  const [projectDuration, setProjectDuration] = useState('6 Months');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [capacity, setCapacity] = useState(4);
  const [internshipDuration, setInternshipDuration] = useState(
    '3 Months or 6 Months',
  );
  const [eligibility, setEligibility] = useState('');
  const [workload, setWorkload] = useState(
    '10–12 hrs/week + Fri & Sun 7–9 PM IST',
  );
  const [fundingStipendStatus, setFundingStipendStatus] = useState(
    'Unpaid Academic Mentorship Track (Admin-Configurable)',
  );
  const [ethicsRequirements, setEthicsRequirements] = useState('');
  const [confidentialityClassification, setConfidentialityClassification] =
    useState<ConfidentialityClassification>('Internal Consortium');
  const [ipTerms, setIpTerms] = useState(
    'Shared CRediT authorship attribution; open academic dissemination upon mutual approval.',
  );
  const [collaborationExpectations, setCollaborationExpectations] = useState(
    'Weekly Friday & Sunday live review attendance, versioned workspace updates, and documented CRediT role logging.',
  );
  const [outputTypes, setOutputTypes] = useState<ResearchOutputType[]>([
    'Research Paper',
  ]);
  const [visibility, setVisibility] = useState<ProjectVisibility>('Private');
  const [applicationStatus, setApplicationStatus] =
    useState<ProjectApplicationStatus>('Draft Only');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleOutputType = (type: ResearchOutputType) => {
    setOutputTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    );
  };

  const submitProject = async (submitForApproval: boolean) => {
    setError(null);
    if (outputTypes.length === 0) {
      setError('Select at least one expected research output type.');
      return;
    }
    setSaving(true);
    try {
      const res = await authFetch('/api/researcher/projects', {
        method: 'POST',
        body: JSON.stringify({
          title,
          abstract,
          domain,
          keywords: keywords || null,
          problemStatement,
          objectives,
          hypothesis,
          methodologyNote,
          expectedOutcomes,
          stage,
          projectDuration,
          requiredSkills,
          capacity: Number(capacity),
          internshipDuration,
          eligibility: eligibility || undefined,
          workload,
          fundingStipendStatus,
          ethicsRequirements: ethicsRequirements || null,
          confidentialityClassification,
          ipTerms,
          collaborationExpectations,
          outputTypes,
          visibility,
          applicationStatus,
          submitForApproval,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not create research project.');
      }
      setTitle('');
      setAbstract('');
      setKeywords('');
      setProblemStatement('');
      setObjectives('');
      setHypothesis('');
      setMethodologyNote('');
      setExpectedOutcomes('');
      setRequiredSkills('');
      setEligibility('');
      setEthicsRequirements('');
      onNotify(
        submitForApproval
          ? 'Research project created and submitted for administrative approval.'
          : 'Research project saved as a private Draft. Unpublished materials remain hidden from public listings.',
      );
      await onCreated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save research project.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#9A7426]">
          Structured Research Protocol · Governance-Enforced Draft Lifecycle
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Create Research Project
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          All newly created projects remain Drafts until submitted and approved
          by Eerevna Labs administration. Non-Public or Draft materials are
          never exposed in public catalogs.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitProject(false);
        }}
        className="space-y-6 border border-[#E5DFD0] bg-white p-6 md:p-8"
      >
        {/* Core Identity */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Label htmlFor="cr-title">Research Title *</Label>
            <Input
              id="cr-title"
              required
              minLength={5}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Full descriptive title of the research investigation"
            />
          </div>
          <div>
            <Label htmlFor="cr-domain">Primary Domain *</Label>
            <Select
              id="cr-domain"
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
            <Label htmlFor="cr-stage">Initial Research Stage (7-Stage) *</Label>
            <Select
              id="cr-stage"
              value={stage}
              onChange={(e) => setStage(e.target.value as ResearchStage)}
            >
              {RESEARCH_STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="cr-keywords">Keywords</Label>
            <Input
              id="cr-keywords"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="e.g. Adversarial Forensics, Explainable AI, Volatility Regimes"
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="cr-abstract">Abstract *</Label>
            <Textarea
              id="cr-abstract"
              required
              minLength={20}
              rows={3}
              value={abstract}
              onChange={(e) => setAbstract(e.target.value)}
              placeholder="Concise scientific summary (minimum 20 characters)"
            />
          </div>
        </div>

        {/* Scientific Specification */}
        <div className="space-y-4 border-t border-[#ECE7DA] pt-5">
          <p className="font-mono text-xs text-[#1D4F91]">
            Scientific Framework & Methodology
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="cr-problem">Problem Statement *</Label>
              <Textarea
                id="cr-problem"
                required
                minLength={10}
                rows={3}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="Define the specific scientific, analytical, or technical gap..."
              />
            </div>
            <div>
              <Label htmlFor="cr-objectives">Research Objectives *</Label>
              <Textarea
                id="cr-objectives"
                required
                minLength={10}
                rows={3}
                value={objectives}
                onChange={(e) => setObjectives(e.target.value)}
                placeholder="List concrete, verifiable investigation milestones..."
              />
            </div>
            <div>
              <Label htmlFor="cr-hypothesis">Core Hypothesis *</Label>
              <Textarea
                id="cr-hypothesis"
                required
                minLength={5}
                rows={3}
                value={hypothesis}
                onChange={(e) => setHypothesis(e.target.value)}
                placeholder="Testable scientific hypothesis or guiding thesis..."
              />
            </div>
            <div>
              <Label htmlFor="cr-methodology">Methodology *</Label>
              <Textarea
                id="cr-methodology"
                required
                minLength={10}
                rows={3}
                value={methodologyNote}
                onChange={(e) => setMethodologyNote(e.target.value)}
                placeholder="Experimental design, datasets, formal methods, or review protocol..."
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="cr-outcomes">Expected Outcomes *</Label>
              <Textarea
                id="cr-outcomes"
                required
                minLength={10}
                rows={2}
                value={expectedOutcomes}
                onChange={(e) => setExpectedOutcomes(e.target.value)}
                placeholder="Expected artifacts, benchmarks, manuscripts, or open datasets..."
              />
            </div>
          </div>
        </div>

        {/* Multiple Research Output Types */}
        <div className="space-y-3 border-t border-[#ECE7DA] pt-5">
          <p className="font-mono text-xs text-[#9A7426]">
            Planned Research Output Types * (Select all applicable)
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {RESEARCH_OUTPUT_TYPES.map((type) => {
              const checked = outputTypes.includes(type);
              return (
                <label
                  key={type}
                  className={`flex items-center gap-2 border p-2.5 text-xs cursor-pointer transition-colors ${
                    checked
                      ? 'border-[#0B1F4B] bg-[#FAF8F2] font-medium text-[#061129]'
                      : 'border-[#E5DFD0] bg-white text-[#475569]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleOutputType(type)}
                    className="h-3.5 w-3.5 accent-[#0B1F4B]"
                  />
                  {type}
                </label>
              );
            })}
          </div>
        </div>

        {/* Internship & Cohort Configuration */}
        <div className="space-y-4 border-t border-[#ECE7DA] pt-5">
          <p className="font-mono text-xs text-[#1D4F91]">
            Duration, Internship Capacity & Required Skills
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <Label htmlFor="cr-proj-dur">Project Duration *</Label>
              <Input
                id="cr-proj-dur"
                required
                value={projectDuration}
                onChange={(e) => setProjectDuration(e.target.value)}
                placeholder="e.g. 6 Months, 12 Months"
              />
            </div>
            <div>
              <Label htmlFor="cr-int-dur">Eligible Internship Duration *</Label>
              <Select
                id="cr-int-dur"
                value={internshipDuration}
                onChange={(e) => setInternshipDuration(e.target.value)}
              >
                <option value="3 Months">3 Months</option>
                <option value="6 Months">6 Months</option>
                <option value="3 Months or 6 Months">
                  3 Months or 6 Months
                </option>
              </Select>
            </div>
            <div>
              <Label htmlFor="cr-cap">Internship Capacity (Seats, 1–200) *</Label>
              <Input
                id="cr-cap"
                type="number"
                min={1}
                max={200}
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="cr-skills">Required Skills *</Label>
              <Input
                id="cr-skills"
                required
                value={requiredSkills}
                onChange={(e) => setRequiredSkills(e.target.value)}
                placeholder="e.g. Python, PyTorch, Forensic Disk Analysis, LaTeX, Statistical Modeling"
              />
            </div>
            <div>
              <Label htmlFor="cr-workload">Expected Weekly Workload *</Label>
              <Input
                id="cr-workload"
                required
                value={workload}
                onChange={(e) => setWorkload(e.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="cr-elig">Eligibility Notes (Optional)</Label>
              <Input
                id="cr-elig"
                value={eligibility}
                onChange={(e) => setEligibility(e.target.value)}
                placeholder="Auto-derived from skills/workload if left blank"
              />
            </div>
            <div>
              <Label htmlFor="cr-funding">Funding / Stipend Status *</Label>
              <Input
                id="cr-funding"
                required
                value={fundingStipendStatus}
                onChange={(e) => setFundingStipendStatus(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Ethics, Confidentiality, Visibility & IP Governance */}
        <div className="space-y-4 border-t border-[#ECE7DA] pt-5">
          <p className="font-mono text-xs text-[#9A7426]">
            Ethics, Confidentiality, Visibility & Intellectual Property Terms
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <Label htmlFor="cr-vis">Visibility Level *</Label>
              <Select
                id="cr-vis"
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as ProjectVisibility)
                }
              >
                {PROJECT_VISIBILITIES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="cr-conf">Confidentiality Classification *</Label>
              <Select
                id="cr-conf"
                value={confidentialityClassification}
                onChange={(e) =>
                  setConfidentialityClassification(
                    e.target.value as ConfidentialityClassification,
                  )
                }
              >
                {CONFIDENTIALITY_CLASSIFICATIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="cr-app-status">Initial Application Status</Label>
              <Select
                id="cr-app-status"
                value={applicationStatus}
                onChange={(e) =>
                  setApplicationStatus(
                    e.target.value as ProjectApplicationStatus,
                  )
                }
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div className="md:col-span-3">
              <Label htmlFor="cr-ethics">
                Ethics / IRB / Data Governance Requirements (Optional)
              </Label>
              <Input
                id="cr-ethics"
                value={ethicsRequirements}
                onChange={(e) => setEthicsRequirements(e.target.value)}
                placeholder="Specify human-subjects exemptions, dataset licensing, or reproducibility protocols"
              />
            </div>
            <div className="md:col-span-3">
              <Label htmlFor="cr-ip">Intellectual Property & Authorship Terms *</Label>
              <Textarea
                id="cr-ip"
                required
                minLength={5}
                rows={2}
                value={ipTerms}
                onChange={(e) => setIpTerms(e.target.value)}
              />
            </div>
            <div className="md:col-span-3">
              <Label htmlFor="cr-collab">Collaboration Expectations *</Label>
              <Textarea
                id="cr-collab"
                required
                minLength={5}
                rows={2}
                value={collaborationExpectations}
                onChange={(e) => setCollaborationExpectations(e.target.value)}
              />
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-[#B91C1C]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 border-t border-[#ECE7DA] pt-5">
          <Button type="submit" variant="outline" disabled={saving}>
            <Lock className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save as Draft'}
          </Button>
          <Button
            type="button"
            disabled={saving}
            onClick={() => void submitProject(true)}
          >
            <Send className="h-4 w-4" />
            {saving ? 'Submitting...' : 'Create & Submit for Admin Approval'}
          </Button>
        </div>
      </form>
    </div>
  );
}

export function MyProjectsAndOpportunitiesView({
  mode,
  projects,
  onRefresh,
  onNotify,
  onOpenCreate,
  onOpenWorkspace,
}: {
  mode: 'projects' | 'opportunities';
  projects: ResearchProject[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onOpenCreate: () => void;
  onOpenWorkspace: (projectId: number) => void;
}) {
  const [collabProjectId, setCollabProjectId] = useState<number | null>(null);
  const [collaborators, setCollaborators] = useState<ProjectCollaborator[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Co-Investigator');
  const [loadingCollab, setLoadingCollab] = useState(false);

  const loadCollaborators = async (projectId: number) => {
    setCollabProjectId(projectId);
    setLoadingCollab(true);
    try {
      const res = await authFetch(
        `/api/researcher/projects/${projectId}/collaborators`,
      );
      if (res.ok) {
        const data = await res.json();
        setCollaborators(data.collaborators ?? []);
      }
    } finally {
      setLoadingCollab(false);
    }
  };

  const handleInviteCollaborator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabProjectId) return;
    const res = await authFetch(
      `/api/researcher/projects/${collabProjectId}/collaborators`,
      {
        method: 'POST',
        body: JSON.stringify({
          inviteeEmail: inviteEmail,
          roleLabel: inviteRole,
        }),
      },
    );
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Could not send collaborator invitation.');
      return;
    }
    setInviteEmail('');
    onNotify(`Collaborator invitation recorded for ${data.collaborator.inviteeEmail}.`);
    await loadCollaborators(collabProjectId);
  };

  const handlePatchProject = async (
    projectId: number,
    payload: Record<string, unknown>,
    successMsg: string,
  ) => {
    const res = await authFetch(`/api/researcher/projects/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Could not update project.');
      return;
    }
    onNotify(successMsg);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD0] pb-4">
        <div>
          <p className="font-mono text-xs text-[#9A7426]">
            {mode === 'projects'
              ? 'Scoped Portfolio · Visibility & Administrative Approval Governance'
              : 'Intern Seat Capacity · Duration & Intake Control'}
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
            {mode === 'projects'
              ? `My Research Projects (${projects.length})`
              : 'Internship Opportunities & Cohort Capacity'}
          </h1>
        </div>
        <Button size="sm" onClick={onOpenCreate}>
          <Plus className="h-4 w-4" />
          Create Research Project
        </Button>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          kicker="No Authorized Projects"
          title="You have not created or joined any research projects yet"
          description="Create a structured research project draft to unlock workspace planning, collaborator invitations, and intern applications."
          action={<Button onClick={onOpenCreate}>Create Research Project</Button>}
        />
      ) : (
        <div className="space-y-5">
          {projects.map((p) => (
            <article
              key={p.id}
              className="border border-[#E5DFD0] bg-white p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-3xl space-y-1">
                  <p className="font-mono text-xs text-[#9A7426]">
                    {p.domain} · Approval: {p.approvalStatus || 'Approved'} ·
                    Visibility: {p.visibility || 'Public'} · Intake:{' '}
                    {p.applicationStatus}
                  </p>
                  <h2 className="font-editorial text-xl font-medium text-[#061129]">
                    {p.title}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {p.researcherDisplay}
                    {p.outputTypes && p.outputTypes.length > 0
                      ? ` · Outputs: ${p.outputTypes.join(', ')}`
                      : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onOpenWorkspace(p.id)}
                  >
                    Open Workspace
                  </Button>
                  {mode === 'projects' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void loadCollaborators(p.id)}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Collaborators
                    </Button>
                  )}
                  {(p.approvalStatus === 'Draft' ||
                    p.approvalStatus === 'Changes Requested') && (
                    <Button
                      size="sm"
                      onClick={() =>
                        void handlePatchProject(
                          p.id,
                          { submitForApproval: true },
                          `"${p.title}" submitted for administrative approval.`,
                        )
                      }
                    >
                      <Send className="h-3.5 w-3.5" />
                      Submit for Approval
                    </Button>
                  )}
                </div>
              </div>

              {p.adminApprovalNote && (
                <div className="border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
                  <strong>Administrator Note:</strong> {p.adminApprovalNote}
                </div>
              )}

              {mode === 'projects' ? (
                <div className="grid items-end gap-4 border-t border-[#ECE7DA] pt-4 md:grid-cols-12">
                  <div className="md:col-span-6">
                    <StageProgressBar stage={p.stage} />
                  </div>
                  <div className="md:col-span-3">
                    <Label htmlFor={`p-stage-${p.id}`}>Research Stage</Label>
                    <Select
                      id={`p-stage-${p.id}`}
                      value={p.stage}
                      onChange={(e) =>
                        void handlePatchProject(
                          p.id,
                          { stage: e.target.value },
                          `Stage advanced to ${e.target.value}.`,
                        )
                      }
                    >
                      {RESEARCH_STAGES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="md:col-span-3">
                    <Label htmlFor={`p-vis-${p.id}`}>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3 w-3" /> Visibility
                      </span>
                    </Label>
                    <Select
                      id={`p-vis-${p.id}`}
                      value={p.visibility || 'Private'}
                      onChange={(e) =>
                        void handlePatchProject(
                          p.id,
                          { visibility: e.target.value },
                          `Visibility updated to ${e.target.value}.`,
                        )
                      }
                    >
                      {PROJECT_VISIBILITIES.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 border-t border-[#ECE7DA] pt-4 md:grid-cols-4">
                  <div>
                    <Label htmlFor={`opp-status-${p.id}`}>Intake Status</Label>
                    <Select
                      id={`opp-status-${p.id}`}
                      value={p.applicationStatus}
                      onChange={(e) =>
                        void handlePatchProject(
                          p.id,
                          { applicationStatus: e.target.value },
                          `Internship intake set to ${e.target.value}.`,
                        )
                      }
                    >
                      {APPLICATION_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor={`opp-cap-${p.id}`}>
                      Seat Capacity ({p.filledSeats}/{p.capacity} filled ·{' '}
                      {Math.max(0, p.capacity - p.filledSeats)} open)
                    </Label>
                    <Input
                      id={`opp-cap-${p.id}`}
                      type="number"
                      min={1}
                      max={200}
                      defaultValue={p.capacity}
                      onBlur={(e) => {
                        const nextCap = Number(e.target.value);
                        if (nextCap >= 1 && nextCap <= 200 && nextCap !== p.capacity) {
                          void handlePatchProject(
                            p.id,
                            { capacity: nextCap },
                            `Seat capacity updated to ${nextCap}.`,
                          );
                        }
                      }}
                    />
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#ECE7DA] dark:bg-[#1B3A75]">
                      <div
                        className="h-full rounded-full bg-[#0B1F4B] transition-all dark:bg-[#DFBD69]"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((p.filledSeats / Math.max(1, p.capacity)) * 100),
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor={`opp-dur-${p.id}`}>Eligible Duration</Label>
                    <Select
                      id={`opp-dur-${p.id}`}
                      value={p.internshipDuration}
                      onChange={(e) =>
                        void handlePatchProject(
                          p.id,
                          { internshipDuration: e.target.value },
                          `Eligible duration updated to ${e.target.value}.`,
                        )
                      }
                    >
                      <option value="3 Months">3 Months</option>
                      <option value="6 Months">6 Months</option>
                      <option value="3 Months or 6 Months">
                        3 Months or 6 Months
                      </option>
                      <option value="12 Weeks">12 Weeks</option>
                    </Select>
                  </div>
                  <div className="flex flex-col justify-end text-xs text-[#475569]">
                    <span className="font-mono text-[11px] text-[#1D4F91]">
                      Public Discovery Rule
                    </span>
                    <p className="mt-1">
                      {p.approvalStatus === 'Approved' &&
                      p.visibility === 'Public'
                        ? 'Visible on public Internships & Explore pages.'
                        : 'Hidden publicly until Approved + Public visibility.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Inline Collaborator Drawer */}
              {collabProjectId === p.id && (
                <div className="border border-[#0B1F4B] bg-[#FAF9F5] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-mono text-xs text-[#061129]">
                      <Users className="h-3.5 w-3.5" />
                      Authorized Collaborators for {p.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCollabProjectId(null)}
                      className="text-xs underline text-[#475569] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => void handleInviteCollaborator(e)}
                    className="grid gap-3 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-5">
                      <Input
                        type="email"
                        required
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="collaborator@institution.org"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <Select
                        value={inviteRole}
                        onChange={(e) => setInviteRole(e.target.value)}
                      >
                        <option value="Co-Investigator">Co-Investigator</option>
                        <option value="Methodology Advisor">
                          Methodology Advisor
                        </option>
                        <option value="Co-Mentor">Co-Mentor</option>
                        <option value="Domain Reviewer">Domain Reviewer</option>
                      </Select>
                    </div>
                    <div className="sm:col-span-3">
                      <Button type="submit" className="w-full">
                        Invite Collaborator
                      </Button>
                    </div>
                  </form>

                  {loadingCollab ? (
                    <p className="text-xs text-[#64748B]">Loading...</p>
                  ) : collaborators.length === 0 ? (
                    <p className="text-xs text-[#64748B]">
                      No co-investigators invited yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
                      {collaborators.map((c) => (
                        <div
                          key={c.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-[#061129]">
                            {c.inviteeEmail} · {c.roleLabel}
                          </span>
                          <span className="font-mono text-[#1D4F91]">
                            {c.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      <span className="hidden">
        <CheckCircle2 className="h-3 w-3" />
      </span>
    </div>
  );
}
