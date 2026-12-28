import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Search,
  Lock,
  ArrowRight,
  LogOut,
  Save,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { PublicLayout } from '../components/layout/PublicLayout.tsx';
import {
  Button,
  EditorialImage,
  Input,
  Label,
  SectionHeading,
  Select,
  Textarea,
} from '../components/ui/Primitives.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import { ResearcherRegistrationForm } from '../components/researcher/ResearcherRegistrationForm.tsx';
import { PermanentRoleSelector } from '../components/auth/PermanentRoleSelector.tsx';
import { AuthCard } from '../components/auth/AuthCard.tsx';
import { AuthLoadingCard } from '../components/ui/AuthLoadingCard.tsx';
import { EDITORIAL_ASSETS } from '../lib/assets.ts';
import { authFetch } from '../lib/firebase.ts';
import {
  isNonJsonApiResponse,
  saveLocalInternApplication,
} from '../lib/localProfileStore.ts';
import { safeFetchJson } from '../lib/utils.ts';
import type {
  CredentialRecord,
  InternshipCohortConfig,
  ResearchProject,
} from '../types/research.ts';

export function AboutPage() {
  const { navigate } = useRouter();
  return (
    <PublicLayout>
      <section className="border-b border-[#E5DFD0] bg-[#0B1F4B] py-16 text-[#FAF9F5] pattern-grid-dark">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <p className="font-mono text-xs text-[#DFBD69]">
            Institutional Mission
          </p>
          <h1 className="mt-2 max-w-3xl font-editorial text-3xl font-medium tracking-tight md:text-5xl [text-wrap:balance]">
            About Eerevna Labs
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#CBD5E1] md:text-base">
            Research Without Boundaries. Innovation Without Limits. Eerevna Labs
            is built to give independent scholars, academic institutions,
            publishers, and dedicated research interns a transparent, rigorous
            environment for collaborative discovery.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-16">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <SectionHeading
              kicker="Charter & Architecture"
              title="Structured Scholarship Without Institutional Barriers"
            />
            <p className="max-w-prose text-sm leading-relaxed text-[#334155] md:text-[15px]">
              High-impact interdisciplinary work frequently stalls between rigid
              departmental silos and unstructured online forums. Eerevna Labs
              establishes a middle ground: lightweight institutional rigor
              governed by a seven-stage research progression, explicit
              authorship standards, and verifiable outcomes.
            </p>
            <p className="max-w-prose text-sm leading-relaxed text-[#334155] md:text-[15px]">
              Independent researchers can initiate scoped projects, invite
              vetted research interns under transparent seat capacities,
              coordinate collaborative academic books, and issue credentials
              that external institutions can audit in seconds.
            </p>

            <div className="grid gap-5 pt-4 sm:grid-cols-2">
              <div className="border border-[#E5DFD0] bg-white p-5">
                <p className="font-mono text-xs text-[#9A7426]">
                  Editorial Honesty
                </p>
                <h3 className="mt-1.5 font-editorial text-lg font-medium text-[#061129]">
                  Zero Dummy Records
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                  Every listed project, cohort, publication, and verified
                  researcher profile is backed by real administrative review—no
                  placeholder vacancies or synthetic profiles.
                </p>
              </div>
              <div className="border border-[#E5DFD0] bg-white p-5">
                <p className="font-mono text-xs text-[#1D4F91]">
                  Role Governance
                </p>
                <h3 className="mt-1.5 font-editorial text-lg font-medium text-[#061129]">
                  Three Dedicated Portals
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                  Distinct authenticated workspaces separate Intern tracking,
                  Researcher authoring, and Administrator oversight.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-4">
              <Button onClick={() => navigate('/explore')}>
                Explore Research Catalog
              </Button>
              <Button variant="outline" onClick={() => navigate('/contact')}>
                Contact Editorial Desk
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <EditorialImage
              src={EDITORIAL_ASSETS.interdisciplinaryGeometry}
              alt="Precision scientific lattice and optical calibration geometry"
              caption="Eerevna Labs bridges AI, Digital Forensics, Finance, Computer Science, Engineering, and Interdisciplinary studies."
              dark
            />
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('Research Partnership');
  const [organization, setOrganization] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          category,
          organization: organization || null,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not send inquiry.');
      }
      setSubmittedId(data.inquiry.id);
      setName('');
      setEmail('');
      setOrganization('');
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit your message.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="border-b border-[#E5DFD0] bg-[#0B1F4B] py-14 text-[#FAF9F5] pattern-grid-dark">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <p className="font-mono text-xs text-[#DFBD69]">
            Institutional Desk
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-medium md:text-4xl">
            Contact Eerevna Labs
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
            Reach our editorial and research coordination team regarding
            institutional collaborations, academic publishing, book proposals,
            colloquium proposals, or internship support.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <h2 className="font-editorial text-2xl font-medium text-[#061129]">
              Direct Channels
            </h2>
            <p className="text-sm leading-relaxed text-[#475569]">
              Every submitted inquiry is logged directly in our Administrator
              Portal for structured review and response.
            </p>
            <div className="space-y-4 border-t border-[#E5DFD0] pt-6 text-sm">
              <div>
                <p className="font-mono text-xs text-[#9A7426]">
                  Research Organizations & Labs
                </p>
                <p className="mt-1 text-[#334155]">
                  Joint project sponsorship, co-mentored research tracks, and
                  shared experimental benchmarks.
                </p>
              </div>
              <div>
                <p className="font-mono text-xs text-[#9A7426]">
                  Publishers & Editorial Boards
                </p>
                <p className="mt-1 text-[#334155]">
                  Monograph commissioning, edited volume tracks, and peer-review
                  coordination.
                </p>
              </div>
              <div>
                <p className="font-mono text-xs text-[#9A7426]">
                  Prospective Research Interns
                </p>
                <p className="mt-1 text-[#334155]">
                  Questions regarding eligibility, cohort duration, or
                  credential verification.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="border border-[#E5DFD0] bg-white p-6 md:p-8">
              {submittedId ? (
                <div className="space-y-4 py-6">
                  <div className="flex items-center gap-2.5 text-[#15803D]">
                    <CheckCircle2 className="h-5 w-5" />
                    <h2 className="font-editorial text-xl font-medium">
                      Inquiry Recorded
                    </h2>
                  </div>
                  <p className="text-sm leading-relaxed text-[#475569]">
                    Your message has been logged with reference number{' '}
                    <span className="font-mono font-medium text-[#061129]">
                      INQ-{String(submittedId).padStart(4, '0')}
                    </span>
                    . Our coordination desk will respond to your email address.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => setSubmittedId(null)}
                  >
                    Send Another Inquiry
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="contact-name">Full Name</Label>
                      <Input
                        id="contact-name"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Dr. / Researcher / Student name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="contact-email">Email Address</Label>
                      <Input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@institution.org"
                      />
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="contact-category">Inquiry Type</Label>
                      <Select
                        id="contact-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                      >
                        <option value="Research Partnership">
                          Research Partnership
                        </option>
                        <option value="Book & Publisher Collaboration">
                          Book & Publisher Collaboration
                        </option>
                        <option value="Internship Question">
                          Internship Question
                        </option>
                        <option value="Live Colloquium Proposal">
                          Live Colloquium Proposal
                        </option>
                        <option value="Credential Verification Support">
                          Credential Verification Support
                        </option>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="contact-org">
                        Affiliation / Organization (Optional)
                      </Label>
                      <Input
                        id="contact-org"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="Independent, University, or Publisher"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="contact-message">Message</Label>
                    <Textarea
                      id="contact-message"
                      required
                      minLength={10}
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe your research collaboration interest, proposal, or question..."
                    />
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#B91C1C]"
                    >
                      {error}
                    </p>
                  )}

                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Submitting Inquiry...' : 'Submit Inquiry'}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

