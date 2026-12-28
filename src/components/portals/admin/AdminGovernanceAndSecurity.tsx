import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Lock,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Button,
  EmptyState,
  Input,
  Label,
  Select,
  Textarea,
} from '../../ui/Primitives.tsx';
import type {
  AuditLogEntry,
  CmsContentBlock,
  ComplaintDisputeRecord,
  ContactInquiry,
  CreditContributionRecord,
  EthicsReviewRecord,
  FinanceRecord,
  PlatformAnalytics,
  PlatformPolicyConfig,
  PrivacyRequestRecord,
  ProtectedDocumentRecord,
  ResearchProject,
  StaffSessionInfo,
  SupportTicket,
  UserProfile,
} from '../../../types/research.ts';

export function WebsiteCmsAdminView({
  blocks,
  staffFetch,
  onRefresh,
  onNotify,
}: {
  blocks: CmsContentBlock[];
  staffFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [blockKey, setBlockKey] = useState('');
  const [pageScope, setPageScope] = useState('Home');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await staffFetch('/api/admin/cms', {
      method: 'POST',
      body: JSON.stringify({ blockKey, section: pageScope, title, body, isPublished }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Could not save CMS content block.');
      return;
    }
    setBlockKey('');
    setTitle('');
    setBody('');
    onNotify(`CMS block "${data.block.blockKey}" saved.`);
    await onRefresh();
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#1D4F91]">
          Public Editorial Governance · Live PostgreSQL Content Blocks
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Website CMS
        </h1>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 border border-[#E5DFD0] bg-white p-6"
      >
        <h2 className="font-editorial text-lg font-medium text-[#061129]">
          Create or Update Content Block
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <Label>Block Key (lowercase slug)</Label>
            <Input
              required
              value={blockKey}
              onChange={(e) => setBlockKey(e.target.value)}
              placeholder="e.g. home_hero_notice"
            />
          </div>
          <div>
            <Label>Target Page Scope</Label>
            <Select
              value={pageScope}
              onChange={(e) => setPageScope(e.target.value)}
            >
              <option value="Home">Home</option>
              <option value="Internships">Internships</option>
              <option value="About">About</option>
              <option value="Hall of Excellence">Hall of Excellence</option>
              <option value="Research Library">Research Library</option>
            </Select>
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              Publish Immediately
            </label>
          </div>
        </div>
        <div>
          <Label>Heading / Title</Label>
          <Input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <Label>Body Copy</Label>
          <Textarea
            required
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </div>
        <Button type="submit">Save CMS Content Block</Button>
      </form>

      <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
        {blocks.map((b) => (
          <div
            key={b.id}
            className="flex flex-wrap items-start justify-between gap-4 p-5 text-xs"
          >
            <div className="max-w-2xl">
              <p className="font-mono text-[#9A7426]">
                {b.section} · {b.blockKey} ·{' '}
                {b.isPublished ? 'Published' : 'Draft'}
              </p>
              <p className="mt-1 text-sm font-medium text-[#061129]">{b.title}</p>
              <p className="mt-1 text-[#475569]">{b.body}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setBlockKey(b.blockKey);
                setPageScope(b.section);
                setTitle(b.title);
                setBody(b.body);
                setIsPublished(b.isPublished);
              }}
            >
              Load Into Editor
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FinanceAndPaymentsAdminView({
  records,
  policy,
  staffFetch,
  onRefresh,
  onNotify,
}: {
  records: FinanceRecord[];
  policy: PlatformPolicyConfig | null;
  staffFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [recordType, setRecordType] =
    useState<FinanceRecord['recordType']>('Fee Schedule');
  const [title, setTitle] = useState('');
  const [amountInr, setAmountInr] = useState('0');
  const [status, setStatus] = useState<FinanceRecord['status']>('Draft');
  const [notes, setNotes] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await staffFetch('/api/admin/finance', {
      method: 'POST',
      body: JSON.stringify({
        recordType,
        title,
        amountLabel: amountInr ? `INR ${Number(amountInr).toLocaleString()}` : 'INR 0',
        status,
        policyNote: notes || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Could not record finance policy item.');
      return;
    }
    setTitle('');
    setAmountInr('0');
    setNotes('');
    onNotify('Finance / Stipend governance record created.');
    await onRefresh();
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#1D4F91]">
          Fee Governance · Stipend Declarations · Strict Payment Collection Lock
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Finance and Payments
        </h1>
      </div>

      {/* Explicit Live Payment Collection Guard */}
      <div
        className={`border p-5 text-xs flex items-start gap-3 ${
          policy?.livePaymentsEnabled
            ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
            : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
        }`}
      >
        <Lock className="h-4 w-4 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-medium">
            Live Payment Collection Status:{' '}
            {policy?.livePaymentsEnabled
              ? 'ENABLED BY ADMINISTRATOR'
              : 'LOCKED OFF (DEFAULT SAFETY POLICY)'}
          </p>
          <p>
            Pricing Approved:{' '}
            <strong>{policy?.pricingApprovedByAdmin ? 'YES' : 'NO'}</strong> ·
            Payment Provider Configured:{' '}
            <strong>{policy?.paymentProviderConfigured ? 'YES' : 'NO'}</strong>.
            Live checkout remains disabled until both prerequisites are
            explicitly approved in Platform Settings with fresh MFA
            re-authentication.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleCreate}
        className="space-y-4 border border-[#E5DFD0] bg-white p-6"
      >
        <h2 className="font-editorial text-lg font-medium text-[#061129]">
          Log Fee Schedule, Waiver, or Stipend Declaration (Fresh Re-Auth)
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <Label>Record Type</Label>
            <Select
              value={recordType}
              onChange={(e) =>
                setRecordType(e.target.value as FinanceRecord['recordType'])
              }
            >
              <option value="Fee Schedule">Fee Schedule</option>
              <option value="Fee Waiver">Fee Waiver</option>
              <option value="Stipend Declaration">Stipend Declaration</option>
              <option value="Payment Record">Payment Record</option>
            </Select>
          </div>
          <div>
            <Label>Amount (INR)</Label>
            <Input
              type="number"
              min={0}
              value={amountInr}
              onChange={(e) => setAmountInr(e.target.value)}
            />
          </div>
          <div>
            <Label>Governance Status</Label>
            <Select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as FinanceRecord['status'])
              }
            >
              <option value="Draft">Draft</option>
              <option value="Approved">Approved</option>
              <option value="Locked">Locked</option>
            </Select>
          </div>
        </div>
        <div>
          <Label>Title</Label>
          <Input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Q3 3-Month Remote Research Cohort Standard Fee Schedule"
          />
        </div>
        <div>
          <Label>Terms / Notes</Label>
          <Textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <Button type="submit">Save Finance Record</Button>
      </form>

      {records.length === 0 ? (
        <EmptyState
          kicker="Finance Registry"
          title="No fee schedules or stipend declarations logged yet"
          description="Use the form above to formalize cohort fee schedules, waivers, and stipend declarations."
        />
      ) : (
        <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
          {records.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs"
            >
              <div>
                <p className="font-mono text-[#9A7426]">
                  {r.recordType} · {r.status} · {r.amountLabel} ({r.currency})
                </p>
                <p className="mt-1 text-sm font-medium text-[#061129]">{r.title}</p>
                {r.policyNote && <p className="mt-1 text-[#475569]">{r.policyNote}</p>}
              </div>
              <span className="font-mono text-[#64748B]">
                {new Date(r.createdAt).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ComplaintsAndDisputesAdminView({
  complaints,
  disputedContributions,
  supportTickets,
  inquiries,
  staffFetch,
  onRefresh,
  onNotify,
}: {
  complaints: ComplaintDisputeRecord[];
  disputedContributions: CreditContributionRecord[];
  supportTickets: SupportTicket[];
  inquiries: ContactInquiry[];
  staffFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  return (
    <div className="space-y-10">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#B91C1C]">
          Dispute Resolution · Authorship Mediation · Support &amp; Public Inquiries
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Complaints and Disputes
        </h1>
      </div>

      {/* 1. Formal Complaints */}
      <section className="space-y-4">
        <h2 className="font-editorial text-xl font-medium text-[#061129]">
          Formal Complaints &amp; Conduct Cases ({complaints.length})
        </h2>
        {complaints.length === 0 ? (
          <p className="text-sm text-[#64748B]">No formal complaints filed.</p>
        ) : (
          <div className="space-y-4">
            {complaints.map((c) => (
              <article
                key={c.id}
                className="border border-[#E5DFD0] bg-white p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[#9A7426]">
                    Case #{c.id} · {c.category} · {c.status}
                  </p>
                  <span className="font-mono text-[#64748B]">
                    {c.reporterName} ({c.reporterEmail})
                  </span>
                </div>
                <p className="text-sm font-medium text-[#061129]">{c.subject}</p>
                <p className="text-[#475569]">{c.details}</p>
                <div className="flex flex-wrap gap-2 border-t border-[#ECE7DA] pt-3">
                  <Input
                    className="max-w-md text-xs"
                    placeholder="Documented resolution notes..."
                    value={notesMap[`comp-${c.id}`] ?? c.resolutionNotes ?? ''}
                    onChange={(e) =>
                      setNotesMap((p) => ({
                        ...p,
                        [`comp-${c.id}`]: e.target.value,
                      }))
                    }
                  />
                  {(['Under Investigation', 'Mediation', 'Resolved', 'Dismissed'] as const).map(
                    (st) => (
                      <Button
                        key={st}
                        size="sm"
                        variant={st === 'Resolved' ? 'primary' : 'outline'}
                        onClick={async () => {
                          const res = await staffFetch(
                            `/api/admin/complaints/${c.id}`,
                            {
                              method: 'PATCH',
                              body: JSON.stringify({
                                status: st,
                                resolutionNotes:
                                  notesMap[`comp-${c.id}`] || c.resolutionNotes || null,
                              }),
                            },
                          );
                          if (res.ok) {
                            onNotify(`Complaint #${c.id} marked ${st}.`);
                            await onRefresh();
                          }
                        }}
                      >
                        {st}
                      </Button>
                    ),
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 2. Disputed CRediT Authorship Entries */}
      <section className="space-y-4">
        <h2 className="font-editorial text-xl font-medium text-[#061129]">
          Disputed CRediT Authorship Records ({disputedContributions.length})
        </h2>
        {disputedContributions.length === 0 ? (
          <p className="text-sm text-[#64748B]">No open CRediT disputes.</p>
        ) : (
          <div className="space-y-3">
            {disputedContributions.map((d) => (
              <article
                key={d.id}
                className="border border-[#FECACA] bg-white p-5 space-y-3 text-xs"
              >
                <p className="font-mono text-[#B91C1C]">
                  Dispute #{d.id} · {d.contributorName} · {d.creditRoles.join(', ')}
                </p>
                <p className="text-[#334155]">{d.disputeReason}</p>
                <div className="flex flex-wrap gap-2">
                  <Input
                    className="max-w-md text-xs"
                    placeholder="Formal mediation resolution (min 10 chars)"
                    value={notesMap[`cd-${d.id}`] || ''}
                    onChange={(e) =>
                      setNotesMap((p) => ({
                        ...p,
                        [`cd-${d.id}`]: e.target.value,
                      }))
                    }
                  />
                  <Button
                    size="sm"
                    onClick={async () => {
                      const res = await staffFetch(`/api/credit-ledger/${d.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({
                          action: 'resolve_dispute',
                          disputeResolutionNote: notesMap[`cd-${d.id}`] || '',
                        }),
                      });
                      if (res.ok) {
                        onNotify('CRediT dispute resolved.');
                        await onRefresh();
                      }
                    }}
                  >
                    Resolve Dispute
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 3. Support Tickets & Contact Inquiries */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-editorial text-lg font-medium text-[#061129]">
            Portal Support Tickets ({supportTickets.length})
          </h2>
          {supportTickets.length === 0 ? (
            <p className="text-xs text-[#64748B]">No support tickets.</p>
          ) : (
            <div className="space-y-3">
              {supportTickets.map((t) => (
                <div
                  key={t.id}
                  className="border border-[#E5DFD0] bg-white p-4 space-y-2 text-xs"
                >
                  <p className="font-mono text-[#1D4F91]">
                    {t.category} · {t.status} · {t.userName}
                  </p>
                  <p className="font-medium text-[#061129]">{t.subject}</p>
                  <p className="text-[#475569]">{t.message}</p>
                  <div className="flex gap-2 pt-1">
                    <Input
                      className="text-xs"
                      placeholder="Reply to user..."
                      value={notesMap[`sup-${t.id}`] ?? t.adminReply ?? ''}
                      onChange={(e) =>
                        setNotesMap((p) => ({
                          ...p,
                          [`sup-${t.id}`]: e.target.value,
                        }))
                      }
                    />
                    <Button
                      size="sm"
                      onClick={async () => {
                        const res = await staffFetch(`/api/admin/support/${t.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({
                            status: 'Resolved',
                            adminReply: notesMap[`sup-${t.id}`] || 'Resolved by administration.',
                          }),
                        });
                        if (res.ok) {
                          onNotify('Support ticket resolved.');
                          await onRefresh();
                        }
                      }}
                    >
                      Resolve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="font-editorial text-lg font-medium text-[#061129]">
            Public Contact Inquiries ({inquiries.length})
          </h2>
          {inquiries.length === 0 ? (
            <p className="text-xs text-[#64748B]">No public contact inquiries.</p>
          ) : (
            <div className="space-y-3">
              {inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="border border-[#E5DFD0] bg-white p-4 space-y-2 text-xs"
                >
                  <p className="font-mono text-[#9A7426]">
                    {inq.category} · {inq.status}
                  </p>
                  <p className="font-medium text-[#061129]">
                    {inq.name} ({inq.email})
                  </p>
                  <p className="text-[#475569]">{inq.message}</p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        const res = await staffFetch(
                          `/api/admin/inquiries/${inq.id}`,
                          {
                            method: 'PATCH',
                            body: JSON.stringify({ status: 'Reviewed' }),
                          },
                        );
                        if (res.ok) await onRefresh();
                      }}
                    >
                      Mark Reviewed
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function ResearchEthicsAdminView({
  reviews,
  projects,
  staffFetch,
  onRefresh,
  onNotify,
}: {
  reviews: EthicsReviewRecord[];
  projects: ResearchProject[];
  staffFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [projectId, setProjectId] = useState('');
  const [protocolTitle, setProtocolTitle] = useState('');
  const [confidentialityTier, setConfidentialityTier] =
    useState<EthicsReviewRecord['confidentialityTier']>('Internal');
  const [humanSubjectsInvolved, setHumanSubjectsInvolved] = useState(false);
  const [dataProtectionVerified, setDataProtectionVerified] = useState(true);
  const [reviewerNotes, setReviewerNotes] = useState('');

  const handleLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId) {
      onNotify('Select a research project for ethics clearance.');
      return;
    }
    const res = await staffFetch('/api/admin/ethics', {
      method: 'POST',
      body: JSON.stringify({
        projectId: Number(projectId),
        confidentialityTier,
        humanSubjectsCleared: humanSubjectsInvolved,
        dataProtectionCompliant: dataProtectionVerified,
        reviewStatus: 'Approved',
        ethicsOfficerNotes:
          [protocolTitle, reviewerNotes].filter(Boolean).join(' — ') || null,
      }),
    });
    if (res.ok) {
      setProtocolTitle('');
      setReviewerNotes('');
      onNotify('Research ethics review logged.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#9A7426]">
          Institutional Review Board Controls · Confidentiality &amp; Data Protection
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Research Ethics Governance
        </h1>
      </div>

      <form
        onSubmit={handleLog}
        className="space-y-4 border border-[#E5DFD0] bg-white p-6"
      >
        <h2 className="font-editorial text-lg font-medium text-[#061129]">
          Record Ethics &amp; Confidentiality Clearance
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <Label>Linked Project (Optional)</Label>
            <Select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">Platform-Wide Protocol</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Confidentiality Tier</Label>
            <Select
              value={confidentialityTier}
              onChange={(e) =>
                setConfidentialityTier(
                  e.target.value as EthicsReviewRecord['confidentialityTier'],
                )
              }
            >
              <option value="Public">Public</option>
              <option value="Internal">Internal</option>
              <option value="Confidential">Confidential</option>
              <option value="Restricted">Restricted</option>
            </Select>
          </div>
          <div className="flex flex-col justify-end gap-1.5 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={humanSubjectsInvolved}
                onChange={(e) => setHumanSubjectsInvolved(e.target.checked)}
              />
              Human Subjects Involved
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={dataProtectionVerified}
                onChange={(e) => setDataProtectionVerified(e.target.checked)}
              />
              Data Protection Verified
            </label>
          </div>
        </div>
        <div>
          <Label>Protocol Title</Label>
          <Input
            required
            value={protocolTitle}
            onChange={(e) => setProtocolTitle(e.target.value)}
            placeholder="e.g. AFPI Mathematical Dataset Ethics & De-Identification Audit"
          />
        </div>
        <div>
          <Label>Ethics Review Notes</Label>
          <Textarea
            rows={2}
            value={reviewerNotes}
            onChange={(e) => setReviewerNotes(e.target.value)}
          />
        </div>
        <Button type="submit">Log Ethics Review</Button>
      </form>

      {reviews.length === 0 ? (
        <EmptyState
          kicker="Research Ethics"
          title="No ethics protocols logged yet"
          description="Log project ethics reviews, confidentiality tiers, and compliance clearances above."
        />
      ) : (
        <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs"
            >
              <div>
                <p className="font-mono text-[#9A7426]">
                  {r.projectTitle || `Project #${r.projectId}`} · Tier: {r.confidentialityTier} · Status:{' '}
                  {r.reviewStatus}
                </p>
                <p className="mt-1 text-xs font-mono text-[#64748B]">
                  Data Protection: {r.dataProtectionCompliant ? 'Verified' : 'Pending'} · Human Subjects Cleared:{' '}
                  {r.humanSubjectsCleared ? 'Yes' : 'Not Cleared'}
                </p>
                {r.ethicsOfficerNotes && (
                  <p className="mt-1 text-[#475569]">{r.ethicsOfficerNotes}</p>
                )}
              </div>
              <Select
                value={r.reviewStatus}
                onChange={async (e) => {
                  const res = await staffFetch(`/api/admin/ethics/${r.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ reviewStatus: e.target.value }),
                  });
                  if (res.ok) {
                    onNotify('Ethics review status updated.');
                    await onRefresh();
                  }
                }}
                className="h-8 max-w-[180px] text-xs"
              >
                <option value="Pending Review">Pending Review</option>
                <option value="Approved">Approved</option>
                <option value="Conditions Required">Conditions Required</option>
                <option value="Rejected">Rejected</option>
              </Select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AnalyticsAndNotificationsView({
  mode,
  analytics,
  usersList,
  staffFetch,
  onNotify,
}: {
  mode: 'analytics' | 'notifications';
  analytics: PlatformAnalytics | null;
  usersList: UserProfile[];
  staffFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onNotify: (msg: string) => void;
}) {
  const [audience, setAudience] = useState<'all' | 'intern' | 'researcher' | 'single'>('all');
  const [targetUserId, setTargetUserId] = useState('');
  const [category, setCategory] = useState('Platform Announcement');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  if (mode === 'analytics') {
    if (!analytics) {
      return (
        <EmptyState
          kicker="Analytics"
          title="Computing live database analytics..."
          description="Aggregating project tracks, research stages, and programme participation."
        />
      );
    }
    return (
      <div className="space-y-8">
        <div className="border-b border-[#E5DFD0] pb-4">
          <h1 className="font-editorial text-2xl font-medium text-[#061129]">
            Platform Research Analytics
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Live database metrics computed directly from PostgreSQL without synthetic padding.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="border border-[#E5DFD0] bg-white p-6">
            <h2 className="font-editorial text-lg font-medium text-[#061129]">
              Projects by Scientific Domain
            </h2>
            <div className="mt-6 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.byDomain} margin={{ top: 8, right: 8, left: -16, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DA" />
                  <XAxis dataKey="domain" tick={{ fontSize: 11, fill: '#475569' }} interval={0} angle={-20} textAnchor="end" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0B1F4B" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-[#E5DFD0] bg-white p-6">
            <h2 className="font-editorial text-lg font-medium text-[#061129]">
              Projects Across 7 Research Stages
            </h2>
            <div className="mt-6 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.byStage} margin={{ top: 8, right: 8, left: -16, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DA" />
                  <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#475569' }} interval={0} angle={-22} textAnchor="end" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1D4F91" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await staffFetch('/api/admin/notifications/broadcast', {
      method: 'POST',
      body: JSON.stringify({
        targetAudience: audience,
        targetUserId: audience === 'single' && targetUserId ? Number(targetUserId) : undefined,
        category,
        title,
        message,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setTitle('');
      setMessage('');
      onNotify(`Notification dispatched to ${data.sentCount} portal recipient(s).`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5DFD0] pb-4">
        <h1 className="font-editorial text-2xl font-medium text-[#061129]">
          Portal Notifications Broadcast
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Deliver official cohort updates, session notices, and governance alerts directly to Intern &amp; Researcher portals.
        </p>
      </div>

      <form
        onSubmit={handleDispatch}
        className="space-y-4 border border-[#E5DFD0] bg-white p-6 max-w-2xl"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Target Audience</Label>
            <Select
              value={audience}
              onChange={(e) =>
                setAudience(e.target.value as 'all' | 'intern' | 'researcher' | 'single')
              }
            >
              <option value="all">All Interns &amp; Researchers</option>
              <option value="intern">All Interns</option>
              <option value="researcher">All Researchers</option>
              <option value="single">Specific User</option>
            </Select>
          </div>
          <div>
            <Label>Category</Label>
            <Input
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
        </div>
        {audience === 'single' && (
          <div>
            <Label>Select Recipient</Label>
            <Select
              required
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
            >
              <option value="">Choose account...</option>
              {usersList
                .filter((u) => u.role !== 'admin')
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} ({u.email})
                  </option>
                ))}
            </Select>
          </div>
        )}
        <div>
          <Label>Notification Title</Label>
          <Input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Friday 7:00 PM IST Research Review Reminder"
          />
        </div>
        <div>
          <Label>Message</Label>
          <Textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>
        <Button type="submit">
          <Send className="h-4 w-4 mr-1.5" />
          Dispatch Portal Notification
        </Button>
      </form>
    </div>
  );
}

export function SecurityAndSettingsView({
  mode,
  sessions,
  auditLogs,
  chainIntact,
  remainingRecoveryCodes,
  policy,
  privacyRequests,
  protectedDocs,
  staffFetch,
  onRefresh,
  onNotify,
  onForceLogout,
}: {
  mode: 'security-audit' | 'platform-settings';
  sessions: StaffSessionInfo[];
  auditLogs: AuditLogEntry[];
  chainIntact: boolean;
  remainingRecoveryCodes: number | null;
  policy: PlatformPolicyConfig | null;
  privacyRequests: PrivacyRequestRecord[];
  protectedDocs: ProtectedDocumentRecord[];
  staffFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onForceLogout: () => void;
}) {
  const [severityFilter, setSeverityFilter] = useState('All');
  const [auditSearch, setAuditSearch] = useState('');

  // Editable policy state
  const [admissionCriteria, setAdmissionCriteria] = useState(
    policy?.admissionCriteria || '',
  );
  const [defaultFee3mInr, setDefaultFee3mInr] = useState(
    policy?.defaultFee3m ?? 'Pending Final Approval',
  );
  const [defaultFee6mInr, setDefaultFee6mInr] = useState(
    policy?.defaultFee6m ?? 'Pending Final Approval',
  );
  const [paymentRequired, setPaymentRequired] = useState(
    Boolean(policy?.paymentRequired),
  );
  const [pricingApprovedByAdmin, setPricingApprovedByAdmin] = useState(
    Boolean(policy?.pricingApprovedByAdmin),
  );
  const [paymentProviderConfigured, setPaymentProviderConfigured] = useState(
    Boolean(policy?.paymentProviderConfigured),
  );
  const [paymentProviderName, setPaymentProviderName] = useState(
    policy?.paymentProviderName || '',
  );
  const [livePaymentsEnabled, setLivePaymentsEnabled] = useState(
    Boolean(policy?.livePaymentsEnabled),
  );
  const [refundPolicy, setRefundPolicy] = useState(policy?.refundPolicy || '');
  const [stipendDeclarationPolicy, setStipendDeclarationPolicy] = useState(
    policy?.stipendDeclarationPolicy || '',
  );
  const [completionCriteria, setCompletionCriteria] = useState(
    policy?.completionCriteriaNotes || '',
  );
  const [dataRetentionDays, setDataRetentionDays] = useState(
    String(policy?.dataRetentionDays ?? 730),
  );
  const [sessionMaxHours, setSessionMaxHours] = useState(
    String(policy?.sessionMaxHours ?? 8),
  );
  const [reauthWindowMinutes, setReauthWindowMinutes] = useState(
    String(policy?.reauthWindowMinutes ?? 10),
  );

  if (mode === 'security-audit') {
    const filteredLogs = auditLogs.filter((l) => {
      if (severityFilter !== 'All' && l.severity !== severityFilter) return false;
      if (auditSearch.trim()) {
        const hay = `${l.action} ${l.actorEmail ?? ''} ${l.targetType ?? ''} ${JSON.stringify(l.metadata ?? {})}`.toLowerCase();
        return hay.includes(auditSearch.toLowerCase());
      }
      return true;
    });

    return (
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD0] pb-4">
          <div>
            <p className="font-mono text-xs text-[#1D4F91]">
              Active Staff Sessions · MFA Recovery Status · Append-Only Hash-Chained Audit Log
            </p>
            <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
              Security and Audit Logs
            </h1>
          </div>
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            <span
              className={`border px-3 py-1 ${
                chainIntact
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                  : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
              }`}
            >
              {chainIntact ? '✓ Audit Hash Chain Verified' : '⚠ Audit Chain Alert'}
            </span>
            {remainingRecoveryCodes !== null && (
              <span className="border border-[#E5DFD0] bg-white px-3 py-1 text-[#061129]">
                Unused Recovery Codes: {remainingRecoveryCodes}/10
              </span>
            )}
          </div>
        </div>

        {/* Active Sessions */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-editorial text-xl font-medium text-[#061129]">
              Staff MFA Sessions ({sessions.length})
            </h2>
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                const res = await staffFetch('/api/staff-auth/revoke-all', {
                  method: 'POST',
                });
                if (res.ok) {
                  onForceLogout();
                }
              }}
            >
              <ShieldAlert className="h-3.5 w-3.5 mr-1.5" />
              Revoke All Sessions (Fresh Re-Auth)
            </Button>
          </div>
          <div className="overflow-x-auto border border-[#E5DFD0] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5DFD0] bg-[#FAF8F2] font-mono text-[#475569]">
                <tr>
                  <th className="px-4 py-2.5">Session</th>
                  <th className="px-4 py-2.5">IP &amp; Client</th>
                  <th className="px-4 py-2.5">Expires</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7DA]">
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2.5 font-mono">
                      #{s.id} {s.isCurrent ? '(Current)' : ''}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-mono">{s.ipAddress || 'unknown'}</p>
                      <p className="truncate max-w-xs text-[#64748B]">
                        {s.userAgent}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 font-mono">
                      {new Date(s.expiresAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-mono">
                      {s.revokedAt ? 'Revoked' : 'Active (MFA Verified)'}
                    </td>
                    <td className="px-4 py-2.5">
                      {!s.revokedAt && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            const res = await staffFetch(
                              `/api/staff-auth/sessions/${s.id}/revoke`,
                              { method: 'POST' },
                            );
                            if (res.ok) {
                              if (s.isCurrent) {
                                onForceLogout();
                              } else {
                                onNotify(`Session #${s.id} revoked.`);
                                await onRefresh();
                              }
                            }
                          }}
                        >
                          Revoke
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Append-Only Audit Logs */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-editorial text-xl font-medium text-[#061129]">
              Append-Only Security &amp; Governance Audit Log ({filteredLogs.length})
            </h2>
            <div className="flex gap-2">
              <Input
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter actions, actors..."
                className="h-8 max-w-[200px] text-xs"
              />
              <Select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="h-8 max-w-[130px] text-xs"
              >
                <option value="All">All Severity</option>
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="critical">Critical</option>
              </Select>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#E5DFD0] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5DFD0] bg-[#FAF8F2] font-mono text-[#475569]">
                <tr>
                  <th className="px-3 py-2.5">Timestamp</th>
                  <th className="px-3 py-2.5">Severity</th>
                  <th className="px-3 py-2.5">Action</th>
                  <th className="px-3 py-2.5">Actor</th>
                  <th className="px-3 py-2.5">Target / Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7DA]">
                {filteredLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2.5 font-mono whitespace-nowrap">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 font-mono">
                      <span
                        className={
                          l.severity === 'critical'
                            ? 'text-[#B91C1C] font-medium'
                            : l.severity === 'warning'
                              ? 'text-[#B45309]'
                              : 'text-[#1D4F91]'
                        }
                      >
                        {l.severity}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[#061129]">
                      {l.action}
                    </td>
                    <td className="px-3 py-2.5">
                      {l.actorEmail || 'system'} ({l.ipAddress || 'n/a'})
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[10px] text-[#64748B]">
                      {l.targetType ? `${l.targetType}#${l.targetId}` : '—'} ·{' '}
                      {l.entryHash.slice(0, 12)}…
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  // PLATFORM SETTINGS VIEW
  const handleSavePolicies = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await staffFetch('/api/admin/policies', {
      method: 'PUT',
      body: JSON.stringify({
        admissionCriteria,
        defaultFee3m: defaultFee3mInr || 'Pending Final Approval',
        defaultFee6m: defaultFee6mInr || 'Pending Final Approval',
        paymentRequired,
        pricingApprovedByAdmin,
        paymentProviderConfigured,
        paymentProviderName: paymentProviderName || 'Not Configured',
        livePaymentsEnabled,
        refundPolicy,
        stipendDeclarationPolicy,
        completionCriteriaNotes: completionCriteria,
        dataRetentionDays: Number(dataRetentionDays) || 730,
        sessionMaxHours: Number(sessionMaxHours) || 8,
        reauthWindowMinutes: Number(reauthWindowMinutes) || 10,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Could not update platform policies.');
      return;
    }
    onNotify('Platform governance, security, and payment policies saved.');
    await onRefresh();
  };

  const handleDownloadProtectedDoc = async (docId: number) => {
    const res = await staffFetch(`/api/files/${docId}/sign`, { method: 'POST' });
    const data = await res.json();
    if (res.ok && data.url) {
      const a = document.createElement('a');
      a.href = data.url;
      a.download = '';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };

  return (
    <div className="space-y-10">
      <div className="border-b border-[#E5DFD0] pb-4">
        <p className="font-mono text-xs text-[#1D4F91]">
          Fresh MFA Re-Authentication Required for Policy &amp; Privacy Modifications
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
          Platform Settings, Policies &amp; Data Governance
        </h1>
      </div>

      <form
        onSubmit={handleSavePolicies}
        className="space-y-6 border border-[#E5DFD0] bg-white p-6"
      >
        <h2 className="font-editorial text-xl font-medium text-[#061129]">
          Admissions, Payment Lock, Retention &amp; Session Policies
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Admission Criteria</Label>
            <Textarea
              rows={3}
              value={admissionCriteria}
              onChange={(e) => setAdmissionCriteria(e.target.value)}
            />
          </div>
          <div>
            <Label>Completion Criteria</Label>
            <Textarea
              rows={3}
              value={completionCriteria}
              onChange={(e) => setCompletionCriteria(e.target.value)}
            />
          </div>
          <div>
            <Label>Refund Policy</Label>
            <Textarea
              rows={2}
              value={refundPolicy}
              onChange={(e) => setRefundPolicy(e.target.value)}
            />
          </div>
          <div>
            <Label>Stipend Declaration Policy</Label>
            <Textarea
              rows={2}
              value={stipendDeclarationPolicy}
              onChange={(e) => setStipendDeclarationPolicy(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <Label>3-Month Fee Policy</Label>
            <Input
              value={defaultFee3mInr}
              onChange={(e) => setDefaultFee3mInr(e.target.value)}
            />
          </div>
          <div>
            <Label>6-Month Fee Policy</Label>
            <Input
              value={defaultFee6mInr}
              onChange={(e) => setDefaultFee6mInr(e.target.value)}
            />
          </div>
          <div>
            <Label>Retention (Days)</Label>
            <Input
              type="number"
              min={30}
              max={3650}
              value={dataRetentionDays}
              onChange={(e) => setDataRetentionDays(e.target.value)}
            />
          </div>
          <div>
            <Label>Staff Session (Hours)</Label>
            <Input
              type="number"
              min={1}
              max={24}
              value={sessionMaxHours}
              onChange={(e) => setSessionMaxHours(e.target.value)}
            />
          </div>
          <div>
            <Label>Fresh Re-Auth (Min)</Label>
            <Input
              type="number"
              min={2}
              max={60}
              value={reauthWindowMinutes}
              onChange={(e) => setReauthWindowMinutes(e.target.value)}
            />
          </div>
        </div>

        <div className="border border-[#FDE68A] bg-[#FFFBEB] p-4 space-y-3 text-xs">
          <p className="font-mono font-medium text-[#92400E]">
            Live Payment Collection Dual-Prerequisite Lock
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={paymentRequired}
                onChange={(e) => setPaymentRequired(e.target.checked)}
              />
              Payment Required for Enrollment
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pricingApprovedByAdmin}
                onChange={(e) => {
                  setPricingApprovedByAdmin(e.target.checked);
                  if (!e.target.checked) setLivePaymentsEnabled(false);
                }}
              />
              Pricing Explicitly Approved by Administrator
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={paymentProviderConfigured}
                onChange={(e) => {
                  setPaymentProviderConfigured(e.target.checked);
                  if (!e.target.checked) setLivePaymentsEnabled(false);
                }}
              />
              Payment Gateway Configured Server-Side
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
              <input
                type="checkbox"
                disabled={!pricingApprovedByAdmin || !paymentProviderConfigured}
                checked={livePaymentsEnabled}
                onChange={(e) => setLivePaymentsEnabled(e.target.checked)}
              />
              Enable Live Payment Collection
            </label>
          </div>
          <div className="max-w-xs">
            <Label>Payment Provider Name (Optional)</Label>
            <Input
              value={paymentProviderName}
              onChange={(e) => setPaymentProviderName(e.target.value)}
              placeholder="e.g. Razorpay / Stripe"
            />
          </div>
        </div>

        <Button type="submit">
          <ShieldCheck className="h-4 w-4 mr-1.5" />
          Save Platform Policies (Fresh Re-Auth)
        </Button>
      </form>

      {/* Privacy & Account Deletion Requests */}
      <section className="space-y-4">
        <h2 className="font-editorial text-xl font-medium text-[#061129]">
          User Privacy, Data Export &amp; Account Deletion Requests (
          {privacyRequests.length})
        </h2>
        {privacyRequests.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            No user privacy or account deletion requests recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
            {privacyRequests.map((pr) => (
              <div
                key={pr.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 text-xs"
              >
                <div>
                  <p className="font-mono text-[#9A7426]">
                    {pr.requestType} · {pr.status} · {pr.userEmail}
                  </p>
                  <p className="mt-1 text-[#475569]">
                    {pr.reason || 'Self-service request'}
                  </p>
                </div>
                {pr.status === 'Pending' && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={async () => {
                        const res = await staffFetch(
                          `/api/admin/privacy-requests/${pr.id}`,
                          {
                            method: 'PATCH',
                            body: JSON.stringify({
                              status: 'Completed',
                              adminNotes: 'Processed under platform retention policy.',
                            }),
                          },
                        );
                        if (res.ok) {
                          onNotify('Privacy / deletion request completed.');
                          await onRefresh();
                        }
                      }}
                    >
                      Approve &amp; Process
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        const res = await staffFetch(
                          `/api/admin/privacy-requests/${pr.id}`,
                          {
                            method: 'PATCH',
                            body: JSON.stringify({ status: 'Rejected' }),
                          },
                        );
                        if (res.ok) {
                          onNotify('Request marked rejected.');
                          await onRefresh();
                        }
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Protected Documents Storage Inspector */}
      <section className="space-y-4">
        <h2 className="font-editorial text-xl font-medium text-[#061129]">
          Protected Server Storage Vault ({protectedDocs.length} files)
        </h2>
        {protectedDocs.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            No protected CVs, affiliation proofs, or manuscripts uploaded yet.
          </p>
        ) : (
          <div className="divide-y divide-[#E5DFD0] border border-[#E5DFD0] bg-white">
            {protectedDocs.map((d) => (
              <div
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
              >
                <div>
                  <p className="font-medium text-[#061129]">{d.originalName}</p>
                  <p className="font-mono text-[#64748B]">
                    {d.confidentialityLevel} · {d.mimeType} · {(d.sizeBytes / 1024).toFixed(1)} KB
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleDownloadProtectedDoc(d.id)}
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                  Generate 120s Signed Download
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

void AlertTriangle;
void CheckCircle2;
