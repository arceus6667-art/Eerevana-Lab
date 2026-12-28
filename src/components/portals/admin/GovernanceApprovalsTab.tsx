import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  Scale,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  Input,
  Textarea,
} from '../../ui/Primitives.tsx';
import { useStaffAuth } from '../../../context/StaffAuthContext.tsx';
import type {
  CohortSession,
  CredentialRecommendationRecord,
  CreditContributionRecord,
  InternshipApplication,
  ResearchProject,
} from '../../../types/research.ts';

export interface GovernanceQueuePayload {
  researcherVerifications: Array<{
    id: number;
    fullName: string;
    email: string;
    role: string;
    country: string | null;
    professionalTitle: string | null;
    researcherCategory: string | null;
    highestQualification: string | null;
    specialization: string | null;
    organizationName: string | null;
    organizationWebsite: string | null;
    department: string | null;
    professionalDesignation: string | null;
    affiliationProofUrl: string | null;
    cvUrl: string | null;
    orcidUrl: string | null;
    isVerifiedResearcher: boolean;
    researcherVerificationStatus: string;
    affiliationVerificationStatus: string;
    verificationNotes: string | null;
  }>;
  projectApprovals: ResearchProject[];
  enrollmentRequests: InternshipApplication[];
  sessionProposals: CohortSession[];
  credentialRecommendations: CredentialRecommendationRecord[];
  openCreditDisputes: CreditContributionRecord[];
}