export function VerifyCredentialsPage() {
  const { searchParams } = useRouter();
  const initialCode = searchParams.get('code') || '';
  const [code, setCode] = useState(initialCode);
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<CredentialRecord | null>(null);
  const [notFoundMsg, setNotFoundMsg] = useState<string | null>(null);

  const runVerification = async (targetCode: string) => {
    const cleaned = targetCode.trim();
    if (!cleaned) return;
    setSearching(true);
    setResult(null);
    setNotFoundMsg(null);
    try {
      const res = await fetch(`/api/verify/${encodeURIComponent(cleaned)}`);
      const data = await res.json();
      if (!res.ok || !data.found) {
        setNotFoundMsg(
          data.error ||
            'No verified Eerevna Labs credential matches that code.',
        );
      } else {
        setResult(data.credential);
      }
    } catch {
      setNotFoundMsg(
        'Verification registry could not be reached right now. Please try again.',
      );
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      void runVerification(initialCode);
    }
  }, [initialCode]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    await runVerification(code);
  };

  const verificationUrl = result
    ? `${window.location.origin}/verify?code=${encodeURIComponent(result.verificationCode)}`
    : '';

  return (
    <PublicLayout>
      <section className="border-b border-[#E5DFD0] bg-[#0B1F4B] py-14 text-[#FAF9F5] pattern-grid-dark">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <p className="font-mono text-xs text-[#DFBD69]">
            Public QR & Code Registry Audit
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-medium md:text-4xl">
            Verify Credentials
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
            Validate Eerevna Labs completion certificates, offer letters,
            letters of appreciation, recommendation letters, and milestone
            attestations directly against our PostgreSQL registry via code or QR
            scan.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <form
              onSubmit={handleVerify}
              className="border border-[#E5DFD0] bg-white p-6 md:p-8"
            >
              <Label htmlFor="credential-code">
                Credential Verification Code
              </Label>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#64748B]" />
                  <Input
                    id="credential-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Enter code (e.g. EL-2026-XXXX-XXXX)"
                    className="pl-10 font-mono uppercase"
                    required
                  />
                </div>
                <Button type="submit" disabled={searching}>
                  {searching ? 'Checking Registry...' : 'Verify Credential'}
                </Button>
              </div>
              <p className="mt-3 text-xs text-[#64748B]">
                Credentials are generated strictly after authorized
                administrator or mentor approval. Scanning a certificate QR code
                opens and verifies this record automatically.
              </p>
            </form>

            {notFoundMsg && (
              <div
                role="status"
                className="mt-6 flex items-start gap-3 border border-[#FECACA] bg-[#FEF2F2] p-5 text-sm text-[#991B1B]"
              >
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-medium">Credential Not Found</p>
                  <p className="mt-1 text-xs">{notFoundMsg}</p>
                </div>
              </div>
            )}

            {result && (
              <div
                role="status"
                className="mt-6 border border-[#0B1F4B] bg-white p-6 md:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD0] pb-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#15803D]">
                    <ShieldCheck className="h-5 w-5" />
                    {result.status === 'Verified'
                      ? 'Authentic Verified Credential'
                      : 'Credential Revoked'}
                  </div>
                  <span className="font-mono text-xs text-[#061129]">
                    {result.verificationCode}
                  </span>
                </div>

                <div className="mt-6 grid gap-6 sm:grid-cols-12">
                  <dl className="grid gap-5 sm:col-span-8 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <dt className="font-mono text-xs text-[#64748B]">
                        Recipient
                      </dt>
                      <dd className="mt-1 font-editorial text-2xl font-medium text-[#061129]">
                        {result.holderName}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-xs text-[#64748B]">
                        Document Category
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-[#9A7426]">
                        {result.documentCategory || result.credentialType}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-xs text-[#64748B]">
                        Domain
                      </dt>
                      <dd className="mt-1 font-mono text-xs text-[#061129]">
                        {result.domain}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-mono text-xs text-[#64748B]">
                        Research Project / Track
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-[#061129]">
                        {result.projectTitle}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-mono text-xs text-[#64748B]">
                        Issued On
                      </dt>
                      <dd className="mt-1 font-mono text-xs text-[#334155] tabular-nums">
                        {new Date(result.issuedAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-col items-center justify-center border border-[#E5DFD0] bg-[#FAF9F5] p-4 sm:col-span-4">
                    <QRCodeSVG
                      value={verificationUrl}
                      size={112}
                      bgColor="#FAF9F5"
                      fgColor="#061129"
                    />
                    <span className="mt-2 text-center font-mono text-[10px] text-[#475569]">
                      Scan to Re-Verify
                    </span>
                  </div>
                </div>

                {result.notes && (
                  <p className="mt-5 border-t border-[#ECE7DA] pt-4 text-xs leading-relaxed text-[#475569]">
                    {result.notes}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <EditorialImage
              src={EDITORIAL_ASSETS.verificationSeal}
              alt="Archival cotton credential sheet with midnight-navy optical seal and drafting compass"
              caption="Every verified document carries a live QR code tied to an Eerevna Labs database record."
            />
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

export function AuthAndApplyPage({
  mode = 'apply',
}: {
  mode?: 'auth' | 'apply' | 'researcher' | 'staff';
}) {
  const {
    profile,
    loading: authLoading,
    verifying,
    signOutUser,
  } = useAuth();
  const { searchParams, navigate } = useRouter();

  const initialTab: 'intern' | 'researcher' =
    mode === 'researcher' ||
    searchParams.get('tab') === 'researcher' ||
    searchParams.get('role') === 'researcher'
      ? 'researcher'
      : 'intern';
  const [activeFormTab, setActiveFormTab] = useState<'intern' | 'researcher'>(
    initialTab,
  );
  const [preLoginRoleConfirmed, setPreLoginRoleConfirmed] = useState(false);
  const [highlightRoleConfirm, setHighlightRoleConfirm] = useState(false);

  useEffect(() => {
    setActiveFormTab(
      mode === 'researcher' ||
        searchParams.get('tab') === 'researcher' ||
        searchParams.get('role') === 'researcher'
        ? 'researcher'
        : 'intern',
    );
    setPreLoginRoleConfirmed(false);
    setHighlightRoleConfirm(false);
  }, [mode, searchParams]);

  const preselectedProjectId = searchParams.get('project') || '';
  const preselectedMode =
    searchParams.get('mode') === 'own_idea' ? 'own_idea' : 'existing_project';
  const preselectedDuration =
    searchParams.get('duration') === '6' ? '6 Months' : '3 Months';

  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [cohorts, setCohorts] = useState<InternshipCohortConfig[]>([]);

  const [applicantName, setApplicantName] = useState('');
  const [phone, setPhone] = useState('');
  const [education, setEducation] = useState('');
  const [institution, setInstitution] = useState('');
  const [qualification, setQualification] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [researchInterests, setResearchInterests] = useState('');
  const [submissionMode, setSubmissionMode] = useState<
    'existing_project' | 'own_idea'
  >(preselectedMode);
  const [projectId, setProjectId] = useState(preselectedProjectId);
  const [customIdeaTitle, setCustomIdeaTitle] = useState('');
  const [customIdeaAbstract, setCustomIdeaAbstract] = useState('');
  const [preferredDuration, setPreferredDuration] =
    useState(preselectedDuration);
  const [relevantSkills, setRelevantSkills] = useState('');
  const [priorExperience, setPriorExperience] = useState('');
  const [weeklyAvailability, setWeeklyAvailability] = useState(
    '10–15 hrs/week + Fri & Sun 7:00–9:00 PM IST',
  );
  const [statementOfInterest, setStatementOfInterest] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [policyConsent, setPolicyConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [showInternOptional, setShowInternOptional] = useState(false);
  const [submittedState, setSubmittedState] = useState<
    null | 'Draft' | 'Submitted'
  >(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      safeFetchJson<{ projects?: ResearchProject[] }>('/api/projects', {
        projects: [],
      }),
      safeFetchJson<{ cohorts?: InternshipCohortConfig[] }>('/api/cohorts', {
        cohorts: [],
      }),
    ])
      .then(([pData, cData]) => {
        setProjects(pData.projects ?? []);
        setCohorts(cData.cohorts ?? []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (profile?.fullName && !applicantName) {
      setApplicantName(profile.fullName);
    }
  }, [profile, applicantName]);

  const submitApplication = async (saveAsDraft: boolean) => {
    setSubmitting(true);
    setFormError(null);
    const matchedCohort = cohorts.find((c) =>
      preferredDuration.includes(String(c.durationMonths)),
    );
    const payload = {
      projectId:
        submissionMode === 'existing_project' && projectId
          ? Number(projectId)
          : null,
      cohortId: matchedCohort?.id ?? null,
      applicantName,
      phone: phone || null,
      education: education || null,
      institution: institution || null,
      qualification: qualification || null,
      specialization: specialization || null,
      researchInterests: researchInterests || null,
      submissionMode,
      customIdeaTitle: submissionMode === 'own_idea' ? customIdeaTitle : null,
      customIdeaAbstract:
        submissionMode === 'own_idea' ? customIdeaAbstract : null,
      applicantRole: 'Research Intern',
      preferredDuration,
      relevantSkills: relevantSkills || null,
      priorExperience: priorExperience || null,
      weeklyAvailability: weeklyAvailability || null,
      statementOfInterest: statementOfInterest || null,
      cvUrl: cvUrl || null,
      portfolioUrl: portfolioUrl || null,
      policyConsent,
      saveAsDraft,
    };

    try {
      const res = await authFetch('/api/intern/applications', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (isNonJsonApiResponse(res)) {
        if (profile?.uid) {
          saveLocalInternApplication(profile.uid, payload);
        }
        setSubmittedState(saveAsDraft ? 'Draft' : 'Submitted');
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not save application.');
      }
      setSubmittedState(saveAsDraft ? 'Draft' : 'Submitted');
    } catch (err) {
      if (err instanceof SyntaxError || err instanceof TypeError) {
        if (profile?.uid) {
          saveLocalInternApplication(profile.uid, payload);
        }
        setSubmittedState(saveAsDraft ? 'Draft' : 'Submitted');
        return;
      }
      setFormError(
        err instanceof Error ? err.message : 'Unable to save application.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitApplication(false);
  };

  // Verification / Session Loading view (matches clean executive verification card)
  if (authLoading || verifying) {
    return (
      <PublicLayout>
        <section className="mx-auto flex min-h-[calc(100dvh-10rem)] w-full max-w-[1280px] flex-col items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
          <AuthLoadingCard
            title="Verifying your Eerevna account..."
            subtitle="Please wait while we verify your session and existing account records."
          />
        </section>
      </PublicLayout>
    );
  }

  // Unauthenticated view: Full-width top header + Pre-login Portal Role Lock + Sign-In / Create Account card
  if (!profile) {
    const selectedRoleTitle =
      activeFormTab === 'researcher' ? 'Researcher' : 'Intern / Student';
    return (
      <PublicLayout>
        <section className="mx-auto flex min-h-[calc(100dvh-10rem)] w-full max-w-[1280px] flex-col items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
          <div className="w-full max-w-[460px] rounded-2xl border border-[#E5DFD0] bg-white p-5 shadow-sm sm:p-7 dark:border-[#1B3A75] dark:bg-[#0B1F4B]">
            <div className="mb-5 text-center">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#9A7426] dark:text-[#DFBD69]">
                {mode === 'staff'
                  ? 'Staff Access'
                  : activeFormTab === 'researcher'
                    ? 'Researcher Portal'
                    : 'Intern / Student Portal'}
              </p>
              <h1 className="mt-1.5 font-editorial text-2xl font-semibold text-[#0B1F4B] sm:text-3xl dark:text-[#FAF9F5]">
                {mode === 'staff'
                  ? 'Staff Sign In'
                  : activeFormTab === 'researcher'
                    ? 'Researcher Sign In'
                    : 'Student & Intern Sign In'}
              </h1>
            </div>

            {/* Mandatory Pre-Login Portal Selection & Permanent Confirmation */}
            {mode !== 'staff' && (
              <div className="mb-5 space-y-3">
                <p className="text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1]">
                  Step 1: Select &amp; confirm your permanent portal before signing in
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFormTab('intern');
                      setPreLoginRoleConfirmed(false);
                      setHighlightRoleConfirm(false);
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      activeFormTab === 'intern'
                        ? 'border-[#0B1F4B] bg-[#0B1F4B] text-[#FAF9F5] shadow-xs dark:border-[#DFBD69] dark:bg-[#DFBD69] dark:text-[#061129]'
                        : 'border-[#E5DFD0] bg-transparent text-[#475569] hover:text-[#0B1F4B] dark:border-[#24345C] dark:text-[#CBD5E1]'
                    }`}
                  >
                    Intern / Student Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFormTab('researcher');
                      setPreLoginRoleConfirmed(false);
                      setHighlightRoleConfirm(false);
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      activeFormTab === 'researcher'
                        ? 'border-[#0B1F4B] bg-[#0B1F4B] text-[#FAF9F5] shadow-xs dark:border-[#DFBD69] dark:bg-[#DFBD69] dark:text-[#061129]'
                        : 'border-[#E5DFD0] bg-transparent text-[#475569] hover:text-[#0B1F4B] dark:border-[#24345C] dark:text-[#CBD5E1]'
                    }`}
                  >
                    Researcher Portal
                  </button>
                </div>

                <label
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed cursor-pointer transition-colors ${
                    highlightRoleConfirm && !preLoginRoleConfirmed
                      ? 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                      : preLoginRoleConfirmed
                        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534] dark:border-[#065F46] dark:bg-[#064E3B]/30 dark:text-[#6EE7B7]'
                        : 'border-[#E5DFD0] bg-[#FAF9F5] text-[#334155] dark:border-[#1B3A75] dark:bg-[#08183A] dark:text-[#CBD5E1]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={preLoginRoleConfirmed}
                    onChange={(e) => {
                      setPreLoginRoleConfirmed(e.target.checked);
                      if (e.target.checked) setHighlightRoleConfirm(false);
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#0B1F4B]"
                  />
                  <span>
                    I confirm permanent access to the{' '}
                    <strong>{selectedRoleTitle} Portal</strong>. This account
                    cannot switch to another portal after sign-in.
                  </span>
                </label>
              </div>
            )}

            <AuthCard
              roleLabel={selectedRoleTitle}
              selectedRole={activeFormTab}
              requireRoleConfirmed={mode !== 'staff'}
              roleConfirmed={preLoginRoleConfirmed}
              onRoleConfirmationMissing={() => setHighlightRoleConfirm(true)}
            />

            <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-500">
              After signing in, only core registration details are required.
              Research experience, interests, biography, and links are optional.
            </p>
          </div>
        </section>
      </PublicLayout>
    );
  }

  // Authenticated view: Strict single-portal strip + single locked registration track (no cross-portal switching)
  const authorizedPortal =
    profile.role === 'admin'
      ? { label: 'Admin Portal', path: '/portal/admin' }
      : profile.role === 'researcher'
        ? { label: 'Researcher Portal', path: '/portal/researcher' }
        : { label: 'Intern Portal', path: '/portal/intern' };

  const isRoleLocked = Boolean(profile.roleLockedAt || profile.role === 'admin');

  return (
    <PublicLayout>
      <section className="mx-auto max-w-[960px] px-4 py-8 sm:px-6 sm:py-12">
        {/* Compact Signed-In Account Strip — ONLY the single authorized portal */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5DFD0] bg-white p-4 sm:p-5 dark:border-[#1B3A75] dark:bg-[#0B1F4B]">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9A7426] dark:text-[#DFBD69]">
              Signed In · {authorizedPortal.label}
            </p>
            <h1 className="truncate font-editorial text-xl font-semibold text-[#0B1F4B] dark:text-[#FAF9F5]">
              {profile.fullName}
            </h1>
            <p className="truncate font-mono text-xs text-[#475569] dark:text-[#94A3B8]">
              {profile.email} · Permanent Role: {profile.role}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => navigate(authorizedPortal.path)}
            >
              {authorizedPortal.label}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                void signOutUser();
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
          </div>
        </div>

        {mode !== 'staff' && (
          <>
            {!isRoleLocked && (
              <PermanentRoleSelector
                selectedTab={activeFormTab}
                onSelectTab={(role) => setActiveFormTab(role)}
              />
            )}

            <div className="rounded-2xl border border-[#E5DFD0] bg-white p-5 sm:p-7 dark:border-[#1B3A75] dark:bg-[#0B1F4B]">
              {profile.role === 'admin' ? (
                <div className="space-y-4">
                  <p className="font-mono text-xs text-[#9A7426] dark:text-[#DFBD69]">
                    Administrator Account
                  </p>
                  <h2 className="font-editorial text-2xl font-semibold text-[#0B1F4B] dark:text-[#FAF9F5]">
                    Authorized Administrator Access
                  </h2>
                  <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
                    Proceed to the Administrator Portal to manage platform governance.
                  </p>
                  <Button onClick={() => navigate('/portal/admin')}>
                    Open Admin Portal
                  </Button>
                </div>
              ) : profile.role === 'researcher' ? (
                <div>
                  <p className="font-mono text-xs text-[#9A7426] dark:text-[#DFBD69]">
                    Core Researcher Details
                  </p>
                  <h2 className="mt-1 mb-4 font-editorial text-2xl font-semibold text-[#0B1F4B] dark:text-[#FAF9F5]">
                    Researcher Registration
                  </h2>
                  <ResearcherRegistrationForm />
                </div>
              ) : (
                <>
                  <p className="font-mono text-xs text-[#1D4F91] dark:text-[#DFBD69]">
                    Core Intern / Student Details
                  </p>
                  <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#0B1F4B] dark:text-[#FAF9F5]">
                    Research Internship Registration
                  </h2>

                  {submittedState ? (
                    <div className="mt-6 space-y-4 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-6">
                      <div className="flex items-center gap-2 text-[#15803D]">
                        <CheckCircle2 className="h-5 w-5" />
                        <h3 className="font-editorial text-xl font-medium">
                          {submittedState === 'Draft'
                            ? 'Application Saved as Draft'
                            : 'Application Submitted for Review'}
                        </h3>
                      </div>
                      <p className="text-sm text-[#334155]">
                        You can add or update optional details like biography,
                        research experience, and links anytime from your Intern
                        Portal.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <Button onClick={() => navigate('/portal/intern')}>
                          Open Intern Portal
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setSubmittedState(null)}
                        >
                          Start Another Application
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleFormSubmit} className="mt-4 space-y-5">
                      <p className="text-xs leading-relaxed text-[#475569]">
                        Only core details are required. Research experience,
                        interests, biography, and links are optional and can be
                        added later after sign in.
                      </p>

                      {/* Core Required Personal Details */}
                      <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                          <Label htmlFor="app-name">Full Name *</Label>
                          <Input
                            id="app-name"
                            required
                            value={applicantName}
                            onChange={(e) => setApplicantName(e.target.value)}
                          />
                        </div>
                        <div>
                          <Label htmlFor="app-email">Email (Verified)</Label>
                          <Input
                            id="app-email"
                            disabled
                            value={profile.email}
                          />
                        </div>
                        <div>
                          <Label htmlFor="app-phone">Phone Number *</Label>
                          <Input
                            id="app-phone"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+91 ..."
                          />
                        </div>
                      </div>

                      {/* Core Required Academic Profile */}
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <Label htmlFor="app-edu">Current Education Level *</Label>
                          <Input
                            id="app-edu"
                            required
                            value={education}
                            onChange={(e) => setEducation(e.target.value)}
                            placeholder="e.g. Undergraduate, M.Sc., Ph.D."
                          />
                        </div>
                        <div>
                          <Label htmlFor="app-inst">Institution / University *</Label>
                          <Input
                            id="app-inst"
                            required
                            value={institution}
                            onChange={(e) => setInstitution(e.target.value)}
                            placeholder="University, College, or Independent"
                          />
                        </div>
                        <div>
                          <Label htmlFor="app-qual">Degree / Qualification *</Label>
                          <Input
                            id="app-qual"
                            required
                            value={qualification}
                            onChange={(e) => setQualification(e.target.value)}
                            placeholder="e.g. B.Tech, M.Tech, M.Sc."
                          />
                        </div>
                        <div>
                          <Label htmlFor="app-spec">Specialization *</Label>
                          <Input
                            id="app-spec"
                            required
                            value={specialization}
                            onChange={(e) => setSpecialization(e.target.value)}
                            placeholder="e.g. Machine Learning, Digital Forensics"
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="app-duration">
                          Internship Duration *
                        </Label>
                        <Select
                          id="app-duration"
                          value={preferredDuration}
                          onChange={(e) => setPreferredDuration(e.target.value)}
                        >
                          <option value="3 Months">
                            3 Months (Remote · Fri &amp; Sun 7–9 PM IST)
                          </option>
                          <option value="6 Months">
                            6 Months (Remote · Fri &amp; Sun 7–9 PM IST)
                          </option>
                        </Select>
                      </div>

                      {/* Optional Toggle — Research Experience, Interests, Biography & All Later Details */}
                      <div className="rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]">
                        <button
                          type="button"
                          onClick={() => setShowInternOptional((v) => !v)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-xs font-semibold text-[#0B1F4B] cursor-pointer"
                        >
                          <span>
                            Additional Details (Optional — can add after sign in)
                          </span>
                          <span className="shrink-0 font-mono text-[#9A7426]">
                            {showInternOptional ? 'Hide −' : 'Add +'}
                          </span>
                        </button>

                        {showInternOptional && (
                          <div className="space-y-4 border-t border-[#E5DFD0] p-4">
                            <div>
                              <Label htmlFor="app-exp">
                                Research Experience (Optional)
                              </Label>
                              <Textarea
                                id="app-exp"
                                rows={2}
                                value={priorExperience}
                                onChange={(e) =>
                                  setPriorExperience(e.target.value)
                                }
                                placeholder="Prior coursework, thesis work, projects, or publications (if any)..."
                              />
                            </div>

                            <div>
                              <Label htmlFor="app-interests">
                                Research Interests (Optional)
                              </Label>
                              <Input
                                id="app-interests"
                                value={researchInterests}
                                onChange={(e) =>
                                  setResearchInterests(e.target.value)
                                }
                                placeholder="Key domains, methodologies, or questions"
                              />
                            </div>

                            <div>
                              <Label htmlFor="app-motivation">
                                Biography / Statement of Interest (Optional)
                              </Label>
                              <Textarea
                                id="app-motivation"
                                rows={3}
                                value={statementOfInterest}
                                onChange={(e) =>
                                  setStatementOfInterest(e.target.value)
                                }
                                placeholder="Tell us briefly about yourself and your goals (optional)..."
                              />
                            </div>

                            {/* Track selection */}
                            <div className="space-y-3 rounded-xl border border-[#E5DFD0] bg-white p-4">
                              <Label>Research Track Selection (Optional)</Label>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSubmissionMode('existing_project')
                                  }
                                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                                    submissionMode === 'existing_project'
                                      ? 'border-[#0B1F4B] bg-[#0B1F4B] text-[#FAF9F5]'
                                      : 'border-[#D9D1BF] bg-white text-[#475569]'
                                  }`}
                                >
                                  Select Existing Project
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSubmissionMode('own_idea')}
                                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                                    submissionMode === 'own_idea'
                                      ? 'border-[#0B1F4B] bg-[#0B1F4B] text-[#FAF9F5]'
                                      : 'border-[#D9D1BF] bg-white text-[#475569]'
                                  }`}
                                >
                                  Submit My Own Idea
                                </button>
                              </div>

                              {submissionMode === 'existing_project' ? (
                                <Select
                                  id="app-project"
                                  value={projectId}
                                  onChange={(e) => setProjectId(e.target.value)}
                                >
                                  <option value="">
                                    General Interdisciplinary Placement
                                  </option>
                                  {projects.map((p) => (
                                    <option key={p.id} value={String(p.id)}>
                                      [{p.domain}] {p.title}
                                    </option>
                                  ))}
                                </Select>
                              ) : (
                                <div className="space-y-3">
                                  <Input
                                    id="app-idea-title"
                                    value={customIdeaTitle}
                                    onChange={(e) =>
                                      setCustomIdeaTitle(e.target.value)
                                    }
                                    placeholder="Working title of your proposed idea"
                                  />
                                  <Textarea
                                    id="app-idea-abs"
                                    rows={2}
                                    value={customIdeaAbstract}
                                    onChange={(e) =>
                                      setCustomIdeaAbstract(e.target.value)
                                    }
                                    placeholder="Brief abstract & problem statement..."
                                  />
                                </div>
                              )}
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                              <div>
                                <Label htmlFor="app-skills">
                                  Relevant Skills (Optional)
                                </Label>
                                <Input
                                  id="app-skills"
                                  value={relevantSkills}
                                  onChange={(e) =>
                                    setRelevantSkills(e.target.value)
                                  }
                                  placeholder="Python, LaTeX, R, Literature Synthesis..."
                                />
                              </div>
                              <div>
                                <Label htmlFor="app-avail">
                                  Weekly Availability (Optional)
                                </Label>
                                <Input
                                  id="app-avail"
                                  value={weeklyAvailability}
                                  onChange={(e) =>
                                    setWeeklyAvailability(e.target.value)
                                  }
                                />
                              </div>
                              <div>
                                <Label htmlFor="app-cv">
                                  CV / Resume Link (Optional)
                                </Label>
                                <Input
                                  id="app-cv"
                                  type="url"
                                  value={cvUrl}
                                  onChange={(e) => setCvUrl(e.target.value)}
                                  placeholder="https://..."
                                />
                              </div>
                              <div>
                                <Label htmlFor="app-portfolio">
                                  Portfolio / GitHub / ORCID (Optional)
                                </Label>
                                <Input
                                  id="app-portfolio"
                                  type="url"
                                  value={portfolioUrl}
                                  onChange={(e) =>
                                    setPortfolioUrl(e.target.value)
                                  }
                                  placeholder="https://..."
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Programme Policy Consent */}
                      <div className="rounded-xl border border-[#E5DFD0] bg-[#FAF8F2] p-4">
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={policyConsent}
                            onChange={(e) => setPolicyConsent(e.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-[#0B1F4B]"
                          />
                          <span className="text-xs leading-relaxed text-[#334155]">
                            I consent to the Eerevna Labs Research Integrity
                            Charter, data privacy standards, and credential
                            issuance rules.
                          </span>
                        </label>
                      </div>

                      {formError && (
                        <p
                          role="alert"
                          className="text-xs font-medium text-[#B91C1C]"
                        >
                          {formError}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Button type="submit" disabled={submitting} size="lg">
                          {submitting ? 'Submitting...' : 'Submit Registration'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={submitting}
                          onClick={() => void submitApplication(true)}
                        >
                          <Save className="h-4 w-4" />
                          Save as Draft
                        </Button>
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </section>
    </PublicLayout>
  );
}
