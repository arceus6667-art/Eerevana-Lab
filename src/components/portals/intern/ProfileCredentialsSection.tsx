import React, { useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  Copy,
  ExternalLink,
  HelpCircle,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Button,
  EmptyState,
  Input,
  Label,
  Select,
  Textarea,
} from '../../ui/Primitives.tsx';
import { AppLink } from '../../../context/RouterContext.tsx';
import { authFetch } from '../../../lib/firebase.ts';
import { PrivacyAndProtectedVaultPanel } from '../PrivacyAndProtectedVaultPanel.tsx';
import type {
  CredentialRecord,
  CreditContributionRecord,
  InternContribution,
  PortalNotification,
  PublicationOrBook,
  ResearchJournalEntry,
  SupportTicket,
  UserProfile,
} from '../../../types/research.ts';

const ACADEMIC_IDENTITY_PLATFORMS = [
  {
    key: 'orcidUrl' as const,
    label: 'ORCID',
    placeholder: 'https://orcid.org/0000-0000-0000-0000',
    registerUrl: 'https://orcid.org/register',
    guidance: 'Persistent digital identifier for researchers and manuscript attribution.',
  },
  {
    key: 'zenodoUrl' as const,
    label: 'Zenodo',
    placeholder: 'https://zenodo.org/...',
    registerUrl: 'https://zenodo.org/signup',
    guidance: 'Open-access CERN repository for datasets, software, and preprints with real DOIs.',
  },
  {
    key: 'researchGateUrl' as const,
    label: 'ResearchGate',
    placeholder: 'https://www.researchgate.net/profile/...',
    registerUrl: 'https://www.researchgate.net/signup',
    guidance: 'Academic network for sharing verified publications and methodological Q&A.',
  },
  {
    key: 'academiaUrl' as const,
    label: 'Academia.edu',
    placeholder: 'https://independent.academia.edu/...',
    registerUrl: 'https://www.academia.edu/signup',
    guidance: 'Scholarly profile directory for independent and institutional papers.',
  },
  {
    key: 'googleScholarUrl' as const,
    label: 'Google Scholar',
    placeholder: 'https://scholar.google.com/citations?user=...',
    registerUrl: 'https://scholar.google.com/',
    guidance: 'Citation index profile for published peer-reviewed articles and monographs.',
  },
  {
    key: 'githubUrl' as const,
    label: 'GitHub',
    placeholder: 'https://github.com/username',
    registerUrl: 'https://github.com/signup',
    guidance: 'Reproducible code repositories, benchmarks, and experiment scripts.',
  },
  {
    key: 'linkedinUrl' as const,
    label: 'LinkedIn',
    placeholder: 'https://www.linkedin.com/in/username',
    registerUrl: 'https://www.linkedin.com/signup',
    guidance: 'Professional academic and research career verification profile.',
  },
];

