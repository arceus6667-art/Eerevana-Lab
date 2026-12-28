import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  History,
  Plus,
  Scale,
  ShieldCheck,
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
  CREDIT_ROLES,
  PROJECT_WORKSPACE_RECORD_TYPES,
  type CreditContributionRecord,
  type CreditRole,
  type InternTask,
  type ProjectWorkspaceRecord,
  type ProjectWorkspaceRecordType,
  type ResearchProject,
} from '../../../types/research.ts';
import type { DirectoryUser } from './MentorshipPanel.tsx';

const WORKSPACE_TAB_LABELS: Record<ProjectWorkspaceRecordType, string> = {
  milestone: 'Milestones',
  document: 'Shared Documents',
  discussion: 'Discussions',
  literature: 'Literature',
  experiment: 'Experiments',
  manuscript: 'Manuscripts',
  activity: 'Participant Activity',
};

export function ProjectWorkspaceView({
  projects,
  initialProjectId,
  tasks,
  onNotify,
}: {
  projects: ResearchProject[];
  initialProjectId: number | null;
  tasks: InternTask[];
  onNotify: (msg: string) => void;
}) {
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(
    initialProjectId ?? projects[0]?.id ?? null,
  );
  const [activeType, setActiveType] =
    useState<ProjectWorkspaceRecordType>('milestone');
  const [records, setRecords] = useState<ProjectWorkspaceRecord[]>([]);
  const [loading, setLoading] = useState(false);

  // New record form
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState('Active');
  const [dueDate, setDueDate] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [versionNote, setVersionNote] = useState('');
  const [saving, setSaving] = useState(false);

  // Expanded version history
  const [openHistoryId, setOpenHistoryId] = useState<number | null>(null);

  useEffect(() => {
    if (initialProjectId) {
      setSelectedProjectId(initialProjectId);
    } else if (!selectedProjectId && projects[0]?.id) {
      setSelectedProjectId(projects[0].id);
    }
  }, [initialProjectId, projects, selectedProjectId]);

  const loadWorkspace = async (pid: number) => {
    setLoading(true);
    try {
      const res = await authFetch(`/api/researcher/projects/${pid}/workspace`);
      if (res.ok) {
        const data = await res.json();
        setRecords(data.records ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedProjectId) {
      void loadWorkspace(selectedProjectId);
    }
  }, [selectedProjectId]);

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) return;
    setSaving(true);
    try {
      const res = await authFetch(
        `/api/researcher/projects/${selectedProjectId}/workspace`,
        {
          method: 'POST',
          body: JSON.stringify({
            recordType: activeType,
            title,
            content,
            status,
            dueDate: dueDate || null,
            attachmentUrl: attachmentUrl || null,
            versionNote: versionNote || undefined,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Could not save workspace record.');
        return;
      }
      setTitle('');
      setContent('');
      setDueDate('');
      setAttachmentUrl('');
      setVersionNote('');
      onNotify(`Saved to ${WORKSPACE_TAB_LABELS[activeType]} (v1).`);
      await loadWorkspace(selectedProjectId);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateRecordStatus = async (
    record: ProjectWorkspaceRecord,
    nextStatus: string,
  ) => {
    if (!selectedProjectId) return;
    const res = await authFetch(
      `/api/researcher/projects/${selectedProjectId}/workspace/${record.id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          versionNote: `Status updated from ${record.status} to ${nextStatus}`,
        }),
      },
    );
    if (res.ok) {
      onNotify(`Record updated to ${nextStatus} (v${record.versionNumber + 1}).`);
      await loadWorkspace(selectedProjectId);
    }
  };

  const filteredRecords = records.filter((r) => r.recordType === activeType);
  const projectTasks = tasks.filter((t) => t.projectId === selectedProjectId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD0] pb-4">
        <div>
          <p className="font-mono text-xs text-[#1D4F91]">
            Versioned Collaboration Space · Strict Project Participant Scope
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
            Research Project Workspace
          </h1>
        </div>
        {projects.length > 0 && (
          <div className="min-w-[260px]">
            <Label htmlFor="ws-project">Active Research Project</Label>
            <Select
              id="ws-project"
              value={selectedProjectId ?? ''}
              onChange={(e) => setSelectedProjectId(Number(e.target.value))}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.domain}] {p.title}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {!selectedProjectId ? (
        <EmptyState
          kicker="No Project Selected"
          title="Create or join a research project first"
          description="Each authorized project has its own isolated workspace for milestones, documents, literature, experiments, manuscripts, and version history."
        />
      ) : (
        <>
          {/* Workspace Sub-Navigation */}
          <div className="flex flex-wrap gap-2">
            {PROJECT_WORKSPACE_RECORD_TYPES.map((type) => {
              const count = records.filter((r) => r.recordType === type).length;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setActiveType(type)}
                  className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                    activeType === type
                      ? 'border-[#0B1F4B] bg-[#0B1F4B] text-[#FAF9F5]'
                      : 'border-[#D9D1BF] bg-white text-[#475569] hover:text-[#061129]'
                  }`}
                >
                  {WORKSPACE_TAB_LABELS[type]} ({count})
                </button>
              );
            })}
          </div>

          {/* Add Workspace Entry Form */}
          <form
            onSubmit={(e) => void handleAddRecord(e)}
            className="space-y-4 border border-[#E5DFD0] bg-white p-6"
          >
            <p className="font-mono text-xs text-[#9A7426]">
              Add {WORKSPACE_TAB_LABELS[activeType]} Record (Auto-Versioned)
            </p>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="md:col-span-2">
                <Label htmlFor="pws-title">Title *</Label>
                <Input
                  id="pws-title"
                  required
                  minLength={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`Title for this ${WORKSPACE_TAB_LABELS[activeType].toLowerCase()} entry`}
                />
              </div>
              <div>
                <Label htmlFor="pws-status">Status</Label>
                <Select
                  id="pws-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="Planned">Planned</option>
                  <option value="Active">Active</option>
                  <option value="In Review">In Review</option>
                  <option value="Completed">Completed</option>
                </Select>
              </div>
              <div className="md:col-span-3">
                <Label htmlFor="pws-content">Details / Notes / Citations *</Label>
                <Textarea
                  id="pws-content"
                  required
                  minLength={2}
                  rows={3}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="pws-due">Target Date (Optional)</Label>
                <Input
                  id="pws-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="pws-att">Document / Reference URL (Optional)</Label>
                <Input
                  id="pws-att"
                  type="url"
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <div>
                <Label htmlFor="pws-vnote">Version Commit Note (Optional)</Label>
                <Input
                  id="pws-vnote"
                  value={versionNote}
                  onChange={(e) => setVersionNote(e.target.value)}
                  placeholder="e.g. Initial protocol baseline"
                />
              </div>
            </div>
            <Button type="submit" disabled={saving}>
              <Plus className="h-4 w-4" />
              {saving ? 'Recording...' : `Add to ${WORKSPACE_TAB_LABELS[activeType]}`}
            </Button>
          </form>

          {/* Records List */}
          {loading ? (
            <p className="text-xs text-[#64748B]">Loading workspace records...</p>
          ) : filteredRecords.length === 0 ? (
            <EmptyState
              kicker={WORKSPACE_TAB_LABELS[activeType]}
              title={`No ${WORKSPACE_TAB_LABELS[activeType].toLowerCase()} recorded yet`}
              description="Use the form above to record versioned entries accessible strictly to authorized participants of this research project."
            />
          ) : (
            <div className="space-y-4">
              {filteredRecords.map((rec) => (
                <article
                  key={rec.id}
                  className="border border-[#E5DFD0] bg-white p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs text-[#1D4F91]">
                        {rec.authorName} · v{rec.versionNumber} · {rec.status}
                        {rec.dueDate ? ` · Target: ${rec.dueDate}` : ''}
                      </p>
                      <h3 className="mt-1 font-editorial text-lg font-medium text-[#061129]">
                        {rec.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <Select
                        aria-label="Update record status"
                        value={rec.status}
                        onChange={(e) =>
                          void handleUpdateRecordStatus(rec, e.target.value)
                        }
                        className="h-8 text-xs"
                      >
                        <option value="Planned">Planned</option>
                        <option value="Active">Active</option>
                        <option value="In Review">In Review</option>
                        <option value="Completed">Completed</option>
                      </Select>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setOpenHistoryId(
                            openHistoryId === rec.id ? null : rec.id,
                          )
                        }
                      >
                        <History className="h-3.5 w-3.5" />
                        History ({rec.versionHistory.length})
                      </Button>
                    </div>
                  </div>

                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#334155]">
                    {rec.content}
                  </p>

                  {rec.attachmentUrl && (
                    <a
                      href={rec.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4F91] underline"
                    >
                      Open Attached Reference
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}

                  {openHistoryId === rec.id && (
                    <div className="border-t border-[#ECE7DA] pt-3 space-y-1.5">
                      <p className="font-mono text-[11px] text-[#9A7426]">
                        Version Audit Trail
                      </p>
                      {rec.versionHistory.map((v) => (
                        <div
                          key={v.version}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]"
                        >
                          <span>
                            <strong>v{v.version}</strong> — {v.note} ({v.editorName})
                          </span>
                          <span className="font-mono text-[11px] text-[#64748B]">
                            {new Date(v.recordedAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          {/* Project Task Board Snapshot */}
          <div className="border border-[#E5DFD0] bg-[#FAF9F5] p-5 space-y-3">
            <p className="font-mono text-xs text-[#9A7426]">
              Project Task Board Snapshot ({projectTasks.length} Linked Tasks)
            </p>
            {projectTasks.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                No tasks linked to this project yet. Assign tasks in Task
                Management to populate this project board.
              </p>
            ) : (
              <div className="grid gap-3 md:grid-cols-3">
                {projectTasks.slice(0, 6).map((t) => (
                  <div
                    key={t.id}
                    className="border border-[#E5DFD0] bg-white p-3 text-xs space-y-1"
                  >
                    <p className="font-mono text-[11px] text-[#1D4F91]">
                      {t.status} · Due {t.deadline}
                    </p>
                    <p className="font-medium text-[#061129]">{t.title}</p>
                    <p className="text-[#64748B]">
                      {t.internName || `Intern #${t.internUserId}`}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function CreditLedgerView({
  projects,
  usersDirectory,
  records,
  onRefresh,
  onNotify,
}: {
  projects: ResearchProject[];
  usersDirectory: DirectoryUser[];
  records: CreditContributionRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [projectId, setProjectId] = useState<string>(
    projects[0]?.id ? String(projects[0].id) : '',
  );
  const [contributorUserId, setContributorUserId] = useState<string>(
    usersDirectory[0]?.id ? String(usersDirectory[0].id) : '',
  );
  const [selectedRoles, setSelectedRoles] = useState<CreditRole[]>([
    'Investigation',
  ]);
  const [summary, setSummary] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [authorshipOrderNote, setAuthorshipOrderNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [disputeTargetId, setDisputeTargetId] = useState<number | null>(null);
  const [disputeInput, setDisputeInput] = useState('');

  const toggleRole = (role: CreditRole) => {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  };

  const handleLogCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !contributorUserId || selectedRoles.length === 0) return;
    setSaving(true);
    try {
      const res = await authFetch('/api/credit-ledger', {
        method: 'POST',
        body: JSON.stringify({
          projectId: Number(projectId),
          contributorUserId: Number(contributorUserId),
          creditRoles: selectedRoles,
          contributionSummary: summary,
          evidenceUrl: evidenceUrl || null,
          authorshipOrderNote: authorshipOrderNote || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Could not log CRediT record.');
        return;
      }
      setSummary('');
      setEvidenceUrl('');
      setAuthorshipOrderNote('');
      onNotify(
        'CRediT contribution recorded and contributor notified for dual acknowledgment.',
      );
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleLedgerAction = async (
    id: number,
    payload: Record<string, unknown>,
    successMsg: string,
  ) => {
    const res = await authFetch(`/api/credit-ledger/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Could not update CRediT record.');
      return;
    }
    setDisputeTargetId(null);
    setDisputeInput('');
    onNotify(successMsg);
    await onRefresh();
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#9A7426]">
          CRediT Taxonomy · Dual Acknowledgment · Authorship Dispute Resolution
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Structured Contribution Ledger (CRediT)
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Document exact scholarly contributions across all 9 CRediT roles.
          Authorship agreements finalize only when both the researcher and
          contributor acknowledge the entry, with an auditable dispute
          resolution workflow.
        </p>
      </div>

      {/* Log New CRediT Entry */}
      <form
        onSubmit={(e) => void handleLogCredit(e)}
        className="space-y-4 border border-[#E5DFD0] bg-white p-6"
      >
        <p className="font-mono text-xs text-[#1D4F91]">
          Record CRediT Contribution & Authorship Agreement
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="cr-proj">Research Project *</Label>
            <Select
              id="cr-proj"
              required
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">Select authorized project...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="cr-user">Contributor *</Label>
            <Select
              id="cr-user"
              required
              value={contributorUserId}
              onChange={(e) => setContributorUserId(e.target.value)}
            >
              <option value="">Select contributor...</option>
              {usersDirectory.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} ({u.role})
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>CRediT Roles * (Select all verified contributions)</Label>
          <div className="grid gap-2 sm:grid-cols-3">
            {CREDIT_ROLES.map((role) => {
              const checked = selectedRoles.includes(role);
              return (
                <label
                  key={role}
                  className={`flex items-center gap-2 border px-3 py-2 text-xs cursor-pointer ${
                    checked
                      ? 'border-[#0B1F4B] bg-[#FAF8F2] font-medium text-[#061129]'
                      : 'border-[#E5DFD0] bg-white text-[#475569]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleRole(role)}
                    className="h-3.5 w-3.5 accent-[#0B1F4B]"
                  />
                  {role}
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <Label htmlFor="cr-sum">Verified Contribution Summary *</Label>
          <Textarea
            id="cr-sum"
            required
            minLength={10}
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Describe verifiable artifacts, datasets curated, code authored, or manuscript sections drafted..."
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="cr-ev">Evidence / Repository / Draft URL</Label>
            <Input
              id="cr-ev"
              type="url"
              value={evidenceUrl}
              onChange={(e) => setEvidenceUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div>
            <Label htmlFor="cr-order">Documented Authorship Order Note</Label>
            <Input
              id="cr-order"
              value={authorshipOrderNote}
              onChange={(e) => setAuthorshipOrderNote(e.target.value)}
              placeholder="e.g. Co-Author (2nd position) contingent on manuscript revision"
            />
          </div>
        </div>

        <Button
          type="submit"
          disabled={saving || !projectId || !contributorUserId || selectedRoles.length === 0}
        >
          <Plus className="h-4 w-4" />
          {saving ? 'Logging CRediT Record...' : 'Record CRediT Contribution'}
        </Button>
      </form>

      {/* Ledger Table / Cards */}
      <div className="space-y-4">
        <h2 className="font-editorial text-xl font-medium text-[#061129]">
          Recorded CRediT Entries ({records.length})
        </h2>
        {records.length === 0 ? (
          <EmptyState
            kicker="CRediT Ledger Empty"
            title="No CRediT contribution entries recorded yet"
            description="Log verified scholarly roles above to initiate transparent dual acknowledgment and documented authorship agreements."
          />
        ) : (
          <div className="space-y-4">
            {records.map((rec) => (
              <article
                key={rec.id}
                className="border border-[#E5DFD0] bg-white p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-mono text-xs text-[#9A7426]">
                      {rec.projectTitle || `Project #${rec.projectId}`} ·{' '}
                      {rec.creditRoles.join(' · ')}
                    </p>
                    <h3 className="font-editorial text-xl font-medium text-[#061129]">
                      {rec.contributorName}
                    </h3>
                  </div>
                  <div className="text-right font-mono text-xs">
                    <span
                      className={
                        rec.authorshipAgreementStatus === 'Agreed'
                          ? 'text-[#15803D] font-medium'
                          : rec.authorshipAgreementStatus === 'Disputed'
                            ? 'text-[#B91C1C] font-medium'
                            : 'text-[#1D4F91]'
                      }
                    >
                      Agreement: {rec.authorshipAgreementStatus}
                    </span>
                    <p className="mt-1 text-[11px] text-[#64748B]">
                      Researcher: {rec.researcherAcknowledged ? 'Acknowledged' : 'Pending'}{' '}
                      · Intern: {rec.internAcknowledged ? 'Acknowledged' : 'Pending'}
                    </p>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#334155]">
                  {rec.contributionSummary}
                </p>

                {rec.authorshipOrderNote && (
                  <p className="text-xs text-[#475569]">
                    <strong>Authorship Agreement Note:</strong>{' '}
                    {rec.authorshipOrderNote}
                  </p>
                )}

                {rec.evidenceUrl && (
                  <a
                    href={rec.evidenceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4F91] underline"
                  >
                    Inspect Evidence Artifact
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}

                {/* Dispute Banner */}
                {rec.disputeStatus !== 'None' && (
                  <div
                    className={`border p-3.5 text-xs space-y-1 ${
                      rec.disputeStatus === 'Resolved'
                        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                        : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                    }`}
                  >
                    <p className="font-mono font-medium inline-flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Dispute Status: {rec.disputeStatus}
                    </p>
                    {rec.disputeReason && (
                      <p>
                        <strong>Documented Issue:</strong> {rec.disputeReason}
                      </p>
                    )}
                    {rec.disputeResolutionNote && (
                      <p>
                        <strong>Resolution Record:</strong>{' '}
                        {rec.disputeResolutionNote}
                      </p>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[#ECE7DA] pt-3">
                  {!rec.researcherAcknowledged && (
                    <Button
                      size="sm"
                      onClick={() =>
                        void handleLedgerAction(
                          rec.id,
                          { action: 'acknowledge_researcher' },
                          'Researcher acknowledgment recorded.',
                        )
                      }
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Acknowledge as Researcher
                    </Button>
                  )}
                  {rec.disputeStatus === 'Open' ||
                  rec.disputeStatus === 'Under Mediation' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setDisputeTargetId(rec.id);
                        setDisputeInput('');
                      }}
                    >
                      <Scale className="h-3.5 w-3.5" />
                      Record Dispute Resolution
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setDisputeTargetId(rec.id);
                        setDisputeInput('');
                      }}
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Raise Authorship Dispute
                    </Button>
                  )}
                </div>

                {disputeTargetId === rec.id && (
                  <div className="border border-[#0B1F4B] bg-[#FAF9F5] p-4 space-y-3">
                    <Label htmlFor={`disp-${rec.id}`}>
                      {rec.disputeStatus === 'Open' ||
                      rec.disputeStatus === 'Under Mediation'
                        ? 'Documented Resolution Note (minimum 10 characters)'
                        : 'Documented Dispute Rationale (minimum 10 characters)'}
                    </Label>
                    <Textarea
                      id={`disp-${rec.id}`}
                      rows={2}
                      value={disputeInput}
                      onChange={(e) => setDisputeInput(e.target.value)}
                      placeholder="Provide clear, evidence-based notes for the permanent audit log..."
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() =>
                          void handleLedgerAction(
                            rec.id,
                            rec.disputeStatus === 'Open' ||
                              rec.disputeStatus === 'Under Mediation'
                              ? {
                                  action: 'resolve_dispute',
                                  disputeResolutionNote: disputeInput,
                                }
                              : {
                                  action: 'open_dispute',
                                  disputeReason: disputeInput,
                                },
                            rec.disputeStatus === 'Open' ||
                              rec.disputeStatus === 'Under Mediation'
                              ? 'CRediT authorship dispute resolved and logged.'
                              : 'CRediT authorship dispute opened and administrators notified.',
                          )
                        }
                      >
                        Submit Audit Note
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDisputeTargetId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
      <span className="hidden">
        <CheckCircle2 className="h-3 w-3" />
      </span>
    </div>
  );
}
