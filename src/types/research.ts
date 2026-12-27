export const RESEARCH_STAGES = [
  'Proposed',
  'Literature Review',
  'Experimentation',
  'Analysis',
  'Manuscript Preparation',
  'Under Review',
  'Completed',
] as const;

export type ResearchStage = (typeof RESEARCH_STAGES)[number];

export const RESEARCH_DOMAINS = [
  'AI',
  'Digital Forensics',
  'Finance',
  'Computer Science',
  'Engineering',
  'Interdisciplinary',
] as const;

export type ResearchDomain = (typeof RESEARCH_DOMAINS)[number];

export const APPLICATION_STATUSES = [
  'Open',
  'Closing Soon',
  'Closed',
  'Draft Only',
] as const;

export type ProjectApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export type UserRole = 'intern' | 'researcher' | 'admin';

export const RESEARCHER_CATEGORIES = [
  'Independent Researcher',
  'Independent Publisher',
  'Student Researcher',
  'Academic Researcher',
  'Professor or Faculty',
  'Doctoral Researcher',
  'Research Laboratory',
  'University or Institution',
  'Corporate Research Team',
  'Research Organization',
  'Interdisciplinary Research Group',
] as const;

export type ResearcherCategory = (typeof RESEARCHER_CATEGORIES)[number];

export const INDEPENDENT_RESEARCHER_CATEGORIES: readonly ResearcherCategory[] = [
  'Independent Researcher',
  'Independent Publisher',
  'Student Researcher',
];

export function isOrganizationAssociatedCategory(
  category: string | null | undefined,
): boolean {
  if (!category) return false;
  return !INDEPENDENT_RESEARCHER_CATEGORIES.includes(
    category as ResearcherCategory,
  );
}

export const RESEARCH_OUTPUT_TYPES = [
  'Research Paper',
  'Thesis',
  'Book',
  'Technical Framework',
  'Dataset',
  'Software Prototype',
  'Review Article',
  'Case Study',
] as const;

export type ResearchOutputType = (typeof RESEARCH_OUTPUT_TYPES)[number];

export const PROJECT_VISIBILITIES = [
  'Private',
  'Invite Only',
  'Internal Community',
  'Public',
] as const;

export type ProjectVisibility = (typeof PROJECT_VISIBILITIES)[number];

export const PROJECT_APPROVAL_STATES = [
  'Draft',
  'Submitted for Approval',
  'Approved',
  'Changes Requested',
] as const;

export type ProjectApprovalState = (typeof PROJECT_APPROVAL_STATES)[number];

export const CONFIDENTIALITY_CLASSIFICATIONS = [
  'Public Open Science',
  'Internal Consortium',
  'Embargoed Pre-Publication',
  'Confidential / Restricted',
] as const;

export type ConfidentialityClassification =
  (typeof CONFIDENTIALITY_CLASSIFICATIONS)[number];

export const CREDIT_ROLES = [
  'Conceptualization',
  'Methodology',
  'Investigation',
  'Software',
  'Data Curation',
  'Analysis',
  'Visualization',
  'Writing',
  'Supervision',
] as const;

export type CreditRole = (typeof CREDIT_ROLES)[number];

export const PROJECT_WORKSPACE_RECORD_TYPES = [
  'milestone',
  'document',
  'discussion',
  'literature',
  'experiment',
  'manuscript',
  'activity',
] as const;

export type ProjectWorkspaceRecordType =
  (typeof PROJECT_WORKSPACE_RECORD_TYPES)[number];

export const BOOK_MANUSCRIPT_STATUSES = [
  'Proposal',
  'Outline Approved',
  'Drafting',
  'Editorial Review',
  'Production',
  'Published',
] as const;

export type BookManuscriptStatus = (typeof BOOK_MANUSCRIPT_STATUSES)[number];

export const CHAPTER_EDITORIAL_STATUSES = [
  'Planned',
  'Assigned',
  'Drafting',
  'Under Editorial Review',
  'Revisions Requested',
  'Approved',
] as const;