export function ContributionsView({
  contributions,
  creditRecords = [],
  onRefresh,
  onNotify,
}: {
  contributions: InternContribution[];
  creditRecords?: CreditContributionRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [contributionType, setContributionType] = useState('Research Milestone');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [artifactUrl, setArtifactUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [disputeId, setDisputeId] = useState<number | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  const handleCreditAction = async (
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
    setDisputeId(null);
    setDisputeReason('');
    onNotify(successMsg);
    await onRefresh();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/intern/contributions', {
        method: 'POST',
        body: JSON.stringify({
          contributionType,
          title,
          description,
          artifactUrl: artifactUrl || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not log contribution.');
      setTitle('');
      setDescription('');
      setArtifactUrl('');
      onNotify('Research contribution logged for mentor verification.');
      await onRefresh();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to log contribution.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-4">
        <p className="font-mono text-xs text-[#5B4B8A]">
          Auditable Research Record
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
          Contributions & Approved Milestones
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Log completed milestones, literature matrices, code implementations,
          or manuscript sections. Mentor-approved contributions inform final
          certificates and recommendation letters.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleCreate(e)}
        className="space-y-4 border border-[#E2DFD7] bg-white p-6"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="contrib-type">Contribution Type</Label>
            <Select
              id="contrib-type"
              value={contributionType}
              onChange={(e) => setContributionType(e.target.value)}
            >
              <option value="Research Milestone">Research Milestone</option>
              <option value="Literature Synthesis">Literature Synthesis</option>
              <option value="Experiment / Code">Experiment / Code</option>
              <option value="Dataset Curation">Dataset Curation</option>
              <option value="Manuscript Section">Manuscript Section</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="contrib-url">Artifact Link (Optional)</Label>
            <Input
              id="contrib-url"
              type="url"
              value={artifactUrl}
              onChange={(e) => setArtifactUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="contrib-title">Contribution Title</Label>
            <Input
              id="contrib-title"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Completed 24-paper systematic review matrix on forensic provenance"
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="contrib-desc">Evidence & Summary</Label>
            <Textarea
              id="contrib-desc"
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
        <Button type="submit" disabled={saving}>
          <Plus className="h-4 w-4" />
          {saving ? 'Logging...' : 'Log Contribution'}
        </Button>
      </form>

      {contributions.length === 0 ? (
        <EmptyState
          kicker="No Contributions Logged"
          title="Your contribution ledger is currently empty"
          description="Record verifiable milestones above for mentor review and approval."
        />
      ) : (
        <div className="divide-y divide-[#E2DFD7] border border-[#E2DFD7] bg-white">
          {contributions.map((c) => (
            <article key={c.id} className="p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs text-[#5B4B8A]">
                  {c.contributionType} ·{' '}
                  {new Date(c.createdAt).toLocaleDateString()}
                </p>
                <span
                  className={`font-mono text-xs font-medium ${
                    c.status === 'Approved'
                      ? 'text-[#15803D]'
                      : 'text-[#64748B]'
                  }`}
                >
                  {c.status === 'Approved'
                    ? 'Mentor Approved'
                    : 'Logged · Pending Approval'}
                </span>
              </div>
              <h3 className="font-editorial text-lg font-medium text-[#060B18]">
                {c.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#475569]">
                {c.description}
              </p>
              {c.artifactUrl && (
                <a
                  href={c.artifactUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0891B2] underline"
                >
                  View Evidence Artifact
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </article>
          ))}
        </div>
      )}

      {/* CRediT Dual-Acknowledgment Authorship Ledger */}
      {creditRecords.length > 0 && (
        <div className="space-y-4 border-t border-[#E2DFD7] pt-6">
          <div>
            <p className="font-mono text-xs text-[#0891B2]">
              CRediT Authorship & Dual Acknowledgment Ledger
            </p>
            <h2 className="mt-1 font-editorial text-xl font-medium text-[#060B18]">
              Verified CRediT Contribution Records ({creditRecords.length})
            </h2>
          </div>
          <div className="space-y-4">
            {creditRecords.map((rec) => (
              <article
                key={rec.id}
                className="border border-[#E2DFD7] bg-white p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[#5B4B8A]">
                      {rec.projectTitle || `Project #${rec.projectId}`} ·{' '}
                      {rec.creditRoles.join(' · ')}
                    </p>
                    <p className="mt-1 text-sm text-[#060B18]">
                      {rec.contributionSummary}
                    </p>
                  </div>
                  <span className="font-mono font-medium text-[#0891B2]">
                    {rec.authorshipAgreementStatus}
                  </span>
                </div>
                {rec.authorshipOrderNote && (
                  <p className="text-[#475569]">
                    <strong>Authorship Agreement:</strong>{' '}
                    {rec.authorshipOrderNote}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 border-t border-[#ECE9E1] pt-3">
                  {!rec.internAcknowledged ? (
                    <Button
                      size="sm"
                      onClick={() =>
                        void handleCreditAction(
                          rec.id,
                          { action: 'acknowledge_intern' },
                          'CRediT contribution acknowledged and authorship agreement updated.',
                        )
                      }
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Acknowledge & Agree
                    </Button>
                  ) : (
                    <span className="font-mono text-[#15803D]">
                      Acknowledged by You
                    </span>
                  )}
                  {rec.disputeStatus === 'None' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setDisputeId(rec.id);
                        setDisputeReason('');
                      }}
                    >
                      Raise Documented Dispute
                    </Button>
                  )}
                </div>

                {rec.disputeStatus !== 'None' && (
                  <p className="text-[#991B1B]">
                    <strong>Dispute ({rec.disputeStatus}):</strong>{' '}
                    {rec.disputeReason}
                    {rec.disputeResolutionNote
                      ? ` — Resolution: ${rec.disputeResolutionNote}`
                      : ''}
                  </p>
                )}

                {disputeId === rec.id && (
                  <div className="border border-[#0C1427] bg-[#FAF9F6] p-3 space-y-2">
                    <Textarea
                      rows={2}
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      placeholder="Explain the specific CRediT role or authorship concern (minimum 10 characters)..."
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() =>
                          void handleCreditAction(
                            rec.id,
                            { action: 'open_dispute', disputeReason },
                            'Authorship dispute logged and escalated for mediation.',
                          )
                        }
                      >
                        Submit Dispute
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDisputeId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ResearchJournalView({
  entries,
  onRefresh,
  onNotify,
}: {
  entries: ResearchJournalEntry[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [entryDate, setEntryDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [title, setTitle] = useState('');
  const [reflections, setReflections] = useState('');
  const [blockers, setBlockers] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [mentorShared, setMentorShared] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/intern/journal', {
        method: 'POST',
        body: JSON.stringify({
          entryDate,
          title,
          reflections,
          blockers: blockers || null,
          nextSteps: nextSteps || null,
          mentorShared,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save entry.');
      setTitle('');
      setReflections('');
      setBlockers('');
      setNextSteps('');
      onNotify('Research journal entry saved.');
      await onRefresh();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to save journal entry.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-4">
        <p className="font-mono text-xs text-[#5B4B8A]">
          Chronological Scientific Log
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
          Research Journal
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Document methodological reflections, experimental blockers, and planned
          questions ahead of Friday and Sunday 7:00 PM IST reviews.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSave(e)}
        className="space-y-4 border border-[#E2DFD7] bg-white p-6"
      >
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <Label htmlFor="j-date">Entry Date</Label>
            <Input
              id="j-date"
              type="date"
              required
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="j-title">Journal Entry Title</Label>
            <Input
              id="j-title"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Baseline evaluation reflections & outlier analysis"
            />
          </div>
          <div className="md:col-span-3">
            <Label htmlFor="j-refl">Research Reflections</Label>
            <Textarea
              id="j-refl"
              required
              minLength={10}
              value={reflections}
              onChange={(e) => setReflections(e.target.value)}
            />
          </div>
          <div className="md:col-span-3 grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="j-block">Blockers / Open Questions</Label>
              <Input
                id="j-block"
                value={blockers}
                onChange={(e) => setBlockers(e.target.value)}
                placeholder="Topics to raise in mentor progress review"
              />
            </div>
            <div>
              <Label htmlFor="j-next">Planned Next Steps</Label>
              <Input
                id="j-next"
                value={nextSteps}
                onChange={(e) => setNextSteps(e.target.value)}
                placeholder="Immediate deliverables for next session"
              />
            </div>
          </div>
          <div className="md:col-span-3">
            <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={mentorShared}
                onChange={(e) => setMentorShared(e.target.checked)}
                className="h-4 w-4 accent-[#0C1427]"
              />
              Mark entry as ready for mentor discussion during weekly live
              review
            </label>
          </div>
        </div>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save Journal Entry'}
        </Button>
      </form>

      {entries.length === 0 ? (
        <EmptyState
          kicker="Journal Empty"
          title="No journal reflections recorded yet"
          description="Keep a dated log of your research decisions, experiments, and questions for your weekly mentor reviews."
        />
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <article
              key={entry.id}
              className="border border-[#E2DFD7] bg-white p-5 space-y-2.5"
            >
              <p className="font-mono text-xs text-[#0891B2]">
                {entry.entryDate}
                {entry.mentorShared ? ' · Flagged for Mentor Review' : ''}
              </p>
              <h3 className="font-editorial text-lg font-medium text-[#060B18]">
                {entry.title}
              </h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[#334155]">
                {entry.reflections}
              </p>
              {(entry.blockers || entry.nextSteps) && (
                <div className="grid gap-3 border-t border-[#ECE9E1] pt-3 text-xs md:grid-cols-2">
                  {entry.blockers && (
                    <p className="text-[#475569]">
                      <strong className="text-[#060B18]">Blockers:</strong>{' '}
                      {entry.blockers}
                    </p>
                  )}
                  {entry.nextSteps && (
                    <p className="text-[#475569]">
                      <strong className="text-[#060B18]">Next Steps:</strong>{' '}
                      {entry.nextSteps}
                    </p>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function PublicationsView({
  publications,
}: {
  publications: PublicationOrBook[];
}) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-4">
        <p className="font-mono text-xs text-[#5B4B8A]">
          Verified Editorial & Manuscript Catalog
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
          Publications & Book Tracks
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Eerevna Labs strictly displays real catalog records and never
          fabricates external DOIs, citations, or co-authorships. Verified
          manuscripts appear here once approved through editorial review.
        </p>
      </div>

      {publications.length === 0 ? (
        <EmptyState
          kicker="Publications Catalog"
          title="No verified publications listed yet"
          description="When Eerevna Labs manuscripts or collaborative books progress through editorial verification, they will appear here automatically."
          action={
            <AppLink to="/publications">
              <Button variant="outline">Open Public Publications Page</Button>
            </AppLink>
          }
        />
      ) : (
        <div className="space-y-4">
          {publications.map((pub) => (
            <article
              key={pub.id}
              className="border border-[#E2DFD7] bg-white p-5 space-y-2"
            >
              <p className="font-mono text-xs text-[#5B4B8A]">
                {pub.entryType} · {pub.domain} · {pub.stage} ·{' '}
                {pub.isVerified
                  ? 'Verified Record'
                  : pub.isDraft
                    ? 'Editorial Draft'
                    : 'In Progress'}
              </p>
              <h3 className="font-editorial text-xl font-medium text-[#060B18]">
                {pub.title}
              </h3>
              <p className="text-xs text-[#64748B]">{pub.contributorLabel}</p>
              <p className="text-sm leading-relaxed text-[#475569]">
                {pub.summary}
              </p>
            </article>
          ))}
        </div>
      )}

      <span className="hidden">
        <BookOpen className="h-3 w-3" />
      </span>
    </div>
  );
}

export function CertificatesView({
  credentials,
  onNotify,
}: {
  credentials: CredentialRecord[];
  onNotify: (msg: string) => void;
}) {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : '';

  const copyText = (text: string, label: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text);
      onNotify(`${label} copied to clipboard.`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-4">
        <p className="font-mono text-xs text-[#0891B2]">
          Authorized Governance · QR-Based Public Verification
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
          Certificates, Letters & Credentials
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Completion certificates, offer letters, letters of appreciation,
          eligible recommendation letters, and milestone attestations are
          generated strictly after authorized mentor and administrator approval.
        </p>
      </div>

      {credentials.length === 0 ? (
        <EmptyState
          kicker="No Credentials Issued Yet"
          title="Credentials appear upon authorized approval"
          description="Once an Eerevna Labs administrator authorizes your offer letter, milestone attestation, completion certificate, letter of appreciation, or recommendation letter, it will appear here with a unique verification code and scannable QR code."
          action={
            <AppLink to="/verify">
              <Button variant="outline">Open Public Verification Registry</Button>
            </AppLink>
          }
        />
      ) : (
        <div className="space-y-5">
          {credentials.map((c) => {
            const verifyUrl = `${origin}/verify?code=${encodeURIComponent(c.verificationCode)}`;
            return (
              <article
                key={c.id}
                className="grid gap-6 border border-[#E2DFD7] bg-white p-6 md:grid-cols-12 md:items-center"
              >
                <div className="space-y-2 md:col-span-9">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D]">
                      <ShieldCheck className="h-4 w-4" />
                      {c.status}
                    </span>
                    <span className="text-[#CBD5E1]">·</span>
                    <span className="text-[#5B4B8A]">
                      {c.documentCategory || 'Completion Certificate'}
                    </span>
                    <span className="text-[#CBD5E1]">·</span>
                    <span className="text-[#0891B2]">{c.verificationCode}</span>
                  </div>
                  <h2 className="font-editorial text-2xl font-medium text-[#060B18]">
                    {c.credentialType}
                  </h2>
                  <p className="text-sm text-[#334155]">
                    Issued to <strong>{c.holderName}</strong> for{' '}
                    <strong>{c.projectTitle}</strong> ({c.domain})
                  </p>
                  <p className="font-mono text-xs text-[#64748B]">
                    Issued Date: {new Date(c.issuedAt).toLocaleDateString()}
                  </p>
                  {c.notes && (
                    <p className="text-xs leading-relaxed text-[#475569]">
                      {c.notes}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        copyText(c.verificationCode, 'Verification code')
                      }
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy Code
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyText(verifyUrl, 'Verification URL')}
                    >
                      Copy Verify Link
                    </Button>
                    <AppLink to={`/verify?code=${encodeURIComponent(c.verificationCode)}`}>
                      <Button size="sm">Open Public Verification</Button>
                    </AppLink>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center border border-[#ECE9E1] bg-[#FAF9F6] p-4 md:col-span-3">
                  <QRCodeSVG
                    value={verifyUrl}
                    size={112}
                    bgColor="#FAF9F6"
                    fgColor="#060B18"
                    level="M"
                  />
                  <p className="mt-2 text-center font-mono text-[10px] text-[#64748B]">
                    Scan to verify authenticity
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <span className="hidden">
        <Award className="h-3 w-3" />
      </span>
    </div>
  );
}

export function ResearchProfileView({
  profile,
  onProfileSaved,
  onNotify,
}: {
  profile: UserProfile;
  onProfileSaved: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [fullName, setFullName] = useState(profile.fullName || '');
  const [affiliationNote, setAffiliationNote] = useState(
    profile.affiliationNote || '',
  );
  const [bio, setBio] = useState(profile.bio || '');
  const [domainsInput, setDomainsInput] = useState(profile.domains.join(', '));
  const [publicInternConsent, setPublicInternConsent] = useState(
    profile.publicInternConsent,
  );
  const [publicResearcherConsent, setPublicResearcherConsent] = useState(
    profile.publicResearcherConsent,
  );
  const [hallNominationNote, setHallNominationNote] = useState(
    profile.hallNominationNote || '',
  );
  const [links, setLinks] = useState({
    orcidUrl: profile.orcidUrl || '',
    zenodoUrl: profile.zenodoUrl || '',
    researchGateUrl: profile.researchGateUrl || '',
    academiaUrl: profile.academiaUrl || '',
    googleScholarUrl: profile.googleScholarUrl || '',
    githubUrl: profile.githubUrl || '',
    linkedinUrl: profile.linkedinUrl || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (
    e: React.FormEvent,
    requestHallNomination?: boolean,
  ) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        fullName,
        affiliationNote: affiliationNote || null,
        bio: bio || null,
        domains: domainsInput
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean)
          .slice(0, 6),
        publicInternConsent,
        publicResearcherConsent,
        hallNominationNote: hallNominationNote || null,
        ...links,
      };
      if (requestHallNomination) {
        payload.hallNominationStatus = 'Requested';
      }
      const res = await authFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Unable to save research profile.');
      }
      await onProfileSaved();
      onNotify(
        requestHallNomination
          ? 'Profile saved and Hall of Excellence nomination request submitted for review.'
          : 'Research profile and academic identity links saved.',
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to save profile.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E2DFD7] pb-4">
        <p className="font-mono text-xs text-[#5B4B8A]">
          Academic Identity & Consent Controls
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
          Research Profile & External Identifiers
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Link your verified external academic accounts and manage explicit
          consent for public directory display and Hall of Excellence
          nomination.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSave(e)}
        className="space-y-6 border border-[#E2DFD7] bg-white p-6"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="rp-name">Full Legal / Academic Name</Label>
            <Input
              id="rp-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="rp-aff">Institution / Independent Note</Label>
            <Input
              id="rp-aff"
              value={affiliationNote}
              onChange={(e) => setAffiliationNote(e.target.value)}
              placeholder="University, research lab, or Independent Researcher"
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="rp-domains">
              Research Domains (comma-separated, up to 6)
            </Label>
            <Input
              id="rp-domains"
              value={domainsInput}
              onChange={(e) => setDomainsInput(e.target.value)}
              placeholder="AI, Digital Forensics, Computer Science"
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="rp-bio">Research Biography & Focus</Label>
            <Textarea
              id="rp-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Summarize your research methodology, domain interests, and academic background."
            />
          </div>
        </div>

        {/* Academic Identity Links */}
        <div className="space-y-4 border-t border-[#ECE9E1] pt-5">
          <div>
            <p className="font-mono text-xs text-[#0891B2]">
              External Academic Identity Links
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              Link only real accounts you personally maintain. Eerevna Labs
              never fabricates external accounts, publications, or DOIs.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {ACADEMIC_IDENTITY_PLATFORMS.map((platform) => (
              <div key={platform.key}>
                <Label htmlFor={`link-${platform.key}`}>
                  {platform.label} Profile URL
                </Label>
                <Input
                  id={`link-${platform.key}`}
                  type="url"
                  value={links[platform.key]}
                  onChange={(e) =>
                    setLinks((prev) => ({
                      ...prev,
                      [platform.key]: e.target.value,
                    }))
                  }
                  placeholder={platform.placeholder}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Consent & Hall of Excellence Nomination */}
        <div className="space-y-4 border-t border-[#ECE9E1] pt-5">
          <p className="font-mono text-xs text-[#5B4B8A]">
            Consent-Based Public Visibility & Hall of Excellence
          </p>
          <label className="flex items-start gap-3 text-sm text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={publicInternConsent}
              onChange={(e) => setPublicInternConsent(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#0C1427]"
            />
            <span>
              <strong>Consent to Public Intern Directory & Recognition:</strong>{' '}
              Allow Eerevna Labs to display my verified name, domains, and
              approved distinction on the public Hall of Excellence / Top
              Research Interns section.
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={publicResearcherConsent}
              onChange={(e) => setPublicResearcherConsent(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#0C1427]"
            />
            <span>
              <strong>Consent to Public Researcher Profile:</strong> Allow my
              biography and verified external academic links to be shown on my
              public researcher profile once authorized.
            </span>
          </label>

          <div className="border border-[#ECE9E1] bg-[#FAF9F6] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-sm text-[#060B18]">
                Hall of Excellence Nomination Status
              </p>
              <span className="font-mono text-xs font-medium text-[#0891B2]">
                {profile.hallNominationStatus}
              </span>
            </div>
            <div>
              <Label htmlFor="hall-note">
                Supporting Milestone Summary for Nomination Review
              </Label>
              <Input
                id="hall-note"
                value={hallNominationNote}
                onChange={(e) => setHallNominationNote(e.target.value)}
                placeholder="Reference your approved contributions, attendance record, or completed research outputs"
              />
            </div>
            {profile.hallNominationStatus === 'None' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={saving}
                onClick={(e) => void handleSave(e, true)}
              >
                Request Hall of Excellence Nomination Review
              </Button>
            )}
          </div>
        </div>

        <Button type="submit" disabled={saving}>
          {saving ? 'Saving Profile...' : 'Save Research Profile'}
        </Button>
      </form>

      {/* Official Academic Identity Creation Guide */}
      <div className="border border-[#E2DFD7] bg-white p-6 space-y-4">
        <div>
          <p className="font-mono text-xs text-[#5B4B8A]">
            Official External Account Setup Guide
          </p>
          <h2 className="mt-1 font-editorial text-xl font-medium text-[#060B18]">
            Create Verified Academic Identifiers
          </h2>
          <p className="mt-1 text-xs text-[#475569]">
            Need to establish your scholarly identity? Use the official external
            registration links below, then paste your verified profile URLs into
            the form above.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {ACADEMIC_IDENTITY_PLATFORMS.map((p) => (
            <div
              key={p.key}
              className="flex items-start justify-between gap-3 border border-[#ECE9E1] bg-[#FAF9F6] p-3.5"
            >
              <div>
                <p className="text-sm font-medium text-[#060B18]">{p.label}</p>
                <p className="mt-0.5 text-xs text-[#64748B]">{p.guidance}</p>
              </div>
              <a
                href={p.registerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-[#0891B2] hover:underline"
              >
                Official Site
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function NotificationsView({
  notifications,
  onRefresh,
  onJumpTab,
}: {
  notifications: PortalNotification[];
  onRefresh: () => Promise<void>;
  onJumpTab: (tab: string) => void;
}) {
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markRead = async (id: number) => {
    await authFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    await onRefresh();
  };

  const markAllRead = async () => {
    await authFetch('/api/notifications/read-all', { method: 'POST' });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DFD7] pb-4">
        <div>
          <p className="font-mono text-xs text-[#0891B2]">
            Portal Activity & Mentor Alerts
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
            Notifications ({unreadCount} Unread)
          </h1>
        </div>
        {unreadCount > 0 && (
          <Button size="sm" variant="outline" onClick={() => void markAllRead()}>
            Mark All Read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          kicker="All Caught Up"
          title="No notifications yet"
          description="Updates on applications, assigned tasks, mentor feedback, live session attendance, and issued credentials will appear here."
        />
      ) : (
        <div className="divide-y divide-[#E2DFD7] border border-[#E2DFD7] bg-white">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-4 p-5 ${
                n.isRead ? 'bg-white' : 'bg-[#F7F5EF]'
              }`}
            >
              <div className="space-y-1">
                <p className="font-mono text-xs text-[#5B4B8A]">
                  {n.category} · {new Date(n.createdAt).toLocaleString()}
                  {!n.isRead ? ' · Unread' : ''}
                </p>
                <h3 className="font-medium text-[#060B18]">{n.title}</h3>
                <p className="text-sm text-[#475569]">{n.message}</p>
              </div>
              <div className="flex items-center gap-2">
                {n.linkTab && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (!n.isRead) void markRead(n.id);
                      onJumpTab(n.linkTab!);
                    }}
                  >
                    Open Section
                  </Button>
                )}
                {!n.isRead && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void markRead(n.id)}
                  >
                    Mark Read
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <span className="hidden">
        <Bell className="h-3 w-3" />
      </span>
    </div>
  );
}

export function SupportSettingsView({
  tickets,
  onRefresh,
  onNotify,
}: {
  tickets: SupportTicket[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [category, setCategory] = useState('Programme Support');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/support', {
        method: 'POST',
        body: JSON.stringify({ category, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit request.');
      setSubject('');
      setMessage('');
      onNotify('Support ticket submitted to the Eerevna Labs operations desk.');
      await onRefresh();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to submit support ticket.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E2DFD7] pb-4">
        <p className="font-mono text-xs text-[#5B4B8A]">
          Intern Support Desk & Programme Settings
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
          Support & Settings
        </h1>
      </div>

      {/* Programme Policy Summary */}
      <div className="grid gap-4 border border-[#E2DFD7] bg-[#F7F5EF] p-5 text-xs text-[#334155] md:grid-cols-3">
        <div>
          <p className="font-mono text-[#5B4B8A]">Standard Schedule</p>
          <p className="mt-1 font-medium text-[#060B18]">
            Remote · Friday & Sunday · 7:00 PM – 9:00 PM Asia/Kolkata
          </p>
        </div>
        <div>
          <p className="font-mono text-[#5B4B8A]">Credential Policy</p>
          <p className="mt-1">
            Certificates and letters are generated strictly upon mentor and
            administrator approval with QR public verification.
          </p>
        </div>
        <div>
          <p className="font-mono text-[#5B4B8A]">Privacy & Ideas</p>
          <p className="mt-1">
            Original ideas remain private by default. Profile listing and Hall
            of Excellence visibility require explicit consent.
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 border border-[#E2DFD7] bg-white p-6"
      >
        <div className="flex items-center gap-2 font-mono text-xs text-[#0891B2]">
          <HelpCircle className="h-3.5 w-3.5" />
          Open a Support Ticket
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <Label htmlFor="sup-cat">Category</Label>
            <Select
              id="sup-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Programme Support">Programme Support</option>
              <option value="Session Schedule / IST">Session Schedule / IST</option>
              <option value="Mentor Assignment">Mentor Assignment</option>
              <option value="Credentials & Letters">Credentials & Letters</option>
              <option value="Technical Issue">Technical Issue</option>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="sup-subj">Subject</Label>
            <Input
              id="sup-subj"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of your question or request"
            />
          </div>
          <div className="md:col-span-3">
            <Label htmlFor="sup-msg">Message</Label>
            <Textarea
              id="sup-msg"
              required
              minLength={10}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Provide details so our research coordinators can assist accurately."
            />
          </div>
        </div>
        <Button type="submit" disabled={saving}>
          {saving ? 'Submitting...' : 'Submit Support Request'}
        </Button>
      </form>

      <div className="space-y-3">
        <h2 className="font-editorial text-xl font-medium text-[#060B18]">
          Your Support Requests ({tickets.length})
        </h2>
        {tickets.length === 0 ? (
          <EmptyState
            kicker="No Tickets"
            title="No support requests submitted"
            description="Use the form above whenever you need assistance with cohort sessions, mentorship, or documentation."
          />
        ) : (
          <div className="divide-y divide-[#E2DFD7] border border-[#E2DFD7] bg-white">
            {tickets.map((t) => (
              <article key={t.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#5B4B8A]">
                    {t.category} · {new Date(t.createdAt).toLocaleDateString()}
                  </span>
                  <span className="font-mono text-xs font-medium text-[#0891B2]">
                    {t.status}
                  </span>
                </div>
                <h3 className="font-medium text-[#060B18]">{t.subject}</h3>
                <p className="text-sm text-[#475569]">{t.message}</p>
                {t.adminReply && (
                  <div className="border border-[#ECE9E1] bg-[#FAF9F6] p-3 text-xs text-[#334155]">
                    <strong className="font-mono text-[#15803D]">
                      Coordinator Reply:
                    </strong>{' '}
                    {t.adminReply}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      <PrivacyAndProtectedVaultPanel />

      <span className="hidden">
        <CheckCircle2 className="h-3 w-3" />
      </span>
    </div>
  );
}
