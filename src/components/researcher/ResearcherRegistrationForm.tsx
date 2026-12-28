import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  Button,
  Input,
  Label,
  Select,
  Textarea,
} from '../ui/Primitives.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useRouter } from '../../context/RouterContext.tsx';
import { authFetch } from '../../lib/firebase.ts';
import { isNonJsonApiResponse } from '../../lib/localProfileStore.ts';
import {
  isOrganizationAssociatedCategory,
  RESEARCHER_CATEGORIES,
  type ResearcherCategory,
} from '../../types/research.ts';

export function ResearcherRegistrationForm({
  embeddedInPortal = false,
}: {
  embeddedInPortal?: boolean;
}) {
  const { profile, refreshProfile, updateLocalProfile } = useAuth();
  const { navigate } = useRouter();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [country, setCountry] = useState(profile?.country || '');
  const [professionalTitle, setProfessionalTitle] = useState(
    profile?.professionalTitle || '',
  );
  const [researcherCategory, setResearcherCategory] =
    useState<ResearcherCategory>(
      (profile?.researcherCategory as ResearcherCategory) ||
        'Independent Researcher',
    );
  const [highestQualification, setHighestQualification] = useState(
    profile?.highestQualification || '',
  );
  const [specialization, setSpecialization] = useState(
    profile?.specialization || '',
  );
  const [researchExperience, setResearchExperience] = useState(
    profile?.researchExperience || '',
  );
  const [researchInterests, setResearchInterests] = useState(
    profile?.researchInterests || '',
  );
  const [bio, setBio] = useState(profile?.bio || '');
  const [cvUrl, setCvUrl] = useState(profile?.cvUrl || '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile?.portfolioUrl || '');
  const [publicationsSummary, setPublicationsSummary] = useState(
    profile?.publicationsSummary || '',
  );
  const [orcidUrl, setOrcidUrl] = useState(profile?.orcidUrl || '');
  const [googleScholarUrl, setGoogleScholarUrl] = useState(
    profile?.googleScholarUrl || '',
  );
  const [researchGateUrl, setResearchGateUrl] = useState(
    profile?.researchGateUrl || '',
  );
  const [zenodoUrl, setZenodoUrl] = useState(profile?.zenodoUrl || '');
  const [academiaUrl, setAcademiaUrl] = useState(profile?.academiaUrl || '');
  const [githubUrl, setGithubUrl] = useState(profile?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile?.linkedinUrl || '');

  // Conditional organization fields
  const [organizationName, setOrganizationName] = useState(
    profile?.organizationName || '',
  );
  const [organizationWebsite, setOrganizationWebsite] = useState(
    profile?.organizationWebsite || '',
  );
  const [department, setDepartment] = useState(profile?.department || '');
  const [professionalDesignation, setProfessionalDesignation] = useState(
    profile?.professionalDesignation || '',
  );
  const [affiliationProofUrl, setAffiliationProofUrl] = useState(
    profile?.affiliationProofUrl || '',
  );
  const [publicResearcherConsent, setPublicResearcherConsent] = useState(
    Boolean(profile?.publicResearcherConsent),
  );

  const [submitting, setSubmitting] = useState(false);
  const [showOptional, setShowOptional] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName((v) => v || profile.fullName || '');
    setCountry((v) => v || profile.country || '');
    setProfessionalTitle((v) => v || profile.professionalTitle || '');
    if (profile.researcherCategory) {
      setResearcherCategory(profile.researcherCategory as ResearcherCategory);
    }
    setHighestQualification((v) => v || profile.highestQualification || '');
    setSpecialization((v) => v || profile.specialization || '');
    setResearchExperience((v) => v || profile.researchExperience || '');
    setResearchInterests((v) => v || profile.researchInterests || '');
    setBio((v) => v || profile.bio || '');
    setCvUrl((v) => v || profile.cvUrl || '');
    setPortfolioUrl((v) => v || profile.portfolioUrl || '');
    setPublicationsSummary((v) => v || profile.publicationsSummary || '');
    setOrcidUrl((v) => v || profile.orcidUrl || '');
    setGoogleScholarUrl((v) => v || profile.googleScholarUrl || '');
    setResearchGateUrl((v) => v || profile.researchGateUrl || '');
    setZenodoUrl((v) => v || profile.zenodoUrl || '');
    setAcademiaUrl((v) => v || profile.academiaUrl || '');
    setGithubUrl((v) => v || profile.githubUrl || '');
    setLinkedinUrl((v) => v || profile.linkedinUrl || '');
    setOrganizationName((v) => v || profile.organizationName || '');
    setOrganizationWebsite((v) => v || profile.organizationWebsite || '');
    setDepartment((v) => v || profile.department || '');
    setProfessionalDesignation(
      (v) => v || profile.professionalDesignation || '',
    );
    setAffiliationProofUrl((v) => v || profile.affiliationProofUrl || '');
    setPublicResearcherConsent(Boolean(profile.publicResearcherConsent));
  }, [profile]);

  const requiresOrg = isOrganizationAssociatedCategory(researcherCategory);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSubmittedNotice(null);

    const payload = {
      fullName,
      country,
      professionalTitle,
      researcherCategory,
      highestQualification,
      specialization,
      researchExperience: researchExperience.trim() || null,
      researchInterests: researchInterests.trim() || null,
      bio: bio.trim() || null,
      cvUrl: cvUrl || null,
      portfolioUrl: portfolioUrl || null,
      publicationsSummary: publicationsSummary || null,
      orcidUrl: orcidUrl || null,
      googleScholarUrl: googleScholarUrl || null,
      researchGateUrl: researchGateUrl || null,
      zenodoUrl: zenodoUrl || null,
      academiaUrl: academiaUrl || null,
      githubUrl: githubUrl || null,
      linkedinUrl: linkedinUrl || null,
      organizationName: requiresOrg ? organizationName : null,
      organizationWebsite: requiresOrg ? organizationWebsite || null : null,
      department: requiresOrg ? department || null : null,
      professionalDesignation: requiresOrg ? professionalDesignation : null,
      affiliationProofUrl: requiresOrg ? affiliationProofUrl || null : null,
      publicResearcherConsent,
    };

    try {
      const res = await authFetch('/api/researcher/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (isNonJsonApiResponse(res)) {
        updateLocalProfile({
          ...payload,
          role: 'researcher',
          researcherVerificationStatus: 'Pending Review',
          affiliationVerificationStatus: requiresOrg
            ? 'Pending Review'
            : 'Not Required',
        });
        setSubmittedNotice(
          'Researcher registration saved locally (Pending Review). Your profile is ready in this browser while the backend database is being connected.',
        );
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.error || 'Could not submit researcher registration.',
        );
      }
      await refreshProfile();
      setSubmittedNotice(
        `Registration submitted (${data.registrationStatus}). You can add or update optional details like biography, research experience, and links anytime later from your portal.`,
      );
    } catch (err) {
      if (err instanceof SyntaxError || err instanceof TypeError) {
        updateLocalProfile({
          ...payload,
          role: 'researcher',
          researcherVerificationStatus: 'Pending Review',
          affiliationVerificationStatus: requiresOrg
            ? 'Pending Review'
            : 'Not Required',
        });
        setSubmittedNotice(
          'Researcher registration saved locally (Pending Review). Backend database connection is not yet configured on this host.',
        );
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit researcher registration.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!profile) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Verification Status Banner */}
      {profile.researcherVerificationStatus &&
        profile.researcherVerificationStatus !== 'Not Applied' && (
          <div
            className={`rounded-xl border p-4 text-xs space-y-1.5 ${
              profile.researcherVerificationStatus === 'Verified'
                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                : profile.researcherVerificationStatus === 'Changes Requested'
                  ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                  : 'border-[#BAE6FD] bg-[#F0F9FF] text-[#075985]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono font-medium">
                {profile.researcherVerificationStatus === 'Verified' ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <Clock className="h-4 w-4" />
                )}
                Identity Verification: {profile.researcherVerificationStatus}
                {' · '}Affiliation:{' '}
                {profile.affiliationVerificationStatus || 'Not Required'}
              </span>
              {!embeddedInPortal &&
                (profile.role === 'researcher' || profile.role === 'admin') && (
                  <Button
                    size="sm"
                    onClick={() => navigate('/portal/researcher')}
                  >
                    Open Researcher Portal
                  </Button>
                )}
            </div>
            {profile.verificationNotes && (
              <p className="leading-relaxed">
                <strong>Administrator Review Notes:</strong>{' '}
                {profile.verificationNotes}
              </p>
            )}
          </div>
        )}

      {submittedNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-xs text-[#166534]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{submittedNotice}</p>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
        <p className="text-xs leading-relaxed text-[#475569]">
          Only core details are required to register. Research experience,
          interests, biography, and academic links are optional and can be added
          anytime after sign in.
        </p>

        {/* Core Required Identity */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="rr-name">Full Name *</Label>
            <Input
              id="rr-name"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="rr-email">Email (Verified Account)</Label>
            <Input id="rr-email" disabled value={profile.email} />
          </div>
          <div>
            <Label htmlFor="rr-country">Country *</Label>
            <Input
              id="rr-country"
              required
              minLength={2}
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="e.g. India, United Kingdom, Germany"
            />
          </div>
          <div>
            <Label htmlFor="rr-title">Professional Title *</Label>
            <Input
              id="rr-title"
              required
              minLength={2}
              value={professionalTitle}
              onChange={(e) => setProfessionalTitle(e.target.value)}
              placeholder="e.g. Independent Scholar, Assistant Professor"
            />
          </div>
        </div>

        {/* Account Category Selector */}
        <div className="rounded-xl border border-[#E5DFD0] bg-[#FAF9F5] p-4 space-y-4">
          <div>
            <Label htmlFor="rr-category">Researcher Account Category *</Label>
            <Select
              id="rr-category"
              value={researcherCategory}
              onChange={(e) =>
                setResearcherCategory(e.target.value as ResearcherCategory)
              }
            >
              {RESEARCHER_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>

          {!requiresOrg ? (
            <div className="flex items-start gap-2.5 border-t border-[#E5DFD0] pt-3 text-xs text-[#334155]">
              <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4F91]" />
              <p className="leading-relaxed">
                <strong>Independent Track:</strong> No company, university, or
                employer details required.
              </p>
            </div>
          ) : (
            <div className="space-y-4 border-t border-[#E5DFD0] pt-4">
              <div className="flex items-center gap-2 font-mono text-xs text-[#9A7426]">
                <Building2 className="h-3.5 w-3.5" />
                Institutional Affiliation
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="rr-org-name">Organization Name *</Label>
                  <Input
                    id="rr-org-name"
                    required={requiresOrg}
                    minLength={2}
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="University, Lab, or Organization name"
                  />
                </div>
                <div>
                  <Label htmlFor="rr-desig">Professional Designation *</Label>
                  <Input
                    id="rr-desig"
                    required={requiresOrg}
                    minLength={2}
                    value={professionalDesignation}
                    onChange={(e) => setProfessionalDesignation(e.target.value)}
                    placeholder="e.g. Associate Professor, Lead Scientist"
                  />
                </div>
                <div>
                  <Label htmlFor="rr-org-web">Official Website (Optional)</Label>
                  <Input
                    id="rr-org-web"
                    type="url"
                    value={organizationWebsite}
                    onChange={(e) => setOrganizationWebsite(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <Label htmlFor="rr-dept">Department (Optional)</Label>
                  <Input
                    id="rr-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. Computer Science"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="rr-aff-proof">
                    Affiliation Proof URL (Optional)
                  </Label>
                  <Input
                    id="rr-aff-proof"
                    type="url"
                    value={affiliationProofUrl}
                    onChange={(e) => setAffiliationProofUrl(e.target.value)}
                    placeholder="https://institution.edu/faculty/..."
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Core Required Academic Background */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="rr-qual">Highest Qualification *</Label>
            <Input
              id="rr-qual"
              required
              minLength={2}
              value={highestQualification}
              onChange={(e) => setHighestQualification(e.target.value)}
              placeholder="e.g. Ph.D., M.Tech, M.Sc."
            />
          </div>
          <div>
            <Label htmlFor="rr-spec">Primary Specialization *</Label>
            <Input
              id="rr-spec"
              required
              minLength={2}
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              placeholder="e.g. Applied AI, Digital Forensics"
            />
          </div>
        </div>

        {/* Optional Toggle — Everything from Research Experience onward */}
        <div className="rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]">
          <button
            type="button"
            onClick={() => setShowOptional((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-xs font-semibold text-[#0B1F4B] cursor-pointer"
          >
            <span>
              Additional Details (Optional — can add after sign in)
            </span>
            <span className="shrink-0 font-mono text-[#9A7426]">
              {showOptional ? 'Hide −' : 'Add +'}
            </span>
          </button>

          {showOptional && (
            <div className="space-y-5 border-t border-[#E5DFD0] p-4">
              <div>
                <Label htmlFor="rr-exp">Research Experience (Optional)</Label>
                <Textarea
                  id="rr-exp"
                  rows={2}
                  value={researchExperience}
                  onChange={(e) => setResearchExperience(e.target.value)}
                  placeholder="Summarize years of active inquiry, supervised projects, or editorial roles..."
                />
              </div>

              <div>
                <Label htmlFor="rr-interests">Research Interests (Optional)</Label>
                <Input
                  id="rr-interests"
                  value={researchInterests}
                  onChange={(e) => setResearchInterests(e.target.value)}
                  placeholder="Comma-separated domains and research themes"
                />
              </div>

              <div>
                <Label htmlFor="rr-bio">Professional Biography (Optional)</Label>
                <Textarea
                  id="rr-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Optional concise academic and research biography..."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="rr-cv">CV URL (Optional)</Label>
                  <Input
                    id="rr-cv"
                    type="url"
                    value={cvUrl}
                    onChange={(e) => setCvUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <Label htmlFor="rr-portfolio">Portfolio URL (Optional)</Label>
                  <Input
                    id="rr-portfolio"
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="rr-pubs">
                  Selected Publications / Manuscripts (Optional)
                </Label>
                <Textarea
                  id="rr-pubs"
                  rows={2}
                  value={publicationsSummary}
                  onChange={(e) => setPublicationsSummary(e.target.value)}
                  placeholder="List published works, DOIs, or preprints..."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="rr-orcid">ORCID URL (Optional)</Label>
                  <Input
                    id="rr-orcid"
                    type="url"
                    value={orcidUrl}
                    onChange={(e) => setOrcidUrl(e.target.value)}
                    placeholder="https://orcid.org/..."
                  />
                </div>
                <div>
                  <Label htmlFor="rr-scholar">Google Scholar URL (Optional)</Label>
                  <Input
                    id="rr-scholar"
                    type="url"
                    value={googleScholarUrl}
                    onChange={(e) => setGoogleScholarUrl(e.target.value)}
                    placeholder="https://scholar.google.com/..."
                  />
                </div>
                <div>
                  <Label htmlFor="rr-rg">ResearchGate URL (Optional)</Label>
                  <Input
                    id="rr-rg"
                    type="url"
                    value={researchGateUrl}
                    onChange={(e) => setResearchGateUrl(e.target.value)}
                    placeholder="https://www.researchgate.net/..."
                  />
                </div>
                <div>
                  <Label htmlFor="rr-zenodo">Zenodo URL (Optional)</Label>
                  <Input
                    id="rr-zenodo"
                    type="url"
                    value={zenodoUrl}
                    onChange={(e) => setZenodoUrl(e.target.value)}
                    placeholder="https://zenodo.org/..."
                  />
                </div>
                <div>
                  <Label htmlFor="rr-acad">Academia.edu URL (Optional)</Label>
                  <Input
                    id="rr-acad"
                    type="url"
                    value={academiaUrl}
                    onChange={(e) => setAcademiaUrl(e.target.value)}
                    placeholder="https://independent.academia.edu/..."
                  />
                </div>
                <div>
                  <Label htmlFor="rr-gh">GitHub URL (Optional)</Label>
                  <Input
                    id="rr-gh"
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/..."
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="rr-li">LinkedIn URL (Optional)</Label>
                  <Input
                    id="rr-li"
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://www.linkedin.com/in/..."
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={publicResearcherConsent}
                  onChange={(e) => setPublicResearcherConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0B1F4B]"
                />
                <span className="text-xs leading-relaxed text-[#334155]">
                  I consent to display my verified scholarly profile on the
                  public Eerevna Labs Researchers directory once verified.
                </span>
              </label>
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-[#B91C1C]">
            {error}
          </p>
        )}

        <Button type="submit" disabled={submitting} size="lg">
          {submitting
            ? 'Submitting Registration...'
            : profile.researcherVerificationStatus === 'Verified'
              ? 'Update Researcher Details'
              : 'Complete Researcher Registration'}
        </Button>
      </form>
    </div>
  );
}