export type ChapterEditorialStatus = (typeof CHAPTER_EDITORIAL_STATUSES)[number];

export const INTERNSHIP_APPLICATION_STATES = [
  'Draft',
  'Submitted',
  'Under Review',
  'Interview Requested',
  'Accepted',
  'Waitlisted',
  'Rejected',
  'Enrolled',
] as const;

export type ApplicantSubmissionStatus =
  (typeof INTERNSHIP_APPLICATION_STATES)[number];

export const TASK_STATUSES = [
  'Assigned',
  'In Progress',
  'Submitted',
  'Under Review',
  'Revision Required',
  'Approved',
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const IDEA_VISIBILITIES = [
  'Private',
  'Shared with Mentor',
  'Approved for Public Discovery',
] as const;

export type IdeaVisibility = (typeof IDEA_VISIBILITIES)[number];

export const WORKSPACE_ITEM_TYPES = [
  'literature',
  'note',
  'hypothesis',
  'experiment',
  'dataset',
  'citation',
  'manuscript',
  'weekly_report',
] as const;

export type WorkspaceItemType = (typeof WORKSPACE_ITEM_TYPES)[number];

export const CREDENTIAL_DOCUMENT_TYPES = [
  'Completion Certificate',
  'Offer Letter',
  'Letter of Appreciation',
  'Recommendation Letter',
  'Milestone Attestation',
] as const;

export type CredentialDocumentType = (typeof CREDENTIAL_DOCUMENT_TYPES)[number];

export const INTERNSHIP_ACTIVITIES = [
  'Research discussions',
  'Thesis reviews',
  'Literature reviews',
  'Research paper analysis',
  'Experiments',
  'Academic writing',
  'Task follow-ups',
  'Individual mentor progress review',
] as const;

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  isVerifiedResearcher: boolean;
  publicInternConsent: boolean;
  publicResearcherConsent: boolean;
  hallNominationStatus: 'None' | 'Requested' | 'Nominated' | 'Approved';
  hallNominationNote: string | null;
  affiliationNote: string | null;
  bio: string | null;
  domains: string[];
  internDistinction: string | null;
  // Researcher registration & verification metadata
  country: string | null;
  professionalTitle: string | null;
  researcherCategory: string | null;
  highestQualification: string | null;
  specialization: string | null;
  researchExperience: string | null;
  researchInterests: string | null;
  cvUrl: string | null;
  portfolioUrl: string | null;
  publicationsSummary: string | null;
  organizationName: string | null;
  organizationWebsite: string | null;
  department: string | null;
  professionalDesignation: string | null;
  affiliationProofUrl: string | null;
  researcherVerificationStatus:
    | 'Not Applied'
    | 'Pending Review'
    | 'Verified'
    | 'Changes Requested';
  affiliationVerificationStatus:
    | 'Not Required'
    | 'Pending Review'
    | 'Verified'
    | 'Rejected';
  verificationNotes: string | null;
  // Academic identity links
  orcidUrl: string | null;
  zenodoUrl: string | null;
  researchGateUrl: string | null;
  academiaUrl: string | null;
  googleScholarUrl: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  arxivUrl?: string | null;
  roleLockedAt?: string | null;
  emailVerified?: boolean;
  accountStatus?: 'Active' | 'Restricted' | 'Suspended';
  restrictionReason?: string | null;
  hallPhotoUrl?: string | null;
  hallAchievementSummary?: string | null;
  deletionRequestedAt?: string | null;
  deletionReason?: string | null;
  createdAt: string;
}

export interface InternshipCohortConfig {
  id: number;
  title: string;
  durationMonths: number;
  mode: string;
  sessionDays: string;
  sessionTime: string;
  cohortStartDate: string;
  cohortEndDate: string;
  feeStructure: string;
  stipendStatus: string;
  isActive: boolean;
  updatedAt: string;
}

