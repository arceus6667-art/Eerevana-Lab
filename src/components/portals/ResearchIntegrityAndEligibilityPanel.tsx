import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  Scale,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { Button, Input, Label, Select, Textarea } from '../ui/Primitives.tsx';
import type {
  CompletionEligibilityReport,
  IntegrationStatusItem,
  ResearchIntegrityRecord,
  ResearchProject,
} from '../../types/research.ts';

export function ResearchIntegrityAndEligibilityPanel({
  projects = [],
  showEligibility = true,
}: {
  projects?: Array<Pick<ResearchProject, 'id' | 'title'>>;
  showEligibility?: boolean;
}) {
  const [eligibility, setEligibility] =
    useState<CompletionEligibilityReport | null>(null);
  const [records, setRecords] = useState<ResearchIntegrityRecord[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationStatusItem[]>([]);
  const [reminders, setReminders] = useState<{
    upcomingDeadlines: Array<{ id: number; title: string; deadline: string; status: string }>;
    upcomingSessions: Array<{ id: number; title: string; sessionDate: string; windowIst: string }>;
  } | null>(null);

  const [recordType, setRecordType] =
    useState<ResearchIntegrityRecord['recordType']>('Ethics Declaration');
  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [declarationText, setDeclarationText] = useState('');
  const [humanSubjects, setHumanSubjects] = useState(false);
  const [sensitiveData, setSensitiveData] = useState(false);
  const [plagiarismPct, setPlagiarismPct] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [intRes, stRes, remRes, eligRes] = await Promise.all([
        authFetch('/api/integrity/records'),
        authFetch('/api/integrations/status'),
        authFetch('/api/automation/reminders'),
        showEligibility
          ? authFetch('/api/intern/completion-eligibility')
          : Promise.resolve(null),
      ]);
      if (intRes.ok) {
        const d = await intRes.json();
        setRecords(d.records ?? []);
      }
      if (stRes.ok) {
        const d = await stRes.json();
        setIntegrations(d.integrations ?? []);
      }
      if (remRes.ok) {
        const d = await remRes.json();
        setReminders(d);
      }
      if (eligRes && eligRes.ok) {
        const d = await eligRes.json();
        setEligibility(d.report ?? null);
      }
    } catch {
      // ignore initial error
    }
  };

  useEffect(() => {
    void loadAll();
  }, [showEligibility]);

  const handleSubmitIntegrity = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setWarningMsg(null);
    const res = await authFetch('/api/integrity/records', {
      method: 'POST',
      body: JSON.stringify({
        projectId: projectId ? Number(projectId) : null,
        recordType,
        title,
        declarationText,
        requiresHumanSubjectsClearance: humanSubjects,
        requiresSensitiveDataClearance: sensitiveData,
        plagiarismSimilarityPct:
          recordType === 'Plagiarism Review' && plagiarismPct !== ''
            ? Number(plagiarismPct)
            : null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setWarningMsg(data.error || 'Could not record research integrity declaration.');
      return;
    }
    setTitle('');
    setDeclarationText('');
    setPlagiarismPct('');
    setStatusMsg(`${recordType} recorded and logged in the consent & audit trail.`);
    if (data.ethicsGateWarning) {
      setWarningMsg(data.ethicsGateWarning);
    }
    await loadAll();
  };

  return (
    <div className="space-y-8">
      {/* 1. Completion Eligibility Report (Never auto-issues credentials!) */}
      {showEligibility && eligibility && (
        <section className="border border-[#E2DFD7] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-[#0891B2]">
                Deterministic Programme Evaluation · Asia/Kolkata Cohort Rules
              </p>
              <h3 className="mt-1 font-editorial text-xl font-medium text-[#060B18]">
                Internship Completion Eligibility Check
              </h3>
            </div>
            <span
              className={`border px-3 py-1 font-mono text-xs ${
                eligibility.eligible
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                  : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
              }`}
            >
              {eligibility.eligible
                ? 'Eligible for Administrator Review'
                : 'Requirements In Progress'}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-4 text-xs">
            <div className="border border-[#E2DFD7] bg-[#FAF9F6] p-3">
              <p className="font-mono text-[#64748B]">Attendance</p>
              <p className="mt-1 font-editorial text-lg text-[#060B18] tabular-nums">
                {eligibility.attendancePct}% / {eligibility.requiredAttendancePct}%
              </p>
            </div>
            <div className="border border-[#E2DFD7] bg-[#FAF9F6] p-3">
              <p className="font-mono text-[#64748B]">Approved Tasks</p>
              <p className="mt-1 font-editorial text-lg text-[#060B18] tabular-nums">
                {eligibility.approvedTasksCount} / {eligibility.requiredApprovedTasks}
              </p>
            </div>
            <div className="border border-[#E2DFD7] bg-[#FAF9F6] p-3">
              <p className="font-mono text-[#64748B]">CRediT Record</p>
              <p className="mt-1 font-mono text-sm text-[#060B18]">
                {eligibility.hasCreditContribution ? 'Acknowledged' : 'Pending'}
              </p>
            </div>
            <div className="border border-[#E2DFD7] bg-[#FAF9F6] p-3">
              <p className="font-mono text-[#64748B]">Integrity Standing</p>
              <p className="mt-1 font-mono text-sm text-[#060B18]">
                {eligibility.integrityCompliant ? 'Clear' : 'Review Required'}
              </p>
            </div>
          </div>

          {eligibility.blockers.length > 0 && (
            <ul className="space-y-1 text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] p-3">
              {eligibility.blockers.map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          )}

          <p className="text-xs text-[#475569] border-t border-[#ECE9E1] pt-3">
            <strong>Policy Notice:</strong> {eligibility.policyNotice}
          </p>
        </section>
      )}

      {/* 2. Programme Automation & Calendar Export */}
      <section className="border border-[#E2DFD7] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-[#5B4B8A]">
              Programme Automation · Friday &amp; Sunday 7:00–9:00 PM Asia/Kolkata
            </p>
            <h3 className="mt-1 font-editorial text-xl font-medium text-[#060B18] flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#0891B2]" />
              Deadlines, Reminders &amp; Calendar Export
            </h3>
          </div>
          <a
            href="/api/calendar/export.ics"
            download="eerevna-labs-sessions-ist.ics"
            className="inline-flex items-center gap-2 border border-[#0C1427] bg-[#0C1427] px-4 py-2 text-xs font-medium text-[#FAF9F6] hover:bg-[#14203B]"
          >
            <Download className="h-3.5 w-3.5" />
            Export Sessions (.ics · IST)
          </a>
        </div>

        {reminders && (
          <div className="grid gap-4 md:grid-cols-2 text-xs">
            <div className="border border-[#E2DFD7] bg-[#FAF9F6] p-4 space-y-2">
              <p className="font-mono text-[#060B18] font-medium">
                Upcoming 7-Day Task Deadlines ({reminders.upcomingDeadlines.length})
              </p>
              {reminders.upcomingDeadlines.length === 0 ? (
                <p className="text-[#64748B]">No pending task deadlines in the next 7 days.</p>
              ) : (
                reminders.upcomingDeadlines.map((d) => (
                  <p key={d.id} className="text-[#334155]">
                    • <strong>{d.title}</strong> — Due {d.deadline} ({d.status})
                  </p>
                ))
              )}
            </div>
            <div className="border border-[#E2DFD7] bg-[#FAF9F6] p-4 space-y-2">
              <p className="font-mono text-[#060B18] font-medium">
                Next Live IST Sessions ({reminders.upcomingSessions.length})
              </p>
              {reminders.upcomingSessions.length === 0 ? (
                <p className="text-[#64748B]">No upcoming cohort sessions scheduled yet.</p>
              ) : (
                reminders.upcomingSessions.map((s) => (
                  <p key={s.id} className="text-[#334155]">
                    • <strong>{s.title}</strong> — {s.sessionDate} ({s.windowIst})
                  </p>
                ))
              )}
            </div>
          </div>
        )}
      </section>

      {/* 3. Research Integrity, Ethics Declarations, Plagiarism & Misconduct */}
      <section className="border border-[#E2DFD7] bg-white p-6 space-y-5">
        <div>
          <p className="font-mono text-xs text-[#5B4B8A]">
            Ethics Declarations · Confidentiality · Authorship · COI · Plagiarism · Misconduct
          </p>
          <h3 className="mt-1 font-editorial text-xl font-medium text-[#060B18] flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#5B4B8A]" />
            Research Integrity &amp; Ethics Compliance Ledger
          </h3>
        </div>

        {statusMsg && (
          <p className="border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#15803D] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {statusMsg}
          </p>
        )}
        {warningMsg && (
          <p
            role="alert"
            className="border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#92400E] flex items-center gap-2"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {warningMsg}
          </p>
        )}

        <form onSubmit={handleSubmitIntegrity} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <Label>Integrity Record Type</Label>
              <Select
                value={recordType}
                onChange={(e) =>
                  setRecordType(e.target.value as ResearchIntegrityRecord['recordType'])
                }
              >
                <option value="Ethics Declaration">Ethics Declaration</option>
                <option value="Confidentiality Agreement">Confidentiality Agreement</option>
                <option value="Authorship Agreement">Authorship Agreement</option>
                <option value="Conflict of Interest">Conflict of Interest Disclosure</option>
                <option value="Plagiarism Review">Plagiarism Review Log</option>
                <option value="Misconduct Report">Research Misconduct Report</option>
              </Select>
            </div>
            <div>
              <Label>Linked Project (Optional)</Label>
              <Select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
              >
                <option value="">General / Platform-Level</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </Select>
            </div>
            {recordType === 'Plagiarism Review' && (
              <div>
                <Label>Similarity Index (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={plagiarismPct}
                  onChange={(e) => setPlagiarismPct(e.target.value)}
                  placeholder="e.g. 6"
                />
              </div>
            )}
          </div>

          <div>
            <Label>Declaration / Review Title</Label>
            <Input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Pre-Experiment Ethics & Non-Disclosure Attestation"
            />
          </div>

          <div>
            <Label>Statement &amp; Evidence Details</Label>
            <Textarea
              required
              rows={3}
              value={declarationText}
              onChange={(e) => setDeclarationText(e.target.value)}
              placeholder="Document ethics methodology, confidentiality commitment, authorship order agreement, conflict-of-interest disclosure, plagiarism check methodology, or misconduct evidence..."
            />
          </div>

          <div className="flex flex-wrap gap-5 text-xs text-[#334155]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={humanSubjects}
                onChange={(e) => setHumanSubjects(e.target.checked)}
              />
              Involves Human Participants (Requires Admin Ethics Clearance)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={sensitiveData}
                onChange={(e) => setSensitiveData(e.target.checked)}
              />
              Involves Sensitive / Restricted Data (Requires Ethics Clearance)
            </label>
          </div>

          <Button type="submit">Record Integrity Attestation</Button>
        </form>

        {records.length > 0 && (
          <div className="divide-y divide-[#ECE9E1] border-t border-[#ECE9E1] pt-3 space-y-2">
            {records.map((rec) => (
              <div key={rec.id} className="pt-3 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[#5B4B8A]">
                    {rec.recordType} · Status: {rec.status}
                    {rec.plagiarismSimilarityPct !== null
                      ? ` · Similarity: ${rec.plagiarismSimilarityPct}%`
                      : ''}
                  </span>
                  <span className="font-mono text-[#64748B]">
                    {new Date(rec.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="font-medium text-[#060B18]">{rec.title}</p>
                <p className="text-[#475569]">{rec.declarationText}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Truthful Platform Integrations Status */}
      {integrations.length > 0 && (
        <section className="border border-[#E2DFD7] bg-white p-6 space-y-4">
          <div>
            <p className="font-mono text-xs text-[#0891B2]">
              Zero Simulated External Operations · Live Environment Verification
            </p>
            <h3 className="mt-1 font-editorial text-xl font-medium text-[#060B18] flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[#0891B2]" />
              External Integrations Status
            </h3>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {integrations.map((item) => (
              <div
                key={item.key}
                className="border border-[#E2DFD7] bg-[#FAF9F6] p-4 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-[#060B18] flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0891B2]" />
                    {item.name}
                  </p>
                  <span
                    className={`font-mono text-[10px] px-2 py-0.5 border ${
                      item.status === 'Configured'
                        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                        : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className="text-[#475569]">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
