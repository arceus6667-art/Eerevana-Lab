import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull().default(''),
  role: text('role').notNull().default('intern'), // 'intern' | 'researcher' | 'admin'
  isVerifiedResearcher: boolean('is_verified_researcher').notNull().default(false),
  publicInternConsent: boolean('public_intern_consent').notNull().default(false),
  publicResearcherConsent: boolean('public_researcher_consent')
    .notNull()
    .default(false),
  hallNominationStatus: text('hall_nomination_status').notNull().default('None'), // 'None' | 'Requested' | 'Nominated' | 'Approved'
  hallNominationNote: text('hall_nomination_note'),
  affiliationNote: text('affiliation_note'),
  bio: text('bio'),
  domainsCsv: text('domains_csv').notNull().default(''),
  internDistinction: text('intern_distinction'),
  // Researcher registration & verification fields
  country: text('country'),
  professionalTitle: text('professional_title'),
  researcherCategory: text('researcher_category'),
  highestQualification: text('highest_qualification'),
  specialization: text('specialization'),
  researchExperience: text('research_experience'),
  researchInterests: text('research_interests'),
  cvUrl: text('cv_url'),
  portfolioUrl: text('portfolio_url'),
  publicationsSummary: text('publications_summary'),
  organizationName: text('organization_name'),
  organizationWebsite: text('organization_website'),
  department: text('department'),
  professionalDesignation: text('professional_designation'),
  affiliationProofUrl: text('affiliation_proof_url'),
  researcherVerificationStatus: text('researcher_verification_status')
    .notNull()
    .default('Not Applied'), // 'Not Applied' | 'Pending Review' | 'Verified' | 'Changes Requested'
  affiliationVerificationStatus: text('affiliation_verification_status')
    .notNull()
    .default('Not Required'), // 'Not Required' | 'Pending Review' | 'Verified' | 'Rejected'
  verificationNotes: text('verification_notes'),
  // External Academic Identity Links
  orcidUrl: text('orcid_url'),
  zenodoUrl: text('zenodo_url'),
  researchGateUrl: text('research_gate_url'),
  academiaUrl: text('academia_url'),
  googleScholarUrl: text('google_scholar_url'),
  githubUrl: text('github_url'),
  linkedinUrl: text('linkedin_url'),
  arxivUrl: text('arxiv_url'),
  // Permanent Role Onboarding & Email Verification
  roleLockedAt: timestamp('role_locked_at'),
  emailVerified: boolean('email_verified').notNull().default(false),
  // Governance, Account Restrictions, Hall of Excellence & Privacy
  accountStatus: text('account_status').notNull().default('Active'), // Active | Restricted | Suspended
  restrictionReason: text('restriction_reason'),
  hallPhotoUrl: text('hall_photo_url'),
  hallAchievementSummary: text('hall_achievement_summary'),
  deletionRequestedAt: timestamp('deletion_requested_at'),
  deletionReason: text('deletion_reason'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  // Database-enforced Single-Administrator Invariant: at most one row may hold role = 'admin'
  uniqueIndex('users_single_admin_idx')
    .on(table.role)
    .where(sql`${table.role} = 'admin'`),
]);