export interface ResearchProject {
  id: number;
  slug: string;
  title: string;
  domain: ResearchDomain;
  abstract: string;
  keywords?: string | null;
  problemStatement?: string | null;
  objectives?: string | null;
  hypothesis?: string | null;
  expectedOutcomes?: string | null;
  stage: ResearchStage;
  projectDuration?: string | null;
  requiredSkills?: string | null;
  workload?: string | null;
  fundingStipendStatus?: string | null;
  ethicsRequirements?: string | null;
  confidentialityClassification?: ConfidentialityClassification | string | null;
  ipTerms?: string | null;
  collaborationExpectations?: string | null;
  outputTypes?: string[];
  visibility?: ProjectVisibility;
  approvalStatus?: ProjectApprovalState;
  adminApprovalNote?: string | null;
  leadResearcherId: number | null;
  researcherDisplay: string;
  internshipDuration: string;
  eligibility: string;
  capacity: number;
  filledSeats: number;
  applicationStatus: ProjectApplicationStatus;
  isDraft: boolean;
  isFounderProject: boolean;
  methodologyNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectWorkspaceVersion {
  version: number;
  recordedAt: string;
  editorName: string;
  note: string;
}

export interface ProjectWorkspaceRecord {
  id: number;
  projectId: number;
  authorUserId: number;
  authorName: string;
  recordType: ProjectWorkspaceRecordType;
  title: string;
  content: string;
  status: string;
  dueDate: string | null;
  attachmentUrl: string | null;
  versionNumber: number;
  versionHistory: ProjectWorkspaceVersion[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectCollaborator {
  id: number;
  projectId: number;
  projectTitle?: string;
  invitedByUserId: number;
  inviteeEmail: string;
  inviteeUserId: number | null;
  roleLabel: string;
  status: 'Invited' | 'Accepted' | 'Declined';
  createdAt: string;
}

export interface CreditContributionRecord {
  id: number;
  projectId: number;
  projectTitle?: string;
  contributorUserId: number;
  contributorName: string;
  recordedByUserId: number;
  creditRoles: CreditRole[];
  contributionSummary: string;
  evidenceUrl: string | null;
  researcherAcknowledged: boolean;
  internAcknowledged: boolean;
  authorshipAgreementStatus: 'Pending Agreement' | 'Agreed' | 'Disputed';
  authorshipOrderNote: string | null;
  disputeStatus: 'None' | 'Open' | 'Under Mediation' | 'Resolved';
  disputeReason: string | null;
  disputeResolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookChapterRecord {
  id: number;
  bookId: number;
  chapterNumber: number;
  title: string;
  assignedUserId: number | null;
  assignedAuthorName: string;
  abstract: string;
  manuscriptUrl: string | null;
  referencesText: string;
  editorialStatus: ChapterEditorialStatus;
  editorialFeedback: string | null;
  wordCount: number;
  updatedAt: string;
}

export interface BookProjectRecord {
  id: number;
  leadResearcherId: number;
  leadResearcherName?: string;
  linkedProjectId: number | null;
  title: string;
  subtitle: string | null;
  domain: ResearchDomain;
  synopsis: string;
  targetPublisher: string | null;
  isbnOrMetadata: string | null;
  referencesText: string;
  manuscriptStatus: BookManuscriptStatus;
  editorialNotes: string | null;
  chapters: BookChapterRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface CredentialRecommendationRecord {
  id: number;
  projectId: number | null;
  projectTitle?: string | null;
  internUserId: number;
  internName?: string;
  recommendedByUserId: number;
  recommendedByName?: string;
  documentCategory: CredentialDocumentType;
  rationale: string;
  status: 'Pending Admin' | 'Issued' | 'Declined';
  createdAt: string;
}

export interface InternshipApplication {
  id: number;
  userId: number;
  projectId: number | null;
  cohortId: number | null;
  assignedMentorId: number | null;
  assignedMentorName?: string | null;
  projectTitle?: string | null;
  projectDomain?: string | null;
  projectStage?: ResearchStage | null;
  applicantName: string;
  applicantEmail: string;
  phone: string | null;
  education: string | null;
  institution: string | null;
  qualification: string | null;
  specialization: string | null;
  researchInterests: string | null;
  submissionMode: 'existing_project' | 'own_idea';
  customIdeaTitle: string | null;
  customIdeaAbstract: string | null;
  applicantRole: string;
  academicBackground: string;
  preferredDuration: string;
  relevantSkills: string | null;
  priorExperience: string | null;
  weeklyAvailability: string | null;
  statementOfInterest: string;
  cvUrl: string | null;
  portfolioUrl: string | null;
  policyConsent: boolean;
  shortlisted?: boolean;
  interviewScheduledAt?: string | null;
  enrollmentApprovalRequested?: boolean;
  enrollmentRequestNote?: string | null;
  status: ApplicantSubmissionStatus;
  reviewerNote: string | null;
  enrolledAt: string | null;
  targetEndDate: string | null;
  createdAt: string;
}

export interface TaskRubricCriterion {
  criterion: string;
  maxScore: number;
  score: number | null;
  comment?: string;
}

export interface TaskVersionEntry {
  version: number;
  submittedAt: string;
  submissionLink: string;
  notes: string;
  statusAtSnapshot: string;
}

export interface InternTask {
  id: number;
  internUserId: number;
  internName?: string;
  mentorUserId: number | null;
  mentorName?: string;
  projectId: number | null;
  projectTitle?: string | null;
  title: string;
  description: string;
  objectives: string;
  deadline: string;
  priority: TaskPriority;
  status: TaskStatus;
  attachmentUrl: string | null;
  submissionLink: string | null;
  submissionNotes: string | null;
  rubric: TaskRubricCriterion[];
  mentorComments: string | null;
  versionHistory: TaskVersionEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceItem {
  id: number;
  userId: number;
  projectId: number | null;
  itemType: WorkspaceItemType;
  title: string;
  content: string;
  metadata: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface SharedResource {
  id: number;
  uploadedByUserId: number;
  uploaderName: string;
  uploaderRole: string;
  projectId: number | null;
  targetInternId: number | null;
  title: string;
  category: string;
  resourceUrl: string;
  description: string;
  direction: 'Researcher to Intern' | 'Intern to Researcher';
  createdAt: string;
}

export interface IdeaVersionEntry {
  version: number;
  recordedAt: string;
  title: string;
  summaryNote: string;
}

export interface ResearchIdea {
  id: number;
  userId: number;
  authorName?: string;
  title: string;
  abstract: string;
  researchProblem: string;
  hypothesis: string;
  methodology: string;
  expectedOutcomes: string;
  referencesText: string;
  collaborationPreferences: string;
  visibility: IdeaVisibility;
  adminDiscoveryApproved: boolean;
  versionNumber: number;
  versionHistory: IdeaVersionEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface InternContribution {
  id: number;
  userId: number;
  projectId: number | null;
  contributionType: string;
  title: string;
  description: string;
  artifactUrl: string | null;
  status: 'Logged' | 'Approved';
  createdAt: string;
}

export interface ResearchJournalEntry {
  id: number;
  userId: number;
  projectId: number | null;
  entryDate: string;
  title: string;
  reflections: string;
  blockers: string | null;
  nextSteps: string | null;
  mentorShared: boolean;
  createdAt: string;
}

export interface CohortSession {
  id: number;
  projectId?: number | null;
  proposedByUserId?: number | null;
  approvalStatus?: 'Approved' | 'Proposed' | 'Declined';
  maxCapacity?: number;
  title: string;
  sessionDay: 'Friday' | 'Sunday';
  sessionDate: string;
  startTimeIst: string;
  endTimeIst: string;
  timezone: string;
  activityType: string;
  agenda: string;
  meetingLink: string | null;
  hostName: string;
  individualReviewSlots: boolean;
  myAttendanceStatus?: 'Present' | 'Excused' | 'Absent' | null;
  myReviewNote?: string | null;
  createdAt: string;
}

export interface PortalNotification {
  id: number;
  userId: number;
  category: string;
  title: string;
  message: string;
  isRead: boolean;
  linkTab: string | null;
  createdAt: string;
}

export interface SupportTicket {
  id: number;
  userId: number;
  userName?: string;
  userEmail?: string;
  subject: string;
  category: string;
  message: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  adminReply: string | null;
  createdAt: string;
}

export interface PublicationOrBook {
  id: number;
  entryType: 'Publication' | 'Book' | 'Library Brief';
  title: string;
  domain: ResearchDomain;
  summary: string;
  stage: ResearchStage;
  contributorLabel: string;
  targetRelease: string | null;
  isDraft: boolean;
  isVerified: boolean;
  visibility?: 'Public' | 'Internal' | 'Hidden';
  createdAt: string;
}

export interface LiveDiscussion {
  id: number;
  title: string;
  domain: ResearchDomain;
  topicSummary: string;
  scheduledAt: string;
  format: string;
  hostLabel: string;
  isDraft: boolean;
  registrationOpen: boolean;
  createdAt: string;
}

export interface CredentialRecord {
  id: number;
  userId?: number | null;
  verificationCode: string;
  holderName: string;
  credentialType: string;
  documentCategory?: string;
  projectTitle: string;
  domain: string;
  issuedAt: string;
  status: 'Verified' | 'Revoked' | 'Expired';
  notes: string | null;
  expiresAt?: string | null;
  revokedAt?: string | null;
  revocationReason?: string | null;
  auditHistory?: Array<{
    action: string;
    actorEmail: string;
    reason?: string | null;
    timestamp: string;
  }>;
}

export interface ContactInquiry {
  id: number;
  name: string;
  email: string;
  category: string;
  organization: string | null;
  message: string;
  status: 'New' | 'Reviewed' | 'Archived';
  createdAt: string;
}

export interface PlatformAnalytics {
  totalProjects: number;
  draftProjects: number;
  publishedProjects: number;
  openInternships: number;
  totalApplications: number;
  verifiedResearchers: number;
  consentedInterns: number;
  verifiedCredentials: number;
  byDomain: Array<{ domain: string; count: number }>;
  byStage: Array<{ stage: string; count: number }>;
}

export interface StaffSessionInfo {
  id: number;
  mfaVerified: boolean;
  lastReauthAt: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: string;
  revokedAt: string | null;
  lastActiveAt: string;
  createdAt: string;
  isCurrent?: boolean;
}

export interface AuditLogEntry {
  id: number;
  actorUserId: number | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string | null;
  severity: 'info' | 'warning' | 'critical';
  ipAddress: string | null;
  metadata: Record<string, unknown>;
  previousHash: string;
  entryHash: string;
  createdAt: string;
}

export interface PlatformPolicyConfig {
  id: number;
  admissionCriteria: string;
  defaultFee3m: string;
  defaultFee6m: string;
  paymentRequired: boolean;
  pricingApprovedByAdmin: boolean;
  paymentProviderConfigured: boolean;
  paymentProviderName: string;
  livePaymentsEnabled: boolean;
  refundPolicy: string;
  stipendDeclarationPolicy: string;
  completionMinAttendancePct: number;
  completionMinApprovedTasks: number;
  completionCriteriaNotes: string;
  dataRetentionDays: number;
  sessionMaxHours: number;
  reauthWindowMinutes: number;
  updatedAt: string;
}

export interface CmsContentBlock {
  id: number;
  blockKey: string;
  section: string;
  title: string;
  body: string;
  isPublished: boolean;
  updatedByEmail: string;
  updatedAt: string;
}

export interface FinanceRecord {
  id: number;
  userId: number | null;
  cohortId: number | null;
  recordType: 'Fee Schedule' | 'Fee Waiver' | 'Stipend Declaration' | 'Payment Record';
  title: string;
  amountLabel: string;
  currency: string;
  status: string;
  policyNote: string | null;
  approvedByAdmin: boolean;
  createdAt: string;
}

export interface ComplaintDisputeRecord {
  id: number;
  reporterUserId: number | null;
  reporterName: string;
  reporterEmail: string;
  category: string;
  subject: string;
  details: string;
  status: 'Open' | 'Under Investigation' | 'Mediation' | 'Resolved' | 'Dismissed';
  resolutionNotes: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface EthicsReviewRecord {
  id: number;
  projectId: number;
  projectTitle?: string;
  projectDomain?: string;
  researcherDisplay?: string;
  reviewStatus: 'Pending Review' | 'Approved' | 'Conditions Required' | 'Rejected';
  confidentialityTier: string;
  dataProtectionCompliant: boolean;
  humanSubjectsCleared: boolean;
  ethicsOfficerNotes: string | null;
  reviewedAt: string | null;
  updatedAt: string;
}

export interface PrivacyRequestRecord {
  id: number;
  userId: number;
  userEmail: string;
  requestType: 'Data Export' | 'Account Deletion';
  reason: string | null;
  status: 'Pending' | 'Completed' | 'Rejected';
  adminNotes: string | null;
  createdAt: string;
  processedAt: string | null;
}

export interface ProtectedDocumentRecord {
  id: number;
  ownerUserId: number;
  projectId: number | null;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  confidentialityLevel: string;
  uploadedAt: string;
}

export const RESEARCH_INTELLIGENCE_MODES = [
  'Research problem refinement',
  'Literature review assistance',
  'Research paper summarization',
  'Hypothesis development',
  'Research methodology suggestions',
  'Citation formatting',
  'Manuscript structure suggestions',
  'Research gap exploration',
  'Weekly progress summaries',
  'Mentor feedback organization',
  'Book chapter planning',
] as const;

export type ResearchIntelligenceMode =
  (typeof RESEARCH_INTELLIGENCE_MODES)[number];

export interface ResearchIntelligenceResponse {
  mode: ResearchIntelligenceMode;
  model: string;
  classificationBanner: string;
  sourceValidationWarning: string;
  summary: string;
  structuredSuggestions: Array<{
    heading: string;
    detail: string;
    verificationStep: string;
  }>;
  unverifiedReferenceLeads: Array<{
    citationDraft: string;
    verificationStatus: 'Unverified AI Suggestion — Must Validate Primary Source';
  }>;
  nextHumanReviewChecklist: string[];
  promptInjectionNotice: string | null;
  loggedAt: string;
}

export interface KnowledgeGraphNode {
  id: string;
  kind: 'domain' | 'project' | 'researcher' | 'publication' | 'contribution' | 'reference';
  label: string;
  subtitle: string;
  domain?: string;
  visibility: 'Public' | 'Authorized';
  meta?: Record<string, string | number | boolean | null>;
}

export interface KnowledgeGraphEdge {
  id: string;
  source: string;
  target: string;
  relation: string;
}

export interface ResearchIntegrityRecord {
  id: number;
  projectId: number | null;
  projectTitle?: string | null;
  userId: number;
  userName?: string;
  recordType:
    | 'Ethics Declaration'
    | 'Confidentiality Agreement'
    | 'Authorship Agreement'
    | 'Conflict of Interest'
    | 'Plagiarism Review'
    | 'Misconduct Report';
  title: string;
  declarationText: string;
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Approved' | 'Flagged' | 'Resolved';
  requiresHumanSubjectsClearance: boolean;
  requiresSensitiveDataClearance: boolean;
  plagiarismSimilarityPct: number | null;
  reviewerNotes: string | null;
  acknowledgedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CompletionEligibilityReport {
  userId: number;
  eligible: boolean;
  attendancePct: number;
  requiredAttendancePct: number;
  approvedTasksCount: number;
  requiredApprovedTasks: number;
  presentSessions: number;
  totalSessions: number;
  hasCreditContribution: boolean;
  integrityCompliant: boolean;
  blockers: string[];
  policyNotice: string;
  calculatedAt: string;
}

export interface BillingPlanRecord {
  id: number;
  planKey: string;
  audience: 'Intern' | 'Researcher' | 'Organization';
  name: string;
  description: string;
  amountLabel: string;
  currency: string;
  billingPeriod: string;
  entitlements: string[];
  isFree: boolean;
  isApprovedByAdmin: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationStatusItem {
  key: string;
  name: string;
  status: 'Configured' | 'Not Configured' | 'Policy Locked';
  description: string;
  requiredEnvVars: string[];
}