export function GovernanceApprovalsTab({
  queue,
  onRefresh,
  onNotify,
}: {
  queue: GovernanceQueuePayload | null;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const { staffFetch } = useStaffAuth();
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [capacityMap, setCapacityMap] = useState<Record<number, number>>({});

  if (!queue) {
    return (
      <EmptyState
        kicker="Governance Queue"
        title="Loading administrative approval queues..."
        description="Pending researcher verifications, project approvals, enrollment requests, session proposals, credential recommendations, and CRediT disputes will appear here."
      />
    );
  }

  const setNote = (key: string, val: string) =>
    setNotesMap((prev) => ({ ...prev, [key]: val }));

  const handleResearcherVerify = async (
    userId: number,
    status: 'Verified' | 'Changes Requested',
  ) => {
    const res = await staffFetch(`/api/admin/researcher-verifications/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        researcherVerificationStatus: status,
        affiliationVerificationStatus:
          status === 'Verified' ? 'Verified' : 'Pending Review',
        verificationNotes: notesMap[`rv-${userId}`] || null,
      }),
    });
    if (res.ok) {
      onNotify(`Researcher verification updated to ${status}.`);
      await onRefresh();
    }
  };

  const handleProjectApproval = async (
    projectId: number,
    approvalStatus: 'Approved' | 'Changes Requested',
    defaultCapacity?: number,
  ) => {
    const approvedCapacity = capacityMap[projectId] ?? defaultCapacity;
    const res = await staffFetch(`/api/admin/project-approvals/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        approvalStatus,
        adminApprovalNote: notesMap[`pa-${projectId}`] || null,
        ...(approvedCapacity ? { capacity: approvedCapacity } : {}),
      }),
    });
    if (res.ok) {
      onNotify(
        approvalStatus === 'Approved' && approvedCapacity
          ? `Project approved with capacity set to ${approvedCapacity} intern seats.`
          : `Project marked as ${approvalStatus}.`,
      );
      await onRefresh();
    }
  };

  const handleEnrollmentRequest = async (appId: number, approve: boolean) => {
    const res = await staffFetch(`/api/admin/enrollment-requests/${appId}`, {
      method: 'PATCH',
      body: JSON.stringify({ approve }),
    });
    if (res.ok) {
      onNotify(
        approve
          ? 'Intern enrollment approved and cohort dates activated.'
          : 'Enrollment request placed on waitlist.',
      );
      await onRefresh();
    }
  };

  const handleSessionProposal = async (
    sessionId: number,
    approvalStatus: 'Approved' | 'Declined',
  ) => {
    const res = await staffFetch(`/api/admin/session-proposals/${sessionId}`, {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus }),
    });
    if (res.ok) {
      onNotify(`Live session proposal ${approvalStatus}.`);
      await onRefresh();
    }
  };

  const handleCredentialRec = async (recId: number, approve: boolean) => {
    const res = await staffFetch(
      `/api/admin/credential-recommendations/${recId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ approve }),
      },
    );
    const data = await res.json();
    if (res.ok) {
      onNotify(
        approve && data.credential
          ? `Official QR credential issued (${data.credential.verificationCode}).`
          : 'Credential recommendation declined.',
      );
      await onRefresh();
    }
  };

  const handleResolveDispute = async (recordId: number) => {
    const note = (notesMap[`cd-${recordId}`] || '').trim();
    if (note.length < 10) {
      onNotify(
        'Enter a documented administrative resolution note (minimum 10 characters).',
      );
      return;
    }
    const res = await staffFetch(`/api/credit-ledger/${recordId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        action: 'resolve_dispute',
        disputeResolutionNote: note,
      }),
    });
    if (res.ok) {
      onNotify('CRediT authorship dispute resolved and archived.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-10">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#9A7426]">
          Institutional Oversight · Identity, Publication, Enrollment & CRediT
          Mediation
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Governance Approval Queues
        </h1>
      </div>

      {/* 1. Researcher Identity & Affiliation Verification */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-editorial text-xl font-medium text-[#061129]">
          <UserCheck className="h-5 w-5 text-[#9A7426]" />
          Researcher Identity & Affiliation Verifications (
          {queue.researcherVerifications.length})
        </h2>
        {queue.researcherVerifications.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            No researcher verification applications submitted yet.
          </p>
        ) : (
          <div className="space-y-4">
            {queue.researcherVerifications.map((r) => (
              <article
                key={r.id}
                className="border border-[#E5DFD0] bg-white p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[#9A7426]">
                      {r.researcherCategory || 'Researcher'} ·{' '}
                      {r.country || 'Country N/A'} · Status:{' '}
                      {r.researcherVerificationStatus} · Affiliation:{' '}
                      {r.affiliationVerificationStatus}
                    </p>
                    <h3 className="mt-1 font-editorial text-lg font-medium text-[#061129]">
                      {r.fullName} ({r.email})
                    </h3>
                    <p className="text-[#475569]">
                      {[r.professionalTitle, r.highestQualification, r.specialization]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {r.cvUrl && (
                      <a
                        href={r.cvUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#1D4F91] underline"
                      >
                        CV <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {r.orcidUrl && (
                      <a
                        href={r.orcidUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#1D4F91] underline"
                      >
                        ORCID <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {r.affiliationProofUrl && (
                      <a
                        href={r.affiliationProofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#1D4F91] underline"
                      >
                        Affiliation Proof <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                {r.organizationName && (
                  <p className="border-l-2 border-[#9A7426] pl-3 text-[#334155]">
                    <strong>Organization:</strong> {r.organizationName}
                    {r.department ? ` · ${r.department}` : ''}
                    {r.professionalDesignation
                      ? ` · ${r.professionalDesignation}`
                      : ''}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 border-t border-[#ECE7DA] pt-3">
                  <Input
                    className="max-w-md text-xs"
                    placeholder="Verification notes (optional)"
                    value={notesMap[`rv-${r.id}`] ?? r.verificationNotes ?? ''}
                    onChange={(e) => setNote(`rv-${r.id}`, e.target.value)}
                  />
                  <Button
                    size="sm"
                    onClick={() => void handleResearcherVerify(r.id, 'Verified')}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve & Grant Researcher Access
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void handleResearcherVerify(r.id, 'Changes Requested')
                    }
                  >
                    Request Changes
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 2. Research Project Publication Approvals */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-editorial text-xl font-medium text-[#061129]">
          <FolderKanban className="h-5 w-5 text-[#1D4F91]" />
          Draft & Pending Research Project Approvals (
          {queue.projectApprovals.length})
        </h2>
        {queue.projectApprovals.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            No draft or submitted research projects awaiting approval.
          </p>
        ) : (
          <div className="space-y-4">
            {queue.projectApprovals.map((p) => {
              const effectiveCapacity = capacityMap[p.id] ?? p.capacity;
              return (
                <article
                  key={p.id}
                  className="rounded-2xl border border-[#E5DFD0] bg-white p-5 shadow-xs space-y-3 text-xs dark:border-[#1B3A75] dark:bg-[#0B1F4B]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[#9A7426] dark:text-[#DFBD69]">
                      {p.domain} · {p.approvalStatus} · Visibility: {p.visibility} ·{' '}
                      {p.researcherDisplay}
                    </p>
                    <span className="rounded-full border border-[#E5DFD0] bg-[#FAF9F5] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#0B1F4B] dark:border-[#1B3A75] dark:bg-[#061129] dark:text-[#DFBD69]">
                      Capacity: {p.filledSeats}/{effectiveCapacity} seats
                    </span>
                  </div>
                  <h3 className="font-editorial text-lg font-semibold text-[#061129] dark:text-[#FAF9F5]">
                    {p.title}
                  </h3>
                  <p className="text-[#475569] leading-relaxed dark:text-[#CBD5E1]">
                    {p.abstract}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 border-t border-[#ECE7DA] pt-3 dark:border-[#1B3A75]">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor={`pa-cap-${p.id}`}
                        className="font-mono text-[11px] text-[#475569] whitespace-nowrap dark:text-[#94A3B8]"
                      >
                        Seats:
                      </label>
                      <Input
                        id={`pa-cap-${p.id}`}
                        type="number"
                        min={1}
                        max={200}
                        className="w-20 text-xs"
                        value={effectiveCapacity}
                        onChange={(e) =>
                          setCapacityMap((prev) => ({
                            ...prev,
                            [p.id]: Math.max(1, Math.min(200, Number(e.target.value) || 1)),
                          }))
                        }
                      />
                    </div>
                    <Input
                      className="flex-1 min-w-[200px] text-xs"
                      placeholder="Editorial / governance note"
                      value={notesMap[`pa-${p.id}`] ?? ''}
                      onChange={(e) => setNote(`pa-${p.id}`, e.target.value)}
                    />
                    <Button
                      size="sm"
                      onClick={() =>
                        void handleProjectApproval(p.id, 'Approved', p.capacity)
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Project
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void handleProjectApproval(
                          p.id,
                          'Changes Requested',
                          p.capacity,
                        )
                      }
                    >
                      Request Revisions
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Intern Enrollment Requests */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-editorial text-xl font-medium text-[#061129]">
          <Users className="h-5 w-5 text-[#9A7426]" />
          Researcher-Requested Intern Enrollments (
          {queue.enrollmentRequests.length})
        </h2>
        {queue.enrollmentRequests.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            No pending intern enrollment requests from researchers.
          </p>
        ) : (
          <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
            {queue.enrollmentRequests.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs"
              >
                <div>
                  <p className="font-mono text-[#1D4F91]">
                    {app.projectTitle} · {app.preferredDuration}
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#061129]">
                    {app.applicantName} ({app.applicantEmail})
                  </p>
                  {app.enrollmentRequestNote && (
                    <p className="mt-1 text-[#475569]">
                      Researcher Note: {app.enrollmentRequestNote}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => void handleEnrollmentRequest(app.id, true)}
                  >
                    Approve Enrollment
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleEnrollmentRequest(app.id, false)}
                  >
                    Waitlist
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Fri/Sun Live Session Proposals */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-editorial text-xl font-medium text-[#061129]">
          <Video className="h-5 w-5 text-[#1D4F91]" />
          Live Session Proposals ({queue.sessionProposals.length})
        </h2>
        {queue.sessionProposals.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            No pending Friday/Sunday 7–9 PM IST session proposals.
          </p>
        ) : (
          <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
            {queue.sessionProposals.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs"
              >
                <div>
                  <p className="font-mono text-[#9A7426]">
                    {s.sessionDay} · {s.sessionDate} · 7:00–9:00 PM {s.timezone}{' '}
                    · Host: {s.hostName}
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#061129]">
                    {s.title}
                  </p>
                  <p className="mt-0.5 text-[#475569]">{s.agenda}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => void handleSessionProposal(s.id, 'Approved')}
                  >
                    Approve Slot
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleSessionProposal(s.id, 'Declined')}
                  >
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Researcher Credential Recommendations */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-editorial text-xl font-medium text-[#061129]">
          <Award className="h-5 w-5 text-[#9A7426]" />
          Researcher Credential Recommendations (
          {queue.credentialRecommendations.length})
        </h2>
        {queue.credentialRecommendations.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            No pending credential recommendations from researchers.
          </p>
        ) : (
          <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
            {queue.credentialRecommendations.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs"
              >
                <div className="max-w-2xl">
                  <p className="font-mono text-[#1D4F91]">
                    {rec.documentCategory} · Intern:{' '}
                    {rec.internName || `#${rec.internUserId}`}
                    {rec.projectTitle ? ` · ${rec.projectTitle}` : ''}
                  </p>
                  <p className="mt-1 text-[#334155]">{rec.rationale}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => void handleCredentialRec(rec.id, true)}
                  >
                    Authorize & Issue QR Credential
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleCredentialRec(rec.id, false)}
                  >
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Open CRediT Authorship Disputes */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-editorial text-xl font-medium text-[#061129]">
          <Scale className="h-5 w-5 text-[#B91C1C]" />
          Open CRediT Authorship Disputes ({queue.openCreditDisputes.length})
        </h2>
        {queue.openCreditDisputes.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            No active CRediT authorship disputes requiring mediation.
          </p>
        ) : (
          <div className="space-y-4">
            {queue.openCreditDisputes.map((d) => (
              <article
                key={d.id}
                className="border border-[#FECACA] bg-white p-5 space-y-3 text-xs"
              >
                <p className="font-mono text-[#B91C1C] inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {d.projectTitle} · {d.contributorName} ·{' '}
                  {d.creditRoles.join(', ')}
                </p>
                <p className="text-[#334155]">
                  <strong>Dispute Reason:</strong> {d.disputeReason}
                </p>
                <div className="space-y-2 border-t border-[#ECE7DA] pt-3">
                  <Textarea
                    rows={2}
                    placeholder="Enter formal administrative mediation resolution (min 10 chars)..."
                    value={notesMap[`cd-${d.id}`] ?? ''}
                    onChange={(e) => setNote(`cd-${d.id}`, e.target.value)}
                  />
                  <Button
                    size="sm"
                    onClick={() => void handleResolveDispute(d.id)}
                  >
                    Record Mediation Resolution
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