export const internshipCohorts = pgTable('internship_cohorts', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  durationMonths: integer('duration_months').notNull().default(3), // 3 or 6
  mode: text('mode').notNull().default('Remote'),
  sessionDays: text('session_days').notNull().default('Friday & Sunday'),
  sessionTime: text('session_time')
    .notNull()
    .default('7:00 PM – 9:00 PM Asia/Kolkata'),
  cohortStartDate: text('cohort_start_date').notNull().default('To Be Announced'),
  cohortEndDate: text('cohort_end_date').notNull().default('To Be Announced'),
  feeStructure: text('fee_structure')
    .notNull()
    .default('Configured by Administrator'),
  stipendStatus: text('stipend_status')
    .notNull()
    .default('Configured per Cohort'),
  isActive: boolean('is_active').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const researchProjects = pgTable('research_projects', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  domain: text('domain').notNull(),
  abstract: text('abstract').notNull(),
  keywords: text('keywords'),
  problemStatement: text('problem_statement'),
  objectives: text('objectives'),
  hypothesis: text('hypothesis'),
  expectedOutcomes: text('expected_outcomes'),
  stage: text('stage').notNull().default('Proposed'),
  projectDuration: text('project_duration'),
  requiredSkills: text('required_skills'),
  workload: text('workload'),
  fundingStipendStatus: text('funding_stipend_status'),
  ethicsRequirements: text('ethics_requirements'),
  confidentialityClassification: text('confidentiality_classification')
    .notNull()
    .default('Public Open Science'),
  ipTerms: text('ip_terms'),
  collaborationExpectations: text('collaboration_expectations'),
  outputTypesJson: text('output_types_json').notNull().default('["Research Paper"]'),
  visibility: text('visibility').notNull().default('Public'), // Private | Invite Only | Internal Community | Public
  approvalStatus: text('approval_status').notNull().default('Approved'), // Draft | Submitted for Approval | Approved | Changes Requested
  adminApprovalNote: text('admin_approval_note'),
  leadResearcherId: integer('lead_researcher_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  researcherDisplay: text('researcher_display')
    .notNull()
    .default('Draft — Seeking Verified Research Lead'),
  internshipDuration: text('internship_duration')
    .notNull()
    .default('3 Months / 6 Months'),
  eligibility: text('eligibility').notNull(),
  capacity: integer('capacity').notNull().default(4),
  filledSeats: integer('filled_seats').notNull().default(0),
  applicationStatus: text('application_status').notNull().default('Open'),
  isDraft: boolean('is_draft').notNull().default(true),
  isFounderProject: boolean('is_founder_project').notNull().default(false),
  methodologyNote: text('methodology_note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('research_projects_vis_approval_idx').on(table.visibility, table.approvalStatus),
  index('research_projects_lead_idx').on(table.leadResearcherId),
]);

export const projectWorkspaceRecords = pgTable('project_workspace_records', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => researchProjects.id, { onDelete: 'cascade' })
    .notNull(),
  authorUserId: integer('author_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  authorName: text('author_name').notNull(),
  recordType: text('record_type').notNull().default('milestone'), // milestone | document | discussion | literature | experiment | manuscript | activity
  title: text('title').notNull(),
  content: text('content').notNull(),
  status: text('status').notNull().default('Active'),
  dueDate: text('due_date'),
  attachmentUrl: text('attachment_url'),
  versionNumber: integer('version_number').notNull().default(1),
  versionHistoryJson: text('version_history_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projectCollaborators = pgTable('project_collaborators', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => researchProjects.id, { onDelete: 'cascade' })
    .notNull(),
  invitedByUserId: integer('invited_by_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  inviteeEmail: text('invitee_email').notNull(),
  inviteeUserId: integer('invitee_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  roleLabel: text('role_label').notNull().default('Co-Investigator'),
  status: text('status').notNull().default('Invited'), // Invited | Accepted | Declined | Revoked
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('project_collaborators_proj_email_uq').on(table.projectId, table.inviteeEmail),
  index('project_collaborators_invitee_idx').on(table.inviteeUserId),
]);

export const creditContributions = pgTable('credit_contributions', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => researchProjects.id, { onDelete: 'cascade' })
    .notNull(),
  contributorUserId: integer('contributor_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  contributorName: text('contributor_name').notNull(),
  recordedByUserId: integer('recorded_by_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  creditRolesJson: text('credit_roles_json').notNull().default('[]'),
  contributionSummary: text('contribution_summary').notNull(),
  evidenceUrl: text('evidence_url'),
  researcherAcknowledged: boolean('researcher_acknowledged')
    .notNull()
    .default(false),
  internAcknowledged: boolean('intern_acknowledged').notNull().default(false),
  authorshipAgreementStatus: text('authorship_agreement_status')
    .notNull()
    .default('Pending Agreement'), // Pending Agreement | Agreed | Disputed
  authorshipOrderNote: text('authorship_order_note'),
  disputeStatus: text('dispute_status').notNull().default('None'), // None | Open | Under Mediation | Resolved
  disputeReason: text('dispute_reason'),
  disputeResolutionNote: text('dispute_resolution_note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('credit_contributions_proj_idx').on(table.projectId),
  index('credit_contributions_contrib_idx').on(table.contributorUserId),
]);

export const bookProjects = pgTable('book_projects', {
  id: serial('id').primaryKey(),
  leadResearcherId: integer('lead_researcher_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  linkedProjectId: integer('linked_project_id').references(
    () => researchProjects.id,
    { onDelete: 'set null' },
  ),
  title: text('title').notNull(),
  subtitle: text('subtitle'),
  domain: text('domain').notNull().default('Interdisciplinary'),
  synopsis: text('synopsis').notNull(),
  targetPublisher: text('target_publisher'),
  isbnOrMetadata: text('isbn_or_metadata'),
  referencesText: text('references_text').notNull().default(''),
  manuscriptStatus: text('manuscript_status').notNull().default('Proposal'),
  editorialNotes: text('editorial_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const bookChapters = pgTable('book_chapters', {
  id: serial('id').primaryKey(),
  bookId: integer('book_id')
    .references(() => bookProjects.id, { onDelete: 'cascade' })
    .notNull(),
  chapterNumber: integer('chapter_number').notNull().default(1),
  title: text('title').notNull(),
  assignedUserId: integer('assigned_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  assignedAuthorName: text('assigned_author_name').notNull().default('Unassigned'),
  abstract: text('abstract').notNull().default(''),
  manuscriptUrl: text('manuscript_url'),
  referencesText: text('references_text').notNull().default(''),
  editorialStatus: text('editorial_status').notNull().default('Planned'),
  editorialFeedback: text('editorial_feedback'),
  wordCount: integer('word_count').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const credentialRecommendations = pgTable('credential_recommendations', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  internUserId: integer('intern_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  recommendedByUserId: integer('recommended_by_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  documentCategory: text('document_category')
    .notNull()
    .default('Completion Certificate'),
  rationale: text('rationale').notNull(),
  status: text('status').notNull().default('Pending Admin'), // Pending Admin | Issued | Declined
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const internshipApplications = pgTable('internship_applications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  cohortId: integer('cohort_id').references(() => internshipCohorts.id, {
    onDelete: 'set null',
  }),
  assignedMentorId: integer('assigned_mentor_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  applicantName: text('applicant_name').notNull(),
  applicantEmail: text('applicant_email').notNull(),
  phone: text('phone'),
  education: text('education'),
  institution: text('institution'),
  qualification: text('qualification'),
  specialization: text('specialization'),
  researchInterests: text('research_interests'),
  submissionMode: text('submission_mode').notNull().default('existing_project'),
  customIdeaTitle: text('custom_idea_title'),
  customIdeaAbstract: text('custom_idea_abstract'),
  applicantRole: text('applicant_role').notNull().default('Research Intern'),
  academicBackground: text('academic_background').notNull(),
  preferredDuration: text('preferred_duration').notNull().default('3 Months'),
  relevantSkills: text('relevant_skills'),
  priorExperience: text('prior_experience'),
  weeklyAvailability: text('weekly_availability'),
  statementOfInterest: text('statement_of_interest').notNull(),
  cvUrl: text('cv_url'),
  portfolioUrl: text('portfolio_url'),
  policyConsent: boolean('policy_consent').notNull().default(false),
  shortlisted: boolean('shortlisted').notNull().default(false),
  interviewScheduledAt: text('interview_scheduled_at'),
  enrollmentApprovalRequested: boolean('enrollment_approval_requested')
    .notNull()
    .default(false),
  enrollmentRequestNote: text('enrollment_request_note'),
  status: text('status').notNull().default('Submitted'),
  reviewerNote: text('reviewer_note'),
  enrolledAt: timestamp('enrolled_at'),
  targetEndDate: timestamp('target_end_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  index('internship_apps_user_idx').on(table.userId),
  index('internship_apps_proj_status_idx').on(table.projectId, table.status),
  index('internship_apps_mentor_idx').on(table.assignedMentorId),
]);

export const internTasks = pgTable('intern_tasks', {
  id: serial('id').primaryKey(),
  internUserId: integer('intern_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  mentorUserId: integer('mentor_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  description: text('description').notNull(),
  objectives: text('objectives').notNull(),
  deadline: text('deadline').notNull(),
  priority: text('priority').notNull().default('Medium'),
  status: text('status').notNull().default('Assigned'),
  attachmentUrl: text('attachment_url'),
  submissionLink: text('submission_link'),
  submissionNotes: text('submission_notes'),
  rubricJson: text('rubric_json').notNull().default('[]'),
  mentorComments: text('mentor_comments'),
  versionHistoryJson: text('version_history_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('intern_tasks_intern_idx').on(table.internUserId),
  index('intern_tasks_mentor_idx').on(table.mentorUserId),
  index('intern_tasks_project_idx').on(table.projectId),
]);

export const workspaceItems = pgTable('workspace_items', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  itemType: text('item_type').notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  metadataJson: text('metadata_json').notNull().default('{}'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const sharedResources = pgTable('shared_resources', {
  id: serial('id').primaryKey(),
  uploadedByUserId: integer('uploaded_by_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  uploaderName: text('uploader_name').notNull(),
  uploaderRole: text('uploader_role').notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  targetInternId: integer('target_intern_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  category: text('category').notNull().default('Paper'),
  resourceUrl: text('resource_url').notNull(),
  description: text('description').notNull(),
  direction: text('direction').notNull().default('Intern to Researcher'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const researchIdeas = pgTable('research_ideas', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  abstract: text('abstract').notNull(),
  researchProblem: text('research_problem').notNull(),
  hypothesis: text('hypothesis').notNull(),
  methodology: text('methodology').notNull(),
  expectedOutcomes: text('expected_outcomes').notNull(),
  referencesText: text('references_text').notNull().default(''),
  collaborationPreferences: text('collaboration_preferences').notNull().default(''),
  visibility: text('visibility').notNull().default('Private'),
  adminDiscoveryApproved: boolean('admin_discovery_approved')
    .notNull()
    .default(false),
  versionNumber: integer('version_number').notNull().default(1),
  versionHistoryJson: text('version_history_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const internContributions = pgTable('intern_contributions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  contributionType: text('contribution_type').notNull().default('Milestone'),
  title: text('title').notNull(),
  description: text('description').notNull(),
  artifactUrl: text('artifact_url'),
  status: text('status').notNull().default('Logged'),
  approvedByUserId: integer('approved_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const researchJournalEntries = pgTable('research_journal_entries', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  entryDate: text('entry_date').notNull(),
  title: text('title').notNull(),
  reflections: text('reflections').notNull(),
  blockers: text('blockers'),
  nextSteps: text('next_steps'),
  mentorShared: boolean('mentor_shared').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const cohortSessions = pgTable('cohort_sessions', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  proposedByUserId: integer('proposed_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  approvalStatus: text('approval_status').notNull().default('Approved'), // Approved | Proposed | Declined
  maxCapacity: integer('max_capacity').notNull().default(30),
  title: text('title').notNull(),
  sessionDay: text('session_day').notNull().default('Friday'),
  sessionDate: text('session_date').notNull(),
  startTimeIst: text('start_time_ist').notNull().default('19:00'),
  endTimeIst: text('end_time_ist').notNull().default('21:00'),
  timezone: text('timezone').notNull().default('Asia/Kolkata'),
  activityType: text('activity_type').notNull().default('Research discussions'),
  agenda: text('agenda').notNull(),
  meetingLink: text('meeting_link'),
  hostName: text('host_name').notNull().default('Eerevna Research Mentors'),
  individualReviewSlots: boolean('individual_review_slots')
    .notNull()
    .default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  index('cohort_sessions_date_status_idx').on(table.sessionDate, table.approvalStatus),
]);

export const sessionAttendance = pgTable('session_attendance', {
  id: serial('id').primaryKey(),
  sessionId: integer('session_id')
    .references(() => cohortSessions.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  status: text('status').notNull().default('Present'),
  mentorReviewNote: text('mentor_review_note'),
  recordedAt: timestamp('recorded_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('session_attendance_sess_user_uq').on(table.sessionId, table.userId),
  index('session_attendance_user_idx').on(table.userId),
]);

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  category: text('category').notNull().default('Programme'),
  title: text('title').notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  linkTab: text('link_tab'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  index('notifications_user_read_idx').on(table.userId, table.isRead),
]);

export const supportTickets = pgTable('support_tickets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  subject: text('subject').notNull(),
  category: text('category').notNull().default('Programme Support'),
  message: text('message').notNull(),
  status: text('status').notNull().default('Open'),
  adminReply: text('admin_reply'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const publicationsAndBooks = pgTable('publications_and_books', {
  id: serial('id').primaryKey(),
  entryType: text('entry_type').notNull(),
  title: text('title').notNull(),
  domain: text('domain').notNull(),
  summary: text('summary').notNull(),
  stage: text('stage').notNull().default('Proposed'),
  contributorLabel: text('contributor_label')
    .notNull()
    .default('Editorial Development Draft — Open for Contributors'),
  targetRelease: text('target_release'),
  isDraft: boolean('is_draft').notNull().default(true),
  isVerified: boolean('is_verified').notNull().default(false),
  visibility: text('visibility').notNull().default('Public'), // Public | Internal | Hidden
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const liveDiscussions = pgTable('live_discussions', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  domain: text('domain').notNull(),
  topicSummary: text('topic_summary').notNull(),
  scheduledAt: text('scheduled_at').notNull(),
  format: text('format').notNull().default('Open Research Colloquium'),
  hostLabel: text('host_label')
    .notNull()
    .default('Eerevna Editorial Desk (Draft Session)'),
  isDraft: boolean('is_draft').notNull().default(true),
  registrationOpen: boolean('registration_open').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const credentials = pgTable('credentials', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  verificationCode: text('verification_code').notNull().unique(),
  holderName: text('holder_name').notNull(),
  credentialType: text('credential_type').notNull(),
  documentCategory: text('document_category')
    .notNull()
    .default('Completion Certificate'),
  projectTitle: text('project_title').notNull(),
  domain: text('domain').notNull(),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
  status: text('status').notNull().default('Verified'), // Verified | Revoked | Expired
  notes: text('notes'),
  expiresAt: timestamp('expires_at'),
  revokedAt: timestamp('revoked_at'),
  revocationReason: text('revocation_reason'),
  auditHistoryJson: text('audit_history_json').notNull().default('[]'),
  issuedByUserId: integer('issued_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
}, (table) => [
  index('credentials_user_idx').on(table.userId),
]);

export const contactInquiries = pgTable('contact_inquiries', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  category: text('category').notNull(),
  organization: text('organization'),
  message: text('message').notNull(),
  status: text('status').notNull().default('New'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  projects: many(researchProjects),
  applications: many(internshipApplications),
  issuedCredentials: many(credentials),
}));

export const researchProjectsRelations = relations(
  researchProjects,
  ({ one, many }) => ({
    leadResearcher: one(users, {
      fields: [researchProjects.leadResearcherId],
      references: [users.id],
    }),
    applications: many(internshipApplications),
  }),
);

export const internshipApplicationsRelations = relations(
  internshipApplications,
  ({ one }) => ({
    applicant: one(users, {
      fields: [internshipApplications.userId],
      references: [users.id],
    }),
    project: one(researchProjects, {
      fields: [internshipApplications.projectId],
      references: [researchProjects.id],
    }),
  }),
);

// ---------- SAAS SECURITY, SINGLE-ADMIN MFA VAULT & GOVERNANCE TABLES ----------

export const staffAuthVault = pgTable('_internal_staff_auth_vault', {
  id: serial('id').primaryKey(),
  singletonKey: text('singleton_key').notNull().unique().default('PRIMARY_ADMIN'),
  adminUserId: integer('admin_user_id')
    .references(() => users.id, { onDelete: 'restrict' })
    .notNull()
    .unique(),
  authorizedEmail: text('authorized_email').notNull().unique(),
  passwordHash: text('password_hash').notNull(), // scrypt salted hash, never plain text
  totpSecretEnc: text('totp_secret_enc').notNull(), // AES-256-GCM encrypted Base32 TOTP seed
  mfaEnrolled: boolean('mfa_enrolled').notNull().default(false),
  lastTotpStep: integer('last_totp_step'),
  failedAttempts: integer('failed_attempts').notNull().default(0),
  lockedUntil: timestamp('locked_until'),
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const staffRecoveryCodes = pgTable('_internal_staff_recovery_codes', {
  id: serial('id').primaryKey(),
  vaultId: integer('vault_id')
    .references(() => staffAuthVault.id, { onDelete: 'cascade' })
    .notNull(),
  codeHash: text('code_hash').notNull(), // scrypt salted hash
  usedAt: timestamp('used_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const staffSessions = pgTable('_internal_staff_sessions', {
  id: serial('id').primaryKey(),
  vaultId: integer('vault_id')
    .references(() => staffAuthVault.id, { onDelete: 'cascade' })
    .notNull(),
  adminUserId: integer('admin_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  tokenHash: text('token_hash').notNull().unique(), // SHA-256 of bearer token
  mfaVerified: boolean('mfa_verified').notNull().default(false),
  lastReauthAt: timestamp('last_reauth_at'),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  expiresAt: timestamp('expires_at').notNull(),
  revokedAt: timestamp('revoked_at'),
  lastActiveAt: timestamp('last_active_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUserId: integer('actor_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id'),
  severity: text('severity').notNull().default('info'), // info | warning | critical
  ipAddress: text('ip_address'),
  metadataJson: text('metadata_json').notNull().default('{}'),
  previousHash: text('previous_hash').notNull(),
  entryHash: text('entry_hash').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const platformPolicies = pgTable('platform_policies', {
  id: serial('id').primaryKey(),
  singletonKey: text('singleton_key').notNull().unique().default('DEFAULT_POLICY'),
  admissionCriteria: text('admission_criteria')
    .notNull()
    .default(
      'Demonstrated academic curiosity, foundational technical or methodological readiness, and commitment to Friday & Sunday 7:00–9:00 PM Asia/Kolkata live research sessions.',
    ),
  defaultFee3m: text('default_fee_3m').notNull().default('Pending Final Approval'),
  defaultFee6m: text('default_fee_6m').notNull().default('Pending Final Approval'),
  paymentRequired: boolean('payment_required').notNull().default(false),
  pricingApprovedByAdmin: boolean('pricing_approved_by_admin')
    .notNull()
    .default(false),
  paymentProviderConfigured: boolean('payment_provider_configured')
    .notNull()
    .default(false),
  paymentProviderName: text('payment_provider_name').notNull().default('Not Configured'),
  livePaymentsEnabled: boolean('live_payments_enabled').notNull().default(false),
  refundPolicy: text('refund_policy')
    .notNull()
    .default(
      'No live payments are collected until pricing schedules and payment providers are formally approved. Full fee-waiver and transparent refund terms will be published prior to activation.',
    ),
  stipendDeclarationPolicy: text('stipend_declaration_policy')
    .notNull()
    .default(
      'Every research track explicitly declares unpaid academic mentorship vs. grant-contingent stipend before applications open.',
    ),
  completionMinAttendancePct: integer('completion_min_attendance_pct')
    .notNull()
    .default(75),
  completionMinApprovedTasks: integer('completion_min_approved_tasks')
    .notNull()
    .default(4),
  completionCriteriaNotes: text('completion_criteria_notes')
    .notNull()
    .default(
      'Requires mentor rubric approval across assigned tasks, minimum weekly attendance, and documented CRediT contribution acknowledgment.',
    ),
  dataRetentionDays: integer('data_retention_days').notNull().default(365),
  sessionMaxHours: integer('session_max_hours').notNull().default(4),
  reauthWindowMinutes: integer('reauth_window_minutes').notNull().default(10),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cmsContentBlocks = pgTable('cms_content_blocks', {
  id: serial('id').primaryKey(),
  blockKey: text('block_key').notNull().unique(),
  section: text('section').notNull().default('Homepage'),
  title: text('title').notNull(),
  body: text('body').notNull(),
  isPublished: boolean('is_published').notNull().default(true),
  updatedByEmail: text('updated_by_email').notNull().default('system'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const financeRecords = pgTable('finance_records', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  cohortId: integer('cohort_id').references(() => internshipCohorts.id, {
    onDelete: 'set null',
  }),
  recordType: text('record_type').notNull().default('Fee Schedule'), // Fee Schedule | Fee Waiver | Stipend Declaration | Payment Record
  title: text('title').notNull(),
  amountLabel: text('amount_label').notNull(),
  currency: text('currency').notNull().default('INR'),
  status: text('status').notNull().default('Draft Policy'), // Draft Policy | Approved | Waived | Pending Provider | Recorded
  policyNote: text('policy_note'),
  approvedByAdmin: boolean('approved_by_admin').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const complaintsAndDisputes = pgTable('complaints_and_disputes', {
  id: serial('id').primaryKey(),
  reporterUserId: integer('reporter_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  reporterName: text('reporter_name').notNull(),
  reporterEmail: text('reporter_email').notNull(),
  category: text('category').notNull().default('Conduct & Collaboration'),
  subject: text('subject').notNull(),
  details: text('details').notNull(),
  status: text('status').notNull().default('Open'), // Open | Under Investigation | Mediation | Resolved | Dismissed
  resolutionNotes: text('resolution_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  resolvedAt: timestamp('resolved_at'),
});

export const ethicsReviews = pgTable('ethics_reviews', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => researchProjects.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  reviewStatus: text('review_status').notNull().default('Pending Review'), // Pending Review | Approved | Conditions Required | Rejected
  confidentialityTier: text('confidentiality_tier')
    .notNull()
    .default('Internal Consortium'),
  dataProtectionCompliant: boolean('data_protection_compliant')
    .notNull()
    .default(false),
  humanSubjectsCleared: boolean('human_subjects_cleared')
    .notNull()
    .default(false),
  ethicsOfficerNotes: text('ethics_officer_notes'),
  reviewedAt: timestamp('reviewed_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const privacyRequests = pgTable('privacy_requests', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  userEmail: text('user_email').notNull(),
  requestType: text('request_type').notNull(), // Data Export | Account Deletion
  reason: text('reason'),
  status: text('status').notNull().default('Pending'), // Pending | Completed | Rejected
  adminNotes: text('admin_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  processedAt: timestamp('processed_at'),
});

export const protectedDocuments = pgTable('protected_documents', {
  id: serial('id').primaryKey(),
  ownerUserId: integer('owner_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  originalName: text('original_name').notNull(),
  storageKey: text('storage_key').notNull().unique(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  confidentialityLevel: text('confidentiality_level')
    .notNull()
    .default('Confidential'),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
});

// ---------- CONSENT, RESEARCH INTEGRITY, AI AUDIT, BILLING & INTEGRATIONS ----------

export const consentRecords = pgTable(
  'consent_records',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    consentType: text('consent_type').notNull(), // Role Permanence | Programme Policy | Confidentiality | Authorship Policy | Hall of Excellence | External AI Transmission | Data Privacy
    consentVersion: text('consent_version').notNull().default('1.0'),
    granted: boolean('granted').notNull().default(true),
    contextLabel: text('context_label'),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('consent_records_user_idx').on(table.userId)],
);

export const researchIntegrityRecords = pgTable(
  'research_integrity_records',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id').references(() => researchProjects.id, {
      onDelete: 'cascade',
    }),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    recordType: text('record_type').notNull(), // Ethics Declaration | Confidentiality Agreement | Authorship Agreement | Conflict of Interest | Plagiarism Review | Misconduct Report
    title: text('title').notNull(),
    declarationText: text('declaration_text').notNull(),
    status: text('status').notNull().default('Submitted'), // Draft | Submitted | Under Review | Approved | Flagged | Resolved
    requiresHumanSubjectsClearance: boolean('requires_human_subjects_clearance')
      .notNull()
      .default(false),
    requiresSensitiveDataClearance: boolean('requires_sensitive_data_clearance')
      .notNull()
      .default(false),
    plagiarismSimilarityPct: integer('plagiarism_similarity_pct'),
    reviewerNotes: text('reviewer_notes'),
    acknowledgedAt: timestamp('acknowledged_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('research_integrity_project_idx').on(table.projectId),
    index('research_integrity_user_idx').on(table.userId),
  ],
);

export const aiAssistanceLogs = pgTable(
  'ai_assistance_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    projectId: integer('project_id').references(() => researchProjects.id, {
      onDelete: 'set null',
    }),
    mode: text('mode').notNull(),
    modelName: text('model_name').notNull(),
    externalAiConsentConfirmed: boolean('external_ai_consent_confirmed')
      .notNull()
      .default(false),
    confidentialityTierAtRun: text('confidentiality_tier_at_run')
      .notNull()
      .default('Public Open Science'),
    untrustedDocumentIncluded: boolean('untrusted_document_included')
      .notNull()
      .default(false),
    promptInjectionSignalDetected: boolean('prompt_injection_signal_detected')
      .notNull()
      .default(false),
    sourceValidationRequired: boolean('source_validation_required')
      .notNull()
      .default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('ai_assistance_logs_user_idx').on(table.userId)],
);

export const billingPlans = pgTable('billing_plans', {
  id: serial('id').primaryKey(),
  planKey: text('plan_key').notNull().unique(),
  audience: text('audience').notNull().default('Intern'), // Intern | Researcher | Organization
  name: text('name').notNull(),
  description: text('description').notNull(),
  amountLabel: text('amount_label').notNull().default('Pending Admin Approval'),
  currency: text('currency').notNull().default('INR'),
  billingPeriod: text('billing_period').notNull().default('Per Cohort'), // Per Cohort | Monthly | Annual | Custom
  entitlementsJson: text('entitlements_json').notNull().default('[]'),
  isFree: boolean('is_free').notNull().default(true),
  isApprovedByAdmin: boolean('is_approved_by_admin').notNull().default(false),
  isActive: boolean('is_active').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const billingSubscriptions = pgTable(
  'billing_subscriptions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    planId: integer('plan_id')
      .references(() => billingPlans.id, { onDelete: 'restrict' })
      .notNull(),
    status: text('status').notNull().default('Pending Configuration'), // Pending Configuration | Pending Payment | Active | Exempt Approved | Past Due | Cancelled | Refunded
    providerName: text('provider_name').notNull().default('Not Configured'),
    providerSubscriptionId: text('provider_subscription_id'),
    exemptionReason: text('exemption_reason'),
    currentPeriodEnd: timestamp('current_period_end'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('billing_subscriptions_user_idx').on(table.userId)],
);

export const billingWebhookEvents = pgTable('billing_webhook_events', {
  id: serial('id').primaryKey(),
  providerName: text('provider_name').notNull(),
  externalEventId: text('external_event_id').notNull().unique(),
  eventType: text('event_type').notNull(),
  signatureVerified: boolean('signature_verified').notNull().default(false),
  processingStatus: text('processing_status').notNull().default('Received'), // Received | Processed | Duplicate Ignored | Rejected
  payloadSummary: text('payload_summary'),
  processedAt: timestamp('processed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const integrationDeliveryLogs = pgTable(
  'integration_delivery_logs',
  {
    id: serial('id').primaryKey(),
    integrationType: text('integration_type').notNull(), // Transactional Email | Calendar Export | Meeting Link | Protected Storage | Research Intelligence | Payment Webhook
    recipientOrTarget: text('recipient_or_target').notNull(),
    status: text('status').notNull().default('Not Configured'), // Not Configured | Delivered | Failed | Skipped
    detail: text('detail'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('integration_delivery_type_idx').on(table.integrationType)],
);


