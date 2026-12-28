import type { Express } from 'express';
import { and, asc, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  bookChapters,
  bookProjects,
  cohortSessions,
  credentialRecommendations,
  credentials,
  creditContributions,
  internshipApplications,
  internTasks,
  notifications,
  projectCollaborators,
  projectWorkspaceRecords,
  researchProjects,
  sessionAttendance,
  users,
} from '../db/schema.ts';
import {
  requireAuth,
  requireRoles,
  type AuthRequest,
} from '../middleware/auth.ts';
import { createPortalNotification } from './internshipRoutes.ts';
import {
  isValidApplicationTransition,
  isValidIstSessionDate,
} from '../lib/researchDomainLogic.ts';
import {
  APPLICATION_STATUSES,
  BOOK_MANUSCRIPT_STATUSES,
  CHAPTER_EDITORIAL_STATUSES,
  CONFIDENTIALITY_CLASSIFICATIONS,
  CREDENTIAL_DOCUMENT_TYPES,
  CREDIT_ROLES,
  INTERNSHIP_ACTIVITIES,
  isOrganizationAssociatedCategory,
  PROJECT_VISIBILITIES,
  PROJECT_WORKSPACE_RECORD_TYPES,
  RESEARCH_DOMAINS,
  RESEARCH_OUTPUT_TYPES,
  RESEARCH_STAGES,
  RESEARCHER_CATEGORIES,
  type CreditRole,
  type ProjectWorkspaceVersion,
} from '../types/research.ts';

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function isSafeHttpUrl(val: string | null | undefined): boolean {
  if (!val || val.trim() === '') return true;
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const safeOptionalUrl = z
  .string()
  .trim()
  .max(400)
  .nullable()
  .optional()
  .refine((v) => isSafeHttpUrl(v), {
    message: 'Links must use http:// or https://.',
  });

function slugifyProject(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 56);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'research-project'}-${suffix}`;
}

function generateVerificationCode(): string {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let partA = '';
  let partB = '';
  for (let i = 0; i < 4; i++) {
    partA += alphabet[Math.floor(Math.random() * alphabet.length)];
    partB += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `EL-${year}-${partA}-${partB}`;
}

async function notifyAllAdmins(params: {
  category: string;
  title: string;
  message: string;
  linkTab?: string;
}) {
  const admins = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, 'admin'));
  await Promise.all(
    admins.map((a) =>
      createPortalNotification({
        userId: a.id,
        category: params.category,
        title: params.title,
        message: params.message,
        linkTab: params.linkTab ?? null,
      }),
    ),
  );
}

/**
 * Returns null if admin (all projects authorized), or exact array of project IDs
 * the user leads or collaborates on.
 */
async function getAuthorizedProjectIds(
  user: NonNullable<AuthRequest['dbUser']>,
): Promise<number[] | null> {
  if (user.role === 'admin') return null;

  const [owned, collab] = await Promise.all([
    db
      .select({ id: researchProjects.id })
      .from(researchProjects)
      .where(eq(researchProjects.leadResearcherId, user.id)),
    db
      .select({ projectId: projectCollaborators.projectId })
      .from(projectCollaborators)
      .where(
        and(
          eq(projectCollaborators.inviteeUserId, user.id),
          eq(projectCollaborators.status, 'Accepted'),
        ),
      ),
  ]);

  const set = new Set<number>();
  for (const r of owned) set.add(r.id);
  for (const c of collab) set.add(c.projectId);
  return Array.from(set);
}

async function canAccessProject(
  user: NonNullable<AuthRequest['dbUser']>,
  projectId: number,
): Promise<boolean> {
  if (user.role === 'admin') return true;
  const authIds = await getAuthorizedProjectIds(user);
  if (authIds && authIds.includes(projectId)) return true;

  // Also allow enrolled/accepted interns assigned to this project
  const apps = await db
    .select({ id: internshipApplications.id })
    .from(internshipApplications)
    .where(
      and(
        eq(internshipApplications.userId, user.id),
        eq(internshipApplications.projectId, projectId),
        inArray(internshipApplications.status, ['Accepted', 'Enrolled']),
      ),
    )
    .limit(1);
  return apps.length > 0;
}

export function serializeResearchProject(
  p: typeof researchProjects.$inferSelect,
  isPublicView = false,
) {
  const base = {
    id: p.id,
    slug: p.slug,
    title: p.title,
    domain: p.domain,
    abstract: p.abstract,
    keywords: p.keywords,
    problemStatement: p.problemStatement,
    objectives: p.objectives,
    hypothesis: isPublicView ? null : p.hypothesis,
    expectedOutcomes: p.expectedOutcomes,
    stage: p.stage,
    projectDuration: p.projectDuration,
    requiredSkills: p.requiredSkills,
    workload: p.workload,
    fundingStipendStatus: p.fundingStipendStatus,
    ethicsRequirements: isPublicView ? null : p.ethicsRequirements,
    confidentialityClassification: isPublicView
      ? null
      : p.confidentialityClassification,
    ipTerms: isPublicView ? null : p.ipTerms,
    collaborationExpectations: p.collaborationExpectations,
    outputTypes: safeJsonParse<string[]>(p.outputTypesJson, ['Research Paper']),
    visibility: p.visibility,
    approvalStatus: p.approvalStatus,
    adminApprovalNote: isPublicView ? null : p.adminApprovalNote,
    leadResearcherId: p.leadResearcherId,
    researcherDisplay: p.researcherDisplay,
    internshipDuration: p.internshipDuration,
    eligibility: p.eligibility,
    capacity: p.capacity,
    filledSeats: p.filledSeats,
    applicationStatus: p.applicationStatus,
    isDraft: p.isDraft,
    isFounderProject: p.isFounderProject,
    methodologyNote: isPublicView ? null : p.methodologyNote,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
  return base;
}

export function registerResearcherRoutes(app: Express) {
  // ---------- RESEARCHER REGISTRATION & VERIFICATION WORKFLOW ----------

  const researcherRegistrationSchema = z.object({
    fullName: z.string().trim().min(2).max(120),
    country: z.string().trim().min(2).max(100),
    professionalTitle: z.string().trim().min(2).max(120),
    researcherCategory: z.enum(RESEARCHER_CATEGORIES),
    highestQualification: z.string().trim().min(2).max(140),
    specialization: z.string().trim().min(2).max(160),
    researchExperience: z.string().trim().max(2000).nullable().optional(),
    researchInterests: z.string().trim().max(800).nullable().optional(),
    bio: z.string().trim().max(2500).nullable().optional(),
    cvUrl: safeOptionalUrl,
    portfolioUrl: safeOptionalUrl,
    publicationsSummary: z.string().trim().max(3000).nullable().optional(),
    orcidUrl: safeOptionalUrl,
    googleScholarUrl: safeOptionalUrl,
    researchGateUrl: safeOptionalUrl,
    zenodoUrl: safeOptionalUrl,
    academiaUrl: safeOptionalUrl,
    githubUrl: safeOptionalUrl,
    linkedinUrl: safeOptionalUrl,
    // Conditional organization fields
    organizationName: z.string().trim().max(180).nullable().optional(),
    organizationWebsite: safeOptionalUrl,
    department: z.string().trim().max(160).nullable().optional(),
    professionalDesignation: z.string().trim().max(160).nullable().optional(),
    affiliationProofUrl: safeOptionalUrl,
    publicResearcherConsent: z.boolean().optional(),
  });

  app.post(
    '/api/researcher/register',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        // Permanent Role Immutability Invariant: locked Intern accounts cannot register as Researchers
        if (
          req.dbUser!.role === 'intern' &&
          req.dbUser!.roleLockedAt !== null
        ) {
          res.status(403).json({
            error:
              'Role immutability policy: your account is permanently locked as a Research Intern and cannot be converted into a Researcher account.',
          });
          return;
        }
        const parsed = researcherRegistrationSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error:
              'Please complete all required researcher profile fields with valid http/https links.',
          });
          return;
        }

        const d = parsed.data;
        const requiresOrg = isOrganizationAssociatedCategory(
          d.researcherCategory,
        );
        if (requiresOrg) {
          if (!d.organizationName || d.organizationName.length < 2) {
            res.status(400).json({
              error: `Organization name is required for ${d.researcherCategory}.`,
            });
            return;
          }
          if (!d.professionalDesignation || d.professionalDesignation.length < 2) {
            res.status(400).json({
              error: `Professional designation is required for ${d.researcherCategory}.`,
            });
            return;
          }
        }

        const affiliationNote = requiresOrg
          ? [d.professionalDesignation, d.department, d.organizationName]
              .filter(Boolean)
              .join(', ')
          : d.researcherCategory;

        const [updated] = await db
          .update(users)
          .set({
            fullName: d.fullName,
            country: d.country,
            professionalTitle: d.professionalTitle,
            researcherCategory: d.researcherCategory,
            highestQualification: d.highestQualification,
            specialization: d.specialization,
            researchExperience: d.researchExperience || null,
            researchInterests: d.researchInterests || null,
            bio: d.bio || null,
            affiliationNote,
            cvUrl: d.cvUrl || null,
            portfolioUrl: d.portfolioUrl || null,
            publicationsSummary: d.publicationsSummary || null,
            orcidUrl: d.orcidUrl || null,
            googleScholarUrl: d.googleScholarUrl || null,
            researchGateUrl: d.researchGateUrl || null,
            zenodoUrl: d.zenodoUrl || null,
            academiaUrl: d.academiaUrl || null,
            githubUrl: d.githubUrl || null,
            linkedinUrl: d.linkedinUrl || null,
            organizationName: requiresOrg ? d.organizationName || null : null,
            organizationWebsite: requiresOrg
              ? d.organizationWebsite || null
              : null,
            department: requiresOrg ? d.department || null : null,
            professionalDesignation: requiresOrg
              ? d.professionalDesignation || null
              : null,
            affiliationProofUrl: requiresOrg
              ? d.affiliationProofUrl || null
              : null,
            publicResearcherConsent: Boolean(d.publicResearcherConsent),
            researcherVerificationStatus: 'Pending Review',
            affiliationVerificationStatus: requiresOrg
              ? 'Pending Review'
              : 'Not Required',
          })
          .where(eq(users.id, req.dbUser!.id))
          .returning();

        await notifyAllAdmins({
          category: 'Researcher Verification',
          title: `New Researcher Registration: ${updated.fullName}`,
          message: `Category: ${d.researcherCategory} (${d.country}). Review identity${requiresOrg ? ' and institutional affiliation' : ''} in Administrator Portal.`,
          linkTab: 'verifications',
        });

        await createPortalNotification({
          userId: req.dbUser!.id,
          category: 'Verification',
          title: 'Researcher Registration Submitted',
          message:
            'Your researcher registration is queued for administrator identity verification.',
          linkTab: 'profile',
        });

        res.status(201).json({
          registrationStatus: updated.researcherVerificationStatus,
          affiliationStatus: updated.affiliationVerificationStatus,
        });
      } catch (error) {
        console.error('Researcher registration failed:', error);
        res
          .status(500)
          .json({ error: 'Unable to submit researcher registration.' });
      }
    },
  );

  // ---------- RESEARCHER DASHBOARD & REAL ANALYTICS ----------

  app.get(
    '/api/researcher/dashboard',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const user = req.dbUser!;
        const authProjectIds = await getAuthorizedProjectIds(user);

        const myProjects =
          authProjectIds === null
            ? await db
                .select()
                .from(researchProjects)
                .orderBy(desc(researchProjects.updatedAt))
            : authProjectIds.length > 0
              ? await db
                  .select()
                  .from(researchProjects)
                  .where(inArray(researchProjects.id, authProjectIds))
                  .orderBy(desc(researchProjects.updatedAt))
              : [];

        const projectIds = myProjects.map((p) => p.id);

        const [myApps, myTasks, myCredit, myBooks, allSessions, myNotifs] =
          await Promise.all([
            user.role === 'admin'
              ? db.select().from(internshipApplications)
              : projectIds.length > 0
                ? db
                    .select()
                    .from(internshipApplications)
                    .where(
                      or(
                        inArray(internshipApplications.projectId, projectIds),
                        eq(internshipApplications.assignedMentorId, user.id),
                      ),
                    )
                : db
                    .select()
                    .from(internshipApplications)
                    .where(
                      eq(internshipApplications.assignedMentorId, user.id),
                    ),
            user.role === 'admin'
              ? db.select().from(internTasks)
              : db
                  .select()
                  .from(internTasks)
                  .where(eq(internTasks.mentorUserId, user.id)),
            user.role === 'admin'
              ? db.select().from(creditContributions)
              : projectIds.length > 0
                ? db
                    .select()
                    .from(creditContributions)
                    .where(inArray(creditContributions.projectId, projectIds))
                : Promise.resolve([]),
            user.role === 'admin'
              ? db.select().from(bookProjects)
              : db
                  .select()
                  .from(bookProjects)
                  .where(eq(bookProjects.leadResearcherId, user.id)),
            db
              .select()
              .from(cohortSessions)
              .orderBy(asc(cohortSessions.sessionDate)),
            db
              .select()
              .from(notifications)
              .where(eq(notifications.userId, user.id))
              .orderBy(desc(notifications.createdAt))
              .limit(10),
          ]);

        const stageMap = new Map<string, number>();
        for (const s of RESEARCH_STAGES) stageMap.set(s, 0);
        for (const p of myProjects) {
          stageMap.set(p.stage, (stageMap.get(p.stage) ?? 0) + 1);
        }

        const appStatusMap = new Map<string, number>();
        for (const a of myApps) {
          appStatusMap.set(a.status, (appStatusMap.get(a.status) ?? 0) + 1);
        }

        const taskStatusMap = new Map<string, number>();
        for (const t of myTasks) {
          taskStatusMap.set(t.status, (taskStatusMap.get(t.status) ?? 0) + 1);
        }

        const creditRoleMap = new Map<string, number>();
        for (const role of CREDIT_ROLES) creditRoleMap.set(role, 0);
        for (const rec of myCredit) {
          const roles = safeJsonParse<string[]>(rec.creditRolesJson, []);
          for (const r of roles) {
            creditRoleMap.set(r, (creditRoleMap.get(r) ?? 0) + 1);
          }
        }

        const todayIso = new Date().toISOString().slice(0, 10);
        const upcomingSessions = allSessions
          .filter((s) => s.sessionDate >= todayIso)
          .slice(0, 5);

        res.json({
          dashboard: {
            summary: {
              totalProjects: myProjects.length,
              approvedProjects: myProjects.filter(
                (p) => p.approvalStatus === 'Approved',
              ).length,
              draftOrPendingProjects: myProjects.filter(
                (p) => p.approvalStatus !== 'Approved',
              ).length,
              openInternshipTracks: myProjects.filter(
                (p) =>
                  p.approvalStatus === 'Approved' &&
                  (p.applicationStatus === 'Open' ||
                    p.applicationStatus === 'Closing Soon'),
              ).length,
              totalApplications: myApps.length,
              shortlistedApplicants: myApps.filter((a) => a.shortlisted).length,
              activeInterns: myApps.filter(
                (a) => a.status === 'Enrolled' || a.status === 'Accepted',
              ).length,
              totalTasks: myTasks.length,
              pendingTaskReviews: myTasks.filter(
                (t) => t.status === 'Submitted' || t.status === 'Under Review',
              ).length,
              approvedTasks: myTasks.filter((t) => t.status === 'Approved')
                .length,
              bookProjectsCount: myBooks.length,
              creditRecordsCount: myCredit.length,
              openDisputesCount: myCredit.filter(
                (c) => c.disputeStatus === 'Open' || c.disputeStatus === 'Under Mediation',
              ).length,
              unreadNotifications: myNotifs.filter((n) => !n.isRead).length,
            },
            projectsByStage: Array.from(stageMap.entries()).map(
              ([stage, count]) => ({ stage, count }),
            ),
            applicationsByStatus: Array.from(appStatusMap.entries()).map(
              ([status, count]) => ({ status, count }),
            ),
            tasksByStatus: Array.from(taskStatusMap.entries()).map(
              ([status, count]) => ({ status, count }),
            ),
            creditRoleDistribution: Array.from(creditRoleMap.entries()).map(
              ([role, count]) => ({ role, count }),
            ),
            upcomingSessions: upcomingSessions.map((s) => ({
              ...s,
              createdAt: s.createdAt.toISOString(),
            })),
          },
        });
      } catch (error) {
        console.error('Failed to compute researcher dashboard:', error);
        res.status(500).json({ error: 'Unable to load researcher analytics.' });
      }
    },
  );

  // ---------- SCOPED RESEARCHER PROJECTS CRUD + APPROVAL SUBMISSION ----------

  app.get(
    '/api/researcher/projects',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const authIds = await getAuthorizedProjectIds(req.dbUser!);
        const rows =
          authIds === null
            ? await db
                .select()
                .from(researchProjects)
                .orderBy(desc(researchProjects.updatedAt))
            : authIds.length > 0
              ? await db
                  .select()
                  .from(researchProjects)
                  .where(inArray(researchProjects.id, authIds))
                  .orderBy(desc(researchProjects.updatedAt))
              : [];

        res.json({
          projects: rows.map((p) => serializeResearchProject(p, false)),
        });
      } catch (error) {
        console.error('Failed to fetch researcher projects:', error);
        res.status(500).json({ error: 'Unable to load your projects.' });
      }
    },
  );

  const extendedProjectCreateSchema = z.object({
    title: z.string().trim().min(5).max(220),
    abstract: z.string().trim().min(20).max(4000),
    domain: z.enum(RESEARCH_DOMAINS),
    keywords: z.string().trim().max(400).nullable().optional(),
    problemStatement: z.string().trim().min(10).max(3000),
    objectives: z.string().trim().min(10).max(2500),
    hypothesis: z.string().trim().min(5).max(2500),
    methodologyNote: z.string().trim().min(10).max(3000),
    expectedOutcomes: z.string().trim().min(10).max(2500),
    stage: z.enum(RESEARCH_STAGES),
    projectDuration: z.string().trim().min(2).max(80),
    requiredSkills: z.string().trim().min(2).max(600),
    capacity: z.number().int().min(1).max(50),
    internshipDuration: z.string().trim().min(2).max(80),
    eligibility: z.string().trim().min(5).max(800).optional(),
    workload: z.string().trim().min(2).max(120),
    fundingStipendStatus: z.string().trim().min(2).max(200),
    ethicsRequirements: z.string().trim().max(1200).nullable().optional(),
    confidentialityClassification: z.enum(CONFIDENTIALITY_CLASSIFICATIONS),
    ipTerms: z.string().trim().min(5).max(2000),
    collaborationExpectations: z.string().trim().min(5).max(2000),
    outputTypes: z.array(z.enum(RESEARCH_OUTPUT_TYPES)).min(1),
    visibility: z.enum(PROJECT_VISIBILITIES),
    applicationStatus: z.enum(APPLICATION_STATUSES).optional(),
    submitForApproval: z.boolean().optional(),
  });

  app.post(
    '/api/researcher/projects',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const parsed = extendedProjectCreateSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error:
              'Please complete all required research project specification fields and select at least one output type.',
          });
          return;
        }
        const d = parsed.data;
        const user = req.dbUser!;

        // Unverified researchers cannot publicly recruit or open applications
        const isVerified = user.role === 'admin' || user.isVerifiedResearcher;
        if (
          !isVerified &&
          (d.applicationStatus === 'Open' ||
            d.applicationStatus === 'Closing Soon')
        ) {
          res.status(403).json({
            error:
              'Identity verification by an Administrator is required before opening public internship recruitment.',
          });
          return;
        }

        // Always remain Draft until submitted and administratively approved
        const initialApprovalStatus = d.submitForApproval
          ? 'Submitted for Approval'
          : 'Draft';

        const [created] = await db
          .insert(researchProjects)
          .values({
            slug: slugifyProject(d.title),
            title: d.title,
            domain: d.domain,
            abstract: d.abstract,
            keywords: d.keywords || null,
            problemStatement: d.problemStatement,
            objectives: d.objectives,
            hypothesis: d.hypothesis,
            methodologyNote: d.methodologyNote,
            expectedOutcomes: d.expectedOutcomes,
            stage: d.stage,
            projectDuration: d.projectDuration,
            requiredSkills: d.requiredSkills,
            capacity: d.capacity,
            filledSeats: 0,
            internshipDuration: d.internshipDuration,
            eligibility:
              d.eligibility ||
              `Skills: ${d.requiredSkills} · Workload: ${d.workload}`,
            workload: d.workload,
            fundingStipendStatus: d.fundingStipendStatus,
            ethicsRequirements: d.ethicsRequirements || null,
            confidentialityClassification: d.confidentialityClassification,
            ipTerms: d.ipTerms,
            collaborationExpectations: d.collaborationExpectations,
            outputTypesJson: JSON.stringify(d.outputTypes),
            visibility: isVerified ? d.visibility : 'Private',
            approvalStatus: initialApprovalStatus,
            isDraft: true,
            isFounderProject: false,
            applicationStatus: isVerified
              ? (d.applicationStatus ?? 'Draft Only')
              : 'Draft Only',
            leadResearcherId: user.id,
            researcherDisplay: user.isVerifiedResearcher
              ? user.fullName
              : `${user.fullName} (Verification Pending)`,
          })
          .returning();

        // Log initial activity in project workspace
        await db.insert(projectWorkspaceRecords).values({
          projectId: created.id,
          authorUserId: user.id,
          authorName: user.fullName || user.email,
          recordType: 'activity',
          title: 'Research Project Created',
          content: `Project "${created.title}" initialized as ${initialApprovalStatus} with visibility "${created.visibility}".`,
          status: initialApprovalStatus,
          versionNumber: 1,
          versionHistoryJson: JSON.stringify([
            {
              version: 1,
              recordedAt: new Date().toISOString(),
              editorName: user.fullName || user.email,
              note: 'Initial project record created',
            },
          ]),
        });

        if (d.submitForApproval) {
          await notifyAllAdmins({
            category: 'Project Approval',
            title: `Research Project Submitted for Approval`,
            message: `${user.fullName} submitted "${created.title}" (${created.domain}) for administrative review.`,
            linkTab: 'approvals',
          });
        }

        res.status(201).json({
          project: serializeResearchProject(created, false),
        });
      } catch (error) {
        console.error('Failed to create extended project:', error);
        res.status(500).json({ error: 'Unable to create research project.' });
      }
    },
  );

  app.patch(
    '/api/researcher/projects/:id',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const user = req.dbUser!;
        const authIds = await getAuthorizedProjectIds(user);
        if (authIds !== null && !authIds.includes(id)) {
          res.status(403).json({
            error: 'Access denied: you are not authorized to modify this project.',
          });
          return;
        }

        const existingRows = await db
          .select()
          .from(researchProjects)
          .where(eq(researchProjects.id, id))
          .limit(1);
        if (existingRows.length === 0) {
          res.status(404).json({ error: 'Research project not found.' });
          return;
        }
        const prev = existingRows[0];

        const patchSchema = extendedProjectCreateSchema.partial();
        const parsed = patchSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid project update fields.' });
          return;
        }
        const d = parsed.data;

        const updates: Partial<typeof researchProjects.$inferInsert> = {
          updatedAt: new Date(),
        };
        if (d.title !== undefined) updates.title = d.title;
        if (d.abstract !== undefined) updates.abstract = d.abstract;
        if (d.domain !== undefined) updates.domain = d.domain;
        if (d.keywords !== undefined) updates.keywords = d.keywords;
        if (d.problemStatement !== undefined)
          updates.problemStatement = d.problemStatement;
        if (d.objectives !== undefined) updates.objectives = d.objectives;
        if (d.hypothesis !== undefined) updates.hypothesis = d.hypothesis;
        if (d.methodologyNote !== undefined)
          updates.methodologyNote = d.methodologyNote;
        if (d.expectedOutcomes !== undefined)
          updates.expectedOutcomes = d.expectedOutcomes;
        if (d.stage !== undefined) updates.stage = d.stage;
        if (d.projectDuration !== undefined)
          updates.projectDuration = d.projectDuration;
        if (d.requiredSkills !== undefined)
          updates.requiredSkills = d.requiredSkills;
        if (d.capacity !== undefined) updates.capacity = d.capacity;
        if (d.internshipDuration !== undefined)
          updates.internshipDuration = d.internshipDuration;
        if (d.eligibility !== undefined) updates.eligibility = d.eligibility;
        if (d.workload !== undefined) updates.workload = d.workload;
        if (d.fundingStipendStatus !== undefined)
          updates.fundingStipendStatus = d.fundingStipendStatus;
        if (d.ethicsRequirements !== undefined)
          updates.ethicsRequirements = d.ethicsRequirements;
        if (d.confidentialityClassification !== undefined)
          updates.confidentialityClassification =
            d.confidentialityClassification;
        if (d.ipTerms !== undefined) updates.ipTerms = d.ipTerms;
        if (d.collaborationExpectations !== undefined)
          updates.collaborationExpectations = d.collaborationExpectations;
        if (d.outputTypes !== undefined)
          updates.outputTypesJson = JSON.stringify(d.outputTypes);
        if (d.visibility !== undefined) {
          if (
            user.role !== 'admin' &&
            !user.isVerifiedResearcher &&
            d.visibility === 'Public'
          ) {
            res.status(403).json({
              error:
                'Researcher identity verification is required before requesting Public project visibility.',
            });
            return;
          }
          updates.visibility = d.visibility;
        }
        if (d.applicationStatus !== undefined) {
          if (
            user.role !== 'admin' &&
            !user.isVerifiedResearcher &&
            (d.applicationStatus === 'Open' ||
              d.applicationStatus === 'Closing Soon')
          ) {
            res.status(403).json({
              error:
                'Researcher identity verification is required before opening public internship recruitment.',
            });
            return;
          }
          updates.applicationStatus = d.applicationStatus;
        }

        if (d.submitForApproval && prev.approvalStatus !== 'Approved') {
          updates.approvalStatus = 'Submitted for Approval';
          await notifyAllAdmins({
            category: 'Project Approval',
            title: `Project Submitted for Approval: ${d.title ?? prev.title}`,
            message: `${user.fullName} requested administrative approval for publication.`,
            linkTab: 'approvals',
          });
        }

        const [updated] = await db
          .update(researchProjects)
          .set(updates)
          .where(eq(researchProjects.id, id))
          .returning();

        res.json({ project: serializeResearchProject(updated, false) });
      } catch (error) {
        console.error('Failed to update researcher project:', error);
        res.status(500).json({ error: 'Unable to update research project.' });
      }
    },
  );

  // ---------- PROJECT WORKSPACE (MILESTONES, DOCS, DISCUSSIONS, LITERATURE, EXPERIMENTS, MANUSCRIPTS, ACTIVITY) ----------

  app.get(
    '/api/researcher/projects/:id/workspace',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const projectId = Number(req.params.id);
        if (!(await canAccessProject(req.dbUser!, projectId))) {
          res.status(403).json({
            error:
              'Access restricted: you are not an authorized participant of this research project.',
          });
          return;
        }
        const rows = await db
          .select()
          .from(projectWorkspaceRecords)
          .where(eq(projectWorkspaceRecords.projectId, projectId))
          .orderBy(desc(projectWorkspaceRecords.updatedAt));

        res.json({
          records: rows.map((r) => ({
            id: r.id,
            projectId: r.projectId,
            authorUserId: r.authorUserId,
            authorName: r.authorName,
            recordType: r.recordType,
            title: r.title,
            content: r.content,
            status: r.status,
            dueDate: r.dueDate,
            attachmentUrl: r.attachmentUrl,
            versionNumber: r.versionNumber,
            versionHistory: safeJsonParse<ProjectWorkspaceVersion[]>(
              r.versionHistoryJson,
              [],
            ),
            createdAt: r.createdAt.toISOString(),
            updatedAt: r.updatedAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Failed to load project workspace:', error);
        res.status(500).json({ error: 'Unable to load project workspace.' });
      }
    },
  );

  const workspaceRecordSchema = z.object({
    recordType: z.enum(PROJECT_WORKSPACE_RECORD_TYPES),
    title: z.string().trim().min(2).max(200),
    content: z.string().trim().min(2).max(8000),
    status: z.string().trim().max(60).optional(),
    dueDate: z.string().trim().max(30).nullable().optional(),
    attachmentUrl: safeOptionalUrl,
    versionNote: z.string().trim().max(240).optional(),
  });

  app.post(
    '/api/researcher/projects/:id/workspace',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const projectId = Number(req.params.id);
        const user = req.dbUser!;
        if (!(await canAccessProject(user, projectId))) {
          res.status(403).json({ error: 'Unauthorized project workspace access.' });
          return;
        }
        const parsed = workspaceRecordSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid workspace record fields.' });
          return;
        }
        const d = parsed.data;
        const initialVersion: ProjectWorkspaceVersion[] = [
          {
            version: 1,
            recordedAt: new Date().toISOString(),
            editorName: user.fullName || user.email,
            note: d.versionNote || 'Initial record created',
          },
        ];

        const [created] = await db
          .insert(projectWorkspaceRecords)
          .values({
            projectId,
            authorUserId: user.id,
            authorName: user.fullName || user.email,
            recordType: d.recordType,
            title: d.title,
            content: d.content,
            status: d.status || 'Active',
            dueDate: d.dueDate || null,
            attachmentUrl: d.attachmentUrl || null,
            versionNumber: 1,
            versionHistoryJson: JSON.stringify(initialVersion),
          })
          .returning();

        res.status(201).json({
          record: {
            ...created,
            versionHistory: initialVersion,
            createdAt: created.createdAt.toISOString(),
            updatedAt: created.updatedAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to add project workspace record:', error);
        res.status(500).json({ error: 'Unable to save workspace record.' });
      }
    },
  );

  app.patch(
    '/api/researcher/projects/:id/workspace/:recordId',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const projectId = Number(req.params.id);
        const recordId = Number(req.params.recordId);
        const user = req.dbUser!;
        if (!(await canAccessProject(user, projectId))) {
          res.status(403).json({ error: 'Unauthorized project workspace access.' });
          return;
        }
        const existingRows = await db
          .select()
          .from(projectWorkspaceRecords)
          .where(
            and(
              eq(projectWorkspaceRecords.id, recordId),
              eq(projectWorkspaceRecords.projectId, projectId),
            ),
          )
          .limit(1);
        if (existingRows.length === 0) {
          res.status(404).json({ error: 'Workspace record not found.' });
          return;
        }
        const prev = existingRows[0];
        const parsed = workspaceRecordSchema.partial().safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid workspace record update.' });
          return;
        }
        const d = parsed.data;
        const prevHist = safeJsonParse<ProjectWorkspaceVersion[]>(
          prev.versionHistoryJson,
          [],
        );
        const nextVersion = prev.versionNumber + 1;
        const nextHist: ProjectWorkspaceVersion[] = [
          {
            version: nextVersion,
            recordedAt: new Date().toISOString(),
            editorName: user.fullName || user.email,
            note: d.versionNote || `Updated status/content (v${nextVersion})`,
          },
          ...prevHist,
        ];

        const [updated] = await db
          .update(projectWorkspaceRecords)
          .set({
            title: d.title ?? prev.title,
            content: d.content ?? prev.content,
            status: d.status ?? prev.status,
            dueDate: d.dueDate !== undefined ? d.dueDate : prev.dueDate,
            attachmentUrl:
              d.attachmentUrl !== undefined
                ? d.attachmentUrl
                : prev.attachmentUrl,
            versionNumber: nextVersion,
            versionHistoryJson: JSON.stringify(nextHist),
            updatedAt: new Date(),
          })
          .where(eq(projectWorkspaceRecords.id, recordId))
          .returning();

        res.json({
          record: {
            ...updated,
            versionHistory: nextHist,
            createdAt: updated.createdAt.toISOString(),
            updatedAt: updated.updatedAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to update project workspace record:', error);
        res.status(500).json({ error: 'Unable to update workspace record.' });
      }
    },
  );

  // ---------- PROJECT COLLABORATOR INVITATIONS ----------

  app.get(
    '/api/researcher/projects/:id/collaborators',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const projectId = Number(req.params.id);
        const authIds = await getAuthorizedProjectIds(req.dbUser!);
        if (authIds !== null && !authIds.includes(projectId)) {
          res.status(403).json({ error: 'Unauthorized project access.' });
          return;
        }
        const rows = await db
          .select()
          .from(projectCollaborators)
          .where(eq(projectCollaborators.projectId, projectId))
          .orderBy(desc(projectCollaborators.createdAt));

        res.json({
          collaborators: rows.map((c) => ({
            ...c,
            createdAt: c.createdAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Failed to list collaborators:', error);
        res.status(500).json({ error: 'Unable to load collaborators.' });
      }
    },
  );

  app.post(
    '/api/researcher/projects/:id/collaborators',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const projectId = Number(req.params.id);
        const user = req.dbUser!;
        const authIds = await getAuthorizedProjectIds(user);
        if (authIds !== null && !authIds.includes(projectId)) {
          res.status(403).json({ error: 'Unauthorized project access.' });
          return;
        }
        const email = String(req.body?.inviteeEmail || '')
          .trim()
          .toLowerCase();
        const roleLabel = String(
          req.body?.roleLabel || 'Co-Investigator',
        ).trim();
        if (!email || !email.includes('@')) {
          res.status(400).json({ error: 'Please provide a valid email address.' });
          return;
        }

        const existingCollab = await db
          .select({ id: projectCollaborators.id })
          .from(projectCollaborators)
          .where(
            and(
              eq(projectCollaborators.projectId, projectId),
              eq(projectCollaborators.inviteeEmail, email),
            ),
          )
          .limit(1);
        if (existingCollab.length > 0) {
          res.status(409).json({
            error: 'This collaborator email has already been added to this project.',
          });
          return;
        }

        const matchedUsers = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, email))
          .limit(1);
        const inviteeUserId = matchedUsers[0]?.id ?? null;

        const [created] = await db
          .insert(projectCollaborators)
          .values({
            projectId,
            invitedByUserId: user.id,
            inviteeEmail: email,
            inviteeUserId,
            roleLabel,
            status: inviteeUserId ? 'Accepted' : 'Invited',
          })
          .returning();

        if (inviteeUserId) {
          await createPortalNotification({
            userId: inviteeUserId,
            category: 'Collaboration',
            title: `Invited to Research Project as ${roleLabel}`,
            message: `${user.fullName} added you as a collaborator on Project #${projectId}.`,
            linkTab: 'projects',
          });
        }

        res.status(201).json({
          collaborator: {
            ...created,
            createdAt: created.createdAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to invite collaborator:', error);
        res.status(500).json({ error: 'Unable to send collaborator invitation.' });
      }
    },
  );

  app.patch(
    '/api/researcher/projects/:id/collaborators/:collabId',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const projectId = Number(req.params.id);
        const collabId = Number(req.params.collabId);
        const nextStatus =
          req.body?.status === 'Revoked' ||
          req.body?.status === 'Declined' ||
          req.body?.status === 'Accepted'
            ? req.body.status
            : null;
        if (
          !Number.isInteger(projectId) ||
          !Number.isInteger(collabId) ||
          !nextStatus
        ) {
          res.status(400).json({ error: 'Invalid collaborator status update.' });
          return;
        }
        const [proj] = await db
          .select({ leadResearcherId: researchProjects.leadResearcherId })
          .from(researchProjects)
          .where(eq(researchProjects.id, projectId))
          .limit(1);
        if (
          !proj ||
          (req.dbUser!.role !== 'admin' &&
            proj.leadResearcherId !== req.dbUser!.id)
        ) {
          res.status(403).json({
            error: 'Only the lead researcher or administrator may revoke or modify collaborator access.',
          });
          return;
        }
        const [updated] = await db
          .update(projectCollaborators)
          .set({ status: nextStatus })
          .where(
            and(
              eq(projectCollaborators.id, collabId),
              eq(projectCollaborators.projectId, projectId),
            ),
          )
          .returning();
        if (!updated) {
          res.status(404).json({ error: 'Collaborator record not found.' });
          return;
        }
        res.json({
          collaborator: {
            ...updated,
            createdAt: updated.createdAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to update collaborator:', error);
        res.status(500).json({ error: 'Unable to update collaborator membership.' });
      }
    },
  );

  // ---------- SCOPED APPLICATIONS, SHORTLISTING, INTERVIEWS & ENROLLMENT REQUEST ----------

  app.get(
    '/api/researcher/applications',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const user = req.dbUser!;
        const authIds = await getAuthorizedProjectIds(user);

        const rows =
          authIds === null
            ? await db
                .select({
                  application: internshipApplications,
                  projectTitle: researchProjects.title,
                  projectDomain: researchProjects.domain,
                  projectStage: researchProjects.stage,
                })
                .from(internshipApplications)
                .leftJoin(
                  researchProjects,
                  eq(internshipApplications.projectId, researchProjects.id),
                )
                .orderBy(desc(internshipApplications.createdAt))
            : authIds.length > 0
              ? await db
                  .select({
                    application: internshipApplications,
                    projectTitle: researchProjects.title,
                    projectDomain: researchProjects.domain,
                    projectStage: researchProjects.stage,
                  })
                  .from(internshipApplications)
                  .leftJoin(
                    researchProjects,
                    eq(internshipApplications.projectId, researchProjects.id),
                  )
                  .where(
                    or(
                      inArray(internshipApplications.projectId, authIds),
                      eq(internshipApplications.assignedMentorId, user.id),
                    ),
                  )
                  .orderBy(desc(internshipApplications.createdAt))
              : await db
                  .select({
                    application: internshipApplications,
                    projectTitle: researchProjects.title,
                    projectDomain: researchProjects.domain,
                    projectStage: researchProjects.stage,
                  })
                  .from(internshipApplications)
                  .leftJoin(
                    researchProjects,
                    eq(internshipApplications.projectId, researchProjects.id),
                  )
                  .where(eq(internshipApplications.assignedMentorId, user.id))
                  .orderBy(desc(internshipApplications.createdAt));

        res.json({
          applications: rows.map((r) => ({
            ...r.application,
            projectTitle:
              r.projectTitle ??
              r.application.customIdeaTitle ??
              'General Research Programme',
            projectDomain: r.projectDomain ?? 'Interdisciplinary',
            projectStage: r.projectStage ?? null,
            enrolledAt: r.application.enrolledAt?.toISOString() ?? null,
            targetEndDate: r.application.targetEndDate?.toISOString() ?? null,
            createdAt: r.application.createdAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Failed to load scoped researcher applications:', error);
        res.status(500).json({ error: 'Unable to load applications.' });
      }
    },
  );

  const researcherReviewSchema = z.object({
    status: z
      .enum([
        'Submitted',
        'Under Review',
        'Interview Requested',
        'Accepted',
        'Waitlisted',
        'Rejected',
        'Enrolled',
      ])
      .optional(),
    shortlisted: z.boolean().optional(),
    interviewScheduledAt: z.string().trim().max(100).nullable().optional(),
    requestEnrollmentApproval: z.boolean().optional(),
    enrollmentRequestNote: z.string().trim().max(800).nullable().optional(),
    reviewerNote: z.string().trim().max(1200).nullable().optional(),
  });

  app.patch(
    '/api/researcher/applications/:id/review',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const user = req.dbUser!;
        const parsed = researcherReviewSchema.safeParse(req.body);
        if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
          res.status(400).json({ error: 'Invalid application review update.' });
          return;
        }

        const existingRows = await db
          .select()
          .from(internshipApplications)
          .where(eq(internshipApplications.id, id))
          .limit(1);
        if (existingRows.length === 0) {
          res.status(404).json({ error: 'Application not found.' });
          return;
        }
        const prev = existingRows[0];

        // Scope check: researchers restricted strictly to authorized projects/participants
        const authIds = await getAuthorizedProjectIds(user);
        if (
          authIds !== null &&
          prev.assignedMentorId !== user.id &&
          (!prev.projectId || !authIds.includes(prev.projectId))
        ) {
          res.status(403).json({
            error:
              'Access restricted: you may only review applicants for your authorized research projects.',
          });
          return;
        }

        const d = parsed.data;
        // Researchers request enrollment approval; only Admins may directly enroll
        let nextStatus = d.status ?? prev.status;
        let enrollmentRequested =
          d.requestEnrollmentApproval ?? prev.enrollmentApprovalRequested;

        if (nextStatus === 'Enrolled' && user.role !== 'admin') {
          nextStatus = 'Accepted';
          enrollmentRequested = true;
        }

        const updates: Partial<typeof internshipApplications.$inferInsert> = {
          status: nextStatus,
          shortlisted:
            d.shortlisted !== undefined ? d.shortlisted : prev.shortlisted,
          interviewScheduledAt:
            d.interviewScheduledAt !== undefined
              ? d.interviewScheduledAt
              : prev.interviewScheduledAt,
          enrollmentApprovalRequested: enrollmentRequested,
          enrollmentRequestNote:
            d.enrollmentRequestNote !== undefined
              ? d.enrollmentRequestNote
              : prev.enrollmentRequestNote,
          reviewerNote:
            d.reviewerNote !== undefined ? d.reviewerNote : prev.reviewerNote,
          assignedMentorId: prev.assignedMentorId ?? user.id,
        };

        if (nextStatus === 'Enrolled' && !prev.enrolledAt) {
          const now = new Date();
          const months = prev.preferredDuration.includes('6') ? 6 : 3;
          const endDate = new Date(now);
          endDate.setMonth(endDate.getMonth() + months);
          updates.enrolledAt = now;
          updates.targetEndDate = endDate;
          updates.enrollmentApprovalRequested = false;
        }

        const [updated] = await db
          .update(internshipApplications)
          .set(updates)
          .where(eq(internshipApplications.id, id))
          .returning();

        if (enrollmentRequested && user.role !== 'admin') {
          await notifyAllAdmins({
            category: 'Enrollment Approval',
            title: `Enrollment Approval Requested: ${updated.applicantName}`,
            message: `${user.fullName} requested final enrollment approval for ${updated.applicantName} (${updated.preferredDuration}).`,
            linkTab: 'approvals',
          });
        }

        await createPortalNotification({
          userId: updated.userId,
          category: 'Application',
          title: `Application Update: ${updated.status}`,
          message:
            updated.interviewScheduledAt &&
            updated.status === 'Interview Requested'
              ? `Interview scheduled for ${updated.interviewScheduledAt}. ${updated.reviewerNote || ''}`
              : updated.reviewerNote ||
                `Your application status was updated to ${updated.status}.`,
          linkTab: 'my-research',
        });

        res.json({
          application: {
            ...updated,
            enrolledAt: updated.enrolledAt?.toISOString() ?? null,
            targetEndDate: updated.targetEndDate?.toISOString() ?? null,
            createdAt: updated.createdAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to review scoped application:', error);
        res.status(500).json({ error: 'Unable to save application review.' });
      }
    },
  );

  // ---------- MY RESEARCH INTERNS (SCOPED TO AUTHORIZED PROJECTS) ----------

  app.get(
    '/api/researcher/interns',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const user = req.dbUser!;
        const authIds = await getAuthorizedProjectIds(user);

        const apps =
          authIds === null
            ? await db
                .select({
                  app: internshipApplications,
                  projectTitle: researchProjects.title,
                  internEmail: users.email,
                  internFullName: users.fullName,
                })
                .from(internshipApplications)
                .innerJoin(users, eq(internshipApplications.userId, users.id))
                .leftJoin(
                  researchProjects,
                  eq(internshipApplications.projectId, researchProjects.id),
                )
                .where(
                  inArray(internshipApplications.status, [
                    'Accepted',
                    'Enrolled',
                  ]),
                )
            : authIds.length > 0
              ? await db
                  .select({
                    app: internshipApplications,
                    projectTitle: researchProjects.title,
                    internEmail: users.email,
                    internFullName: users.fullName,
                  })
                  .from(internshipApplications)
                  .innerJoin(users, eq(internshipApplications.userId, users.id))
                  .leftJoin(
                    researchProjects,
                    eq(internshipApplications.projectId, researchProjects.id),
                  )
                  .where(
                    and(
                      inArray(internshipApplications.status, [
                        'Accepted',
                        'Enrolled',
                      ]),
                      or(
                        inArray(internshipApplications.projectId, authIds),
                        eq(internshipApplications.assignedMentorId, user.id),
                      ),
                    ),
                  )
              : await db
                  .select({
                    app: internshipApplications,
                    projectTitle: researchProjects.title,
                    internEmail: users.email,
                    internFullName: users.fullName,
                  })
                  .from(internshipApplications)
                  .innerJoin(users, eq(internshipApplications.userId, users.id))
                  .leftJoin(
                    researchProjects,
                    eq(internshipApplications.projectId, researchProjects.id),
                  )
                  .where(
                    and(
                      inArray(internshipApplications.status, [
                        'Accepted',
                        'Enrolled',
                      ]),
                      eq(internshipApplications.assignedMentorId, user.id),
                    ),
                  );

        const internIds = Array.from(new Set(apps.map((a) => a.app.userId)));
        const [allTasks, allAtt] =
          internIds.length > 0
            ? await Promise.all([
                db
                  .select()
                  .from(internTasks)
                  .where(inArray(internTasks.internUserId, internIds)),
                db
                  .select()
                  .from(sessionAttendance)
                  .where(inArray(sessionAttendance.userId, internIds)),
              ])
            : [[], []];

        res.json({
          interns: apps.map(({ app, projectTitle, internEmail, internFullName }) => {
            const uTasks = allTasks.filter((t) => t.internUserId === app.userId);
            const uAtt = allAtt.filter((a) => a.userId === app.userId);
            const present = uAtt.filter((a) => a.status === 'Present').length;
            return {
              applicationId: app.id,
              userId: app.userId,
              fullName: internFullName || app.applicantName,
              email: internEmail || app.applicantEmail,
              projectId: app.projectId,
              projectTitle:
                projectTitle ?? app.customIdeaTitle ?? 'General Research Track',
              duration: app.preferredDuration,
              status: app.status,
              enrolledAt: app.enrolledAt?.toISOString() ?? null,
              targetEndDate: app.targetEndDate?.toISOString() ?? null,
              tasksTotal: uTasks.length,
              tasksApproved: uTasks.filter((t) => t.status === 'Approved')
                .length,
              attendancePresent: present,
              attendanceRecorded: uAtt.length,
            };
          }),
        });
      } catch (error) {
        console.error('Failed to load scoped interns:', error);
        res.status(500).json({ error: 'Unable to load research interns.' });
      }
    },
  );

  // ---------- CRediT CONTRIBUTION LEDGER & DISPUTE RESOLUTION ----------

  app.get('/api/credit-ledger', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      let rows;
      if (user.role === 'admin') {
        rows = await db
          .select({
            record: creditContributions,
            projectTitle: researchProjects.title,
          })
          .from(creditContributions)
          .innerJoin(
            researchProjects,
            eq(creditContributions.projectId, researchProjects.id),
          )
          .orderBy(desc(creditContributions.updatedAt));
      } else if (user.role === 'researcher') {
        const authIds = await getAuthorizedProjectIds(user);
        rows =
          authIds && authIds.length > 0
            ? await db
                .select({
                  record: creditContributions,
                  projectTitle: researchProjects.title,
                })
                .from(creditContributions)
                .innerJoin(
                  researchProjects,
                  eq(creditContributions.projectId, researchProjects.id),
                )
                .where(
                  or(
                    inArray(creditContributions.projectId, authIds),
                    eq(creditContributions.contributorUserId, user.id),
                  ),
                )
                .orderBy(desc(creditContributions.updatedAt))
            : await db
                .select({
                  record: creditContributions,
                  projectTitle: researchProjects.title,
                })
                .from(creditContributions)
                .innerJoin(
                  researchProjects,
                  eq(creditContributions.projectId, researchProjects.id),
                )
                .where(eq(creditContributions.contributorUserId, user.id))
                .orderBy(desc(creditContributions.updatedAt));
      } else {
        rows = await db
          .select({
            record: creditContributions,
            projectTitle: researchProjects.title,
          })
          .from(creditContributions)
          .innerJoin(
            researchProjects,
            eq(creditContributions.projectId, researchProjects.id),
          )
          .where(eq(creditContributions.contributorUserId, user.id))
          .orderBy(desc(creditContributions.updatedAt));
      }

      res.json({
        records: rows.map(({ record, projectTitle }) => ({
          ...record,
          projectTitle,
          creditRoles: safeJsonParse<CreditRole[]>(record.creditRolesJson, []),
          createdAt: record.createdAt.toISOString(),
          updatedAt: record.updatedAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('Failed to load CRediT ledger:', error);
      res.status(500).json({ error: 'Unable to load CRediT contribution ledger.' });
    }
  });

  const creditCreateSchema = z.object({
    projectId: z.number().int().positive(),
    contributorUserId: z.number().int().positive(),
    creditRoles: z.array(z.enum(CREDIT_ROLES)).min(1),
    contributionSummary: z.string().trim().min(10).max(2000),
    evidenceUrl: safeOptionalUrl,
    authorshipOrderNote: z.string().trim().max(500).nullable().optional(),
  });

  app.post(
    '/api/credit-ledger',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const parsed = creditCreateSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error:
              'Select a project, contributor, at least one CRediT role, and provide a contribution summary.',
          });
          return;
        }
        const d = parsed.data;
        const user = req.dbUser!;
        const authIds = await getAuthorizedProjectIds(user);
        if (authIds !== null && !authIds.includes(d.projectId)) {
          res.status(403).json({
            error: 'You may only record CRediT entries for your authorized projects.',
          });
          return;
        }

        const contributorRows = await db
          .select({ fullName: users.fullName, email: users.email })
          .from(users)
          .where(eq(users.id, d.contributorUserId))
          .limit(1);
        const contributorName =
          contributorRows[0]?.fullName ||
          contributorRows[0]?.email ||
          `Contributor #${d.contributorUserId}`;

        const [created] = await db
          .insert(creditContributions)
          .values({
            projectId: d.projectId,
            contributorUserId: d.contributorUserId,
            contributorName,
            recordedByUserId: user.id,
            creditRolesJson: JSON.stringify(d.creditRoles),
            contributionSummary: d.contributionSummary,
            evidenceUrl: d.evidenceUrl || null,
            researcherAcknowledged: true,
            internAcknowledged: d.contributorUserId === user.id,
            authorshipAgreementStatus:
              d.contributorUserId === user.id ? 'Agreed' : 'Pending Agreement',
            authorshipOrderNote: d.authorshipOrderNote || null,
            disputeStatus: 'None',
          })
          .returning();

        if (d.contributorUserId !== user.id) {
          await createPortalNotification({
            userId: d.contributorUserId,
            category: 'CRediT Ledger',
            title: 'CRediT Contribution Record Awaiting Your Acknowledgment',
            message: `${user.fullName} logged CRediT roles (${d.creditRoles.join(', ')}). Review and acknowledge authorship agreement in Contributions.`,
            linkTab: 'contributions',
          });
        }

        res.status(201).json({
          record: {
            ...created,
            creditRoles: d.creditRoles,
            createdAt: created.createdAt.toISOString(),
            updatedAt: created.updatedAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to log CRediT record:', error);
        res.status(500).json({ error: 'Unable to record CRediT contribution.' });
      }
    },
  );

  app.patch(
    '/api/credit-ledger/:id',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const user = req.dbUser!;
        const rows = await db
          .select()
          .from(creditContributions)
          .where(eq(creditContributions.id, id))
          .limit(1);
        if (rows.length === 0) {
          res.status(404).json({ error: 'CRediT contribution record not found.' });
          return;
        }
        const prev = rows[0];
        const isContributor = prev.contributorUserId === user.id;
        const canManageProject = await canAccessProject(user, prev.projectId);
        if (!isContributor && !canManageProject) {
          res.status(403).json({ error: 'Unauthorized CRediT record access.' });
          return;
        }

        const action = String(req.body?.action || '');
        const updates: Partial<typeof creditContributions.$inferInsert> = {
          updatedAt: new Date(),
        };

        if (action === 'acknowledge_intern' && isContributor) {
          updates.internAcknowledged = true;
          if (prev.researcherAcknowledged && prev.disputeStatus !== 'Open') {
            updates.authorshipAgreementStatus = 'Agreed';
          }
        } else if (
          action === 'acknowledge_researcher' &&
          (user.role === 'researcher' || user.role === 'admin')
        ) {
          updates.researcherAcknowledged = true;
          if (prev.internAcknowledged && prev.disputeStatus !== 'Open') {
            updates.authorshipAgreementStatus = 'Agreed';
          }
          if (typeof req.body?.authorshipOrderNote === 'string') {
            updates.authorshipOrderNote = req.body.authorshipOrderNote.trim();
          }
        } else if (action === 'open_dispute') {
          const reason = String(req.body?.disputeReason || '').trim();
          if (reason.length < 10) {
            res.status(400).json({
              error:
                'Please provide a documented dispute reason (at least 10 characters).',
            });
            return;
          }
          updates.disputeStatus = 'Open';
          updates.disputeReason = reason;
          updates.authorshipAgreementStatus = 'Disputed';
          await notifyAllAdmins({
            category: 'Authorship Dispute',
            title: `CRediT Authorship Dispute Opened (#${id})`,
            message: `${user.fullName} opened a contribution dispute on Project #${prev.projectId}.`,
            linkTab: 'approvals',
          });
        } else if (
          action === 'resolve_dispute' &&
          (user.role === 'researcher' || user.role === 'admin')
        ) {
          const resolution = String(
            req.body?.disputeResolutionNote || '',
          ).trim();
          if (resolution.length < 10) {
            res.status(400).json({
              error: 'Please record a documented dispute resolution note.',
            });
            return;
          }
          updates.disputeStatus = 'Resolved';
          updates.disputeResolutionNote = resolution;
          updates.authorshipAgreementStatus =
            prev.researcherAcknowledged && prev.internAcknowledged
              ? 'Agreed'
              : 'Pending Agreement';
        } else {
          res.status(400).json({ error: 'Invalid CRediT ledger action.' });
          return;
        }

        const [updated] = await db
          .update(creditContributions)
          .set(updates)
          .where(eq(creditContributions.id, id))
          .returning();

        res.json({
          record: {
            ...updated,
            creditRoles: safeJsonParse<CreditRole[]>(
              updated.creditRolesJson,
              [],
            ),
            createdAt: updated.createdAt.toISOString(),
            updatedAt: updated.updatedAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to update CRediT record:', error);
        res.status(500).json({ error: 'Unable to update CRediT record.' });
      }
    },
  );

  // ---------- BOOK DEVELOPMENT & CHAPTER PLANNING MODULE ----------

  app.get(
    '/api/researcher/books',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const user = req.dbUser!;
        const books =
          user.role === 'admin'
            ? await db
                .select()
                .from(bookProjects)
                .orderBy(desc(bookProjects.updatedAt))
            : await db
                .select()
                .from(bookProjects)
                .where(eq(bookProjects.leadResearcherId, user.id))
                .orderBy(desc(bookProjects.updatedAt));

        const bookIds = books.map((b) => b.id);
        const chapters =
          bookIds.length > 0
            ? await db
                .select()
                .from(bookChapters)
                .where(inArray(bookChapters.bookId, bookIds))
                .orderBy(asc(bookChapters.chapterNumber), asc(bookChapters.id))
            : [];

        res.json({
          books: books.map((b) => ({
            ...b,
            chapters: chapters
              .filter((c) => c.bookId === b.id)
              .map((c) => ({
                ...c,
                updatedAt: c.updatedAt.toISOString(),
              })),
            createdAt: b.createdAt.toISOString(),
            updatedAt: b.updatedAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Failed to load book projects:', error);
        res.status(500).json({ error: 'Unable to load book projects.' });
      }
    },
  );

  const bookCreateSchema = z.object({
    title: z.string().trim().min(3).max(220),
    subtitle: z.string().trim().max(240).nullable().optional(),
    domain: z.enum(RESEARCH_DOMAINS),
    linkedProjectId: z.number().int().positive().nullable().optional(),
    synopsis: z.string().trim().min(15).max(3000),
    targetPublisher: z.string().trim().max(180).nullable().optional(),
    isbnOrMetadata: z.string().trim().max(240).nullable().optional(),
    referencesText: z.string().trim().max(4000).optional(),
    manuscriptStatus: z.enum(BOOK_MANUSCRIPT_STATUSES).optional(),
    editorialNotes: z.string().trim().max(2000).nullable().optional(),
  });

  app.post(
    '/api/researcher/books',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const parsed = bookCreateSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Please complete required book fields.' });
          return;
        }
        const d = parsed.data;
        const [created] = await db
          .insert(bookProjects)
          .values({
            leadResearcherId: req.dbUser!.id,
            linkedProjectId: d.linkedProjectId ?? null,
            title: d.title,
            subtitle: d.subtitle || null,
            domain: d.domain,
            synopsis: d.synopsis,
            targetPublisher: d.targetPublisher || null,
            isbnOrMetadata: d.isbnOrMetadata || null,
            referencesText: d.referencesText ?? '',
            manuscriptStatus: d.manuscriptStatus ?? 'Proposal',
            editorialNotes: d.editorialNotes || null,
          })
          .returning();

        res.status(201).json({
          book: {
            ...created,
            chapters: [],
            createdAt: created.createdAt.toISOString(),
            updatedAt: created.updatedAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to create book project:', error);
        res.status(500).json({ error: 'Unable to create book project.' });
      }
    },
  );

  app.patch(
    '/api/researcher/books/:id',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const user = req.dbUser!;
        const existing = await db
          .select()
          .from(bookProjects)
          .where(eq(bookProjects.id, id))
          .limit(1);
        if (existing.length === 0) {
          res.status(404).json({ error: 'Book project not found.' });
          return;
        }
        if (
          user.role !== 'admin' &&
          existing[0].leadResearcherId !== user.id
        ) {
          res.status(403).json({ error: 'Unauthorized book modification.' });
          return;
        }
        const parsed = bookCreateSchema.partial().safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid book update fields.' });
          return;
        }
        const [updated] = await db
          .update(bookProjects)
          .set({ ...parsed.data, updatedAt: new Date() })
          .where(eq(bookProjects.id, id))
          .returning();

        res.json({
          book: {
            ...updated,
            createdAt: updated.createdAt.toISOString(),
            updatedAt: updated.updatedAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to update book:', error);
        res.status(500).json({ error: 'Unable to update book project.' });
      }
    },
  );

  const chapterSchema = z.object({
    chapterNumber: z.number().int().min(1).max(200),
    title: z.string().trim().min(2).max(200),
    assignedUserId: z.number().int().positive().nullable().optional(),
    assignedAuthorName: z.string().trim().max(120).optional(),
    abstract: z.string().trim().max(2000).optional(),
    manuscriptUrl: safeOptionalUrl,
    referencesText: z.string().trim().max(4000).optional(),
    editorialStatus: z.enum(CHAPTER_EDITORIAL_STATUSES).optional(),
    editorialFeedback: z.string().trim().max(2000).nullable().optional(),
    wordCount: z.number().int().min(0).max(500000).optional(),
  });

  app.post(
    '/api/researcher/books/:bookId/chapters',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const bookId = Number(req.params.bookId);
        const user = req.dbUser!;
        const books = await db
          .select()
          .from(bookProjects)
          .where(eq(bookProjects.id, bookId))
          .limit(1);
        if (books.length === 0) {
          res.status(404).json({ error: 'Book project not found.' });
          return;
        }
        if (user.role !== 'admin' && books[0].leadResearcherId !== user.id) {
          res.status(403).json({ error: 'Unauthorized book access.' });
          return;
        }
        const parsed = chapterSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid chapter details.' });
          return;
        }
        const d = parsed.data;
        let authorName = d.assignedAuthorName || 'Unassigned';
        if (d.assignedUserId) {
          const found = await db
            .select({ fullName: users.fullName })
            .from(users)
            .where(eq(users.id, d.assignedUserId))
            .limit(1);
          if (found[0]?.fullName) authorName = found[0].fullName;
        }

        const [created] = await db
          .insert(bookChapters)
          .values({
            bookId,
            chapterNumber: d.chapterNumber,
            title: d.title,
            assignedUserId: d.assignedUserId ?? null,
            assignedAuthorName: authorName,
            abstract: d.abstract ?? '',
            manuscriptUrl: d.manuscriptUrl || null,
            referencesText: d.referencesText ?? '',
            editorialStatus: d.editorialStatus ?? 'Planned',
            editorialFeedback: d.editorialFeedback || null,
            wordCount: d.wordCount ?? 0,
          })
          .returning();

        if (d.assignedUserId && d.assignedUserId !== user.id) {
          await createPortalNotification({
            userId: d.assignedUserId,
            category: 'Book Chapter',
            title: `Chapter ${d.chapterNumber} Assigned: ${d.title}`,
            message: `You were assigned a chapter in "${books[0].title}".`,
            linkTab: 'workspace',
          });
        }

        res.status(201).json({
          chapter: { ...created, updatedAt: created.updatedAt.toISOString() },
        });
      } catch (error) {
        console.error('Failed to add chapter:', error);
        res.status(500).json({ error: 'Unable to add book chapter.' });
      }
    },
  );

  app.patch(
    '/api/researcher/books/:bookId/chapters/:chapterId',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const bookId = Number(req.params.bookId);
        const chapterId = Number(req.params.chapterId);
        const user = req.dbUser!;
        const books = await db
          .select()
          .from(bookProjects)
          .where(eq(bookProjects.id, bookId))
          .limit(1);
        if (books.length === 0) {
          res.status(404).json({ error: 'Book project not found.' });
          return;
        }
        if (user.role !== 'admin' && books[0].leadResearcherId !== user.id) {
          res.status(403).json({ error: 'Unauthorized chapter modification.' });
          return;
        }
        const parsed = chapterSchema.partial().safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid chapter update.' });
          return;
        }
        const [updated] = await db
          .update(bookChapters)
          .set({ ...parsed.data, updatedAt: new Date() })
          .where(
            and(eq(bookChapters.id, chapterId), eq(bookChapters.bookId, bookId)),
          )
          .returning();

        if (!updated) {
          res.status(404).json({ error: 'Chapter not found.' });
          return;
        }
        res.json({
          chapter: { ...updated, updatedAt: updated.updatedAt.toISOString() },
        });
      } catch (error) {
        console.error('Failed to update chapter:', error);
        res.status(500).json({ error: 'Unable to update book chapter.' });
      }
    },
  );

  // ---------- LIVE SESSION PROPOSALS (FRI & SUN 7-9 PM ASIA/KOLKATA) ----------

  const proposeSessionSchema = z.object({
    projectId: z.number().int().positive().nullable().optional(),
    title: z.string().trim().min(3).max(200),
    sessionDay: z.enum(['Friday', 'Sunday']),
    sessionDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
    activityType: z.enum(INTERNSHIP_ACTIVITIES),
    agenda: z.string().trim().min(10).max(2000),
    meetingLink: safeOptionalUrl,
    maxCapacity: z.number().int().min(5).max(60).optional(),
    individualReviewSlots: z.boolean().optional(),
  });

  app.post(
    '/api/researcher/sessions/propose',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const parsed = proposeSessionSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error:
              'Proposed sessions must fall on Friday or Sunday (YYYY-MM-DD) within the 7:00–9:00 PM Asia/Kolkata window.',
          });
          return;
        }
        const d = parsed.data;
        const user = req.dbUser!;

        const dateCheck = isValidIstSessionDate(d.sessionDate, d.sessionDay);
        if (!dateCheck.valid) {
          res.status(400).json({ error: dateCheck.reason });
          return;
        }

        // Verify cohort scheduling capacity rule: max 3 concurrent tracks per date window
        const sameDateSessions = await db
          .select({ id: cohortSessions.id })
          .from(cohortSessions)
          .where(
            and(
              eq(cohortSessions.sessionDate, d.sessionDate),
              inArray(cohortSessions.approvalStatus, ['Approved', 'Proposed']),
            ),
          );
        if (sameDateSessions.length >= 3) {
          res.status(409).json({
            error:
              'This Friday/Sunday 7:00–9:00 PM Asia/Kolkata window has reached the 3-track cohort capacity limit. Please choose another date.',
          });
          return;
        }

        const approvalStatus = user.role === 'admin' ? 'Approved' : 'Proposed';
        const [created] = await db
          .insert(cohortSessions)
          .values({
            projectId: d.projectId ?? null,
            proposedByUserId: user.id,
            approvalStatus,
            maxCapacity: d.maxCapacity ?? 25,
            title: d.title,
            sessionDay: d.sessionDay,
            sessionDate: d.sessionDate,
            startTimeIst: '19:00',
            endTimeIst: '21:00',
            timezone: 'Asia/Kolkata',
            activityType: d.activityType,
            agenda: d.agenda,
            meetingLink: d.meetingLink || null,
            hostName: user.fullName || user.email,
            individualReviewSlots: d.individualReviewSlots ?? true,
          })
          .returning();

        if (approvalStatus === 'Proposed') {
          await notifyAllAdmins({
            category: 'Session Proposal',
            title: `Live Session Proposal (${d.sessionDay} ${d.sessionDate})`,
            message: `${user.fullName} proposed "${d.title}" for the 7:00–9:00 PM Asia/Kolkata slot.`,
            linkTab: 'approvals',
          });
        }

        res.status(201).json({
          session: { ...created, createdAt: created.createdAt.toISOString() },
        });
      } catch (error) {
        console.error('Failed to propose live session:', error);
        res.status(500).json({ error: 'Unable to submit live session proposal.' });
      }
    },
  );

  // ---------- CREDENTIAL RECOMMENDATIONS ----------

  app.get(
    '/api/researcher/recommendations',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const user = req.dbUser!;
        const rows =
          user.role === 'admin'
            ? await db
                .select({
                  rec: credentialRecommendations,
                  internName: users.fullName,
                  projectTitle: researchProjects.title,
                })
                .from(credentialRecommendations)
                .innerJoin(
                  users,
                  eq(credentialRecommendations.internUserId, users.id),
                )
                .leftJoin(
                  researchProjects,
                  eq(credentialRecommendations.projectId, researchProjects.id),
                )
                .orderBy(desc(credentialRecommendations.createdAt))
            : await db
                .select({
                  rec: credentialRecommendations,
                  internName: users.fullName,
                  projectTitle: researchProjects.title,
                })
                .from(credentialRecommendations)
                .innerJoin(
                  users,
                  eq(credentialRecommendations.internUserId, users.id),
                )
                .leftJoin(
                  researchProjects,
                  eq(credentialRecommendations.projectId, researchProjects.id),
                )
                .where(
                  eq(credentialRecommendations.recommendedByUserId, user.id),
                )
                .orderBy(desc(credentialRecommendations.createdAt));

        res.json({
          recommendations: rows.map(({ rec, internName, projectTitle }) => ({
            ...rec,
            internName,
            projectTitle: projectTitle ?? null,
            createdAt: rec.createdAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Failed to load credential recommendations:', error);
        res
          .status(500)
          .json({ error: 'Unable to load credential recommendations.' });
      }
    },
  );

  const recCreateSchema = z.object({
    projectId: z.number().int().positive().nullable().optional(),
    internUserId: z.number().int().positive(),
    documentCategory: z.enum(CREDENTIAL_DOCUMENT_TYPES),
    rationale: z.string().trim().min(10).max(1500),
  });

  app.post(
    '/api/researcher/recommendations',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const parsed = recCreateSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error: 'Select an intern, document category, and provide rationale.',
          });
          return;
        }
        const d = parsed.data;
        const user = req.dbUser!;

        if (user.role !== 'admin') {
          const authProjectIds = await getAuthorizedProjectIds(user);
          if (
            d.projectId &&
            authProjectIds !== null &&
            !authProjectIds.includes(d.projectId)
          ) {
            res.status(403).json({
              error: 'Forbidden: You may only recommend credentials for your authorized research projects.',
            });
            return;
          }
          const internRel = await db
            .select({ id: internshipApplications.id })
            .from(internshipApplications)
            .where(
              and(
                eq(internshipApplications.userId, d.internUserId),
                authProjectIds && authProjectIds.length > 0
                  ? or(
                      eq(internshipApplications.assignedMentorId, user.id),
                      inArray(internshipApplications.projectId, authProjectIds),
                    )
                  : eq(internshipApplications.assignedMentorId, user.id),
              ),
            )
            .limit(1);
          if (internRel.length === 0) {
            res.status(403).json({
              error: 'Forbidden: You may only recommend credentials for interns mentored on your projects.',
            });
            return;
          }
        }

        const [created] = await db
          .insert(credentialRecommendations)
          .values({
            projectId: d.projectId ?? null,
            internUserId: d.internUserId,
            recommendedByUserId: user.id,
            documentCategory: d.documentCategory,
            rationale: d.rationale,
            status: 'Pending Admin',
          })
          .returning();

        await notifyAllAdmins({
          category: 'Credential Recommendation',
          title: `Credential Recommended: ${d.documentCategory}`,
          message: `${user.fullName} recommended a ${d.documentCategory} for Intern #${d.internUserId}.`,
          linkTab: 'approvals',
        });

        res.status(201).json({
          recommendation: {
            ...created,
            createdAt: created.createdAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to create recommendation:', error);
        res.status(500).json({ error: 'Unable to submit recommendation.' });
      }
    },
  );

  // ---------- ADMINISTRATOR GOVERNANCE & APPROVAL WORKFLOWS ----------

  app.get(
    '/api/admin/governance-queue',
    requireAuth,
    requireRoles(['admin']),
    async (_req: AuthRequest, res) => {
      try {
        const [
          pendingResearchers,
          pendingProjects,
          enrollmentRequests,
          sessionProposals,
          credRecs,
          disputes,
        ] = await Promise.all([
          db
            .select()
            .from(users)
            .where(
              inArray(users.researcherVerificationStatus, [
                'Pending Review',
                'Changes Requested',
                'Verified',
              ]),
            )
            .orderBy(desc(users.createdAt)),
          db
            .select()
            .from(researchProjects)
            .where(
              inArray(researchProjects.approvalStatus, [
                'Submitted for Approval',
                'Draft',
                'Changes Requested',
              ]),
            )
            .orderBy(desc(researchProjects.updatedAt)),
          db
            .select({
              app: internshipApplications,
              projectTitle: researchProjects.title,
            })
            .from(internshipApplications)
            .leftJoin(
              researchProjects,
              eq(internshipApplications.projectId, researchProjects.id),
            )
            .where(
              eq(internshipApplications.enrollmentApprovalRequested, true),
            )
            .orderBy(desc(internshipApplications.createdAt)),
          db
            .select()
            .from(cohortSessions)
            .where(eq(cohortSessions.approvalStatus, 'Proposed'))
            .orderBy(asc(cohortSessions.sessionDate)),
          db
            .select({
              rec: credentialRecommendations,
              internName: users.fullName,
              projectTitle: researchProjects.title,
            })
            .from(credentialRecommendations)
            .innerJoin(
              users,
              eq(credentialRecommendations.internUserId, users.id),
            )
            .leftJoin(
              researchProjects,
              eq(credentialRecommendations.projectId, researchProjects.id),
            )
            .where(eq(credentialRecommendations.status, 'Pending Admin'))
            .orderBy(desc(credentialRecommendations.createdAt)),
          db
            .select({
              record: creditContributions,
              projectTitle: researchProjects.title,
            })
            .from(creditContributions)
            .innerJoin(
              researchProjects,
              eq(creditContributions.projectId, researchProjects.id),
            )
            .where(
              inArray(creditContributions.disputeStatus, [
                'Open',
                'Under Mediation',
              ]),
            ),
        ]);

        res.json({
          queue: {
            researcherVerifications: pendingResearchers.map((u) => ({
              id: u.id,
              fullName: u.fullName,
              email: u.email,
              role: u.role,
              country: u.country,
              professionalTitle: u.professionalTitle,
              researcherCategory: u.researcherCategory,
              highestQualification: u.highestQualification,
              specialization: u.specialization,
              organizationName: u.organizationName,
              organizationWebsite: u.organizationWebsite,
              department: u.department,
              professionalDesignation: u.professionalDesignation,
              affiliationProofUrl: u.affiliationProofUrl,
              cvUrl: u.cvUrl,
              orcidUrl: u.orcidUrl,
              isVerifiedResearcher: u.isVerifiedResearcher,
              researcherVerificationStatus: u.researcherVerificationStatus,
              affiliationVerificationStatus: u.affiliationVerificationStatus,
              verificationNotes: u.verificationNotes,
            })),
            projectApprovals: pendingProjects.map((p) =>
              serializeResearchProject(p, false),
            ),
            enrollmentRequests: enrollmentRequests.map(
              ({ app, projectTitle }) => ({
                ...app,
                projectTitle:
                  projectTitle ??
                  app.customIdeaTitle ??
                  'General Research Track',
                createdAt: app.createdAt.toISOString(),
              }),
            ),
            sessionProposals: sessionProposals.map((s) => ({
              ...s,
              createdAt: s.createdAt.toISOString(),
            })),
            credentialRecommendations: credRecs.map(
              ({ rec, internName, projectTitle }) => ({
                ...rec,
                internName,
                projectTitle: projectTitle ?? null,
                createdAt: rec.createdAt.toISOString(),
              }),
            ),
            openCreditDisputes: disputes.map(({ record, projectTitle }) => ({
              ...record,
              projectTitle,
              creditRoles: safeJsonParse<CreditRole[]>(
                record.creditRolesJson,
                [],
              ),
              createdAt: record.createdAt.toISOString(),
              updatedAt: record.updatedAt.toISOString(),
            })),
          },
        });
      } catch (error) {
        console.error('Failed to load admin governance queue:', error);
        res.status(500).json({ error: 'Unable to load governance queue.' });
      }
    },
  );

  app.patch(
    '/api/admin/researcher-verifications/:userId',
    requireAuth,
    requireRoles(['admin']),
    async (req: AuthRequest, res) => {
      try {
        const userId = Number(req.params.userId);
        const verificationStatus = String(
          req.body?.researcherVerificationStatus || 'Verified',
        );
        const affiliationStatus = String(
          req.body?.affiliationVerificationStatus || 'Verified',
        );
        const verificationNotes = req.body?.verificationNotes
          ? String(req.body.verificationNotes).trim()
          : null;

        const isVerified = verificationStatus === 'Verified';
        const existing = await db
          .select()
          .from(users)
          .where(eq(users.id, userId))
          .limit(1);
        if (existing.length === 0) {
          res.status(404).json({ error: 'Researcher account not found.' });
          return;
        }

        // Permanent Role Immutability Invariant: never convert a role-locked intern into a researcher
        if (
          isVerified &&
          existing[0].role === 'intern' &&
          existing[0].roleLockedAt !== null
        ) {
          res.status(403).json({
            error:
              'Role immutability policy: this account is permanently locked as an Intern and cannot be reassigned to Researcher.',
          });
          return;
        }

        const nextRole =
          isVerified &&
          existing[0].role === 'intern' &&
          existing[0].roleLockedAt === null
            ? 'researcher'
            : existing[0].role;

        const [updated] = await db
          .update(users)
          .set({
            role: nextRole,
            isVerifiedResearcher: isVerified,
            researcherVerificationStatus: verificationStatus,
            affiliationVerificationStatus:
              existing[0].affiliationVerificationStatus === 'Not Required'
                ? 'Not Required'
                : affiliationStatus,
            verificationNotes,
          })
          .where(eq(users.id, userId))
          .returning();

        await createPortalNotification({
          userId: updated.id,
          category: 'Verification',
          title: `Researcher Verification: ${verificationStatus}`,
          message:
            verificationNotes ||
            (isVerified
              ? 'Your identity and researcher credentials have been verified. You now have access to the Researcher Portal.'
              : `Administrator updated your verification status to ${verificationStatus}.`),
          linkTab: 'profile',
        });

        res.json({ ok: true, isVerifiedResearcher: updated.isVerifiedResearcher });
      } catch (error) {
        console.error('Failed to update researcher verification:', error);
        res.status(500).json({ error: 'Unable to update verification status.' });
      }
    },
  );

  app.patch(
    '/api/admin/project-approvals/:id',
    requireAuth,
    requireRoles(['admin']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const approvalStatus =
          req.body?.approvalStatus === 'Approved'
            ? 'Approved'
            : 'Changes Requested';
        const adminApprovalNote = req.body?.adminApprovalNote
          ? String(req.body.adminApprovalNote).trim()
          : null;
        const requestedCapacity =
          req.body?.capacity !== undefined && req.body?.capacity !== null
            ? Number(req.body.capacity)
            : null;
        const validCapacity =
          requestedCapacity !== null &&
          Number.isInteger(requestedCapacity) &&
          requestedCapacity >= 1 &&
          requestedCapacity <= 200
            ? requestedCapacity
            : null;

        const [updated] = await db
          .update(researchProjects)
          .set({
            approvalStatus,
            isDraft: approvalStatus !== 'Approved',
            applicationStatus:
              approvalStatus === 'Approved' ? 'Open' : 'Draft Only',
            adminApprovalNote,
            ...(validCapacity !== null ? { capacity: validCapacity } : {}),
            updatedAt: new Date(),
          })
          .where(eq(researchProjects.id, id))
          .returning();

        if (!updated) {
          res.status(404).json({ error: 'Research project not found.' });
          return;
        }

        if (updated.leadResearcherId) {
          await createPortalNotification({
            userId: updated.leadResearcherId,
            category: 'Project Approval',
            title: `Project ${approvalStatus}: ${updated.title}`,
            message:
              adminApprovalNote ||
              (approvalStatus === 'Approved'
                ? 'Your project has been approved and is now active according to its visibility settings.'
                : 'Administrator requested revisions before publication.'),
            linkTab: 'projects',
          });
        }

        res.json({ project: serializeResearchProject(updated, false) });
      } catch (error) {
        console.error('Failed to update project approval:', error);
        res.status(500).json({ error: 'Unable to update project approval.' });
      }
    },
  );

  app.patch(
    '/api/admin/enrollment-requests/:appId',
    requireAuth,
    requireRoles(['admin']),
    async (req: AuthRequest, res) => {
      try {
        const appId = Number(req.params.appId);
        const approve = Boolean(req.body?.approve);
        const targetStatus = approve ? 'Enrolled' : 'Waitlisted';

        const updated = await db.transaction(async (tx) => {
          const [prev] = await tx
            .select()
            .from(internshipApplications)
            .where(eq(internshipApplications.id, appId))
            .limit(1);
          if (!prev) {
            throw new Error('NOT_FOUND');
          }

          if (!isValidApplicationTransition(prev.status, targetStatus)) {
            throw new Error(`INVALID_TRANSITION:${prev.status}->${targetStatus}`);
          }

          if (approve && prev.status !== 'Enrolled' && prev.projectId) {
            const reserved = await tx
              .update(researchProjects)
              .set({
                filledSeats: sql`${researchProjects.filledSeats} + 1`,
                updatedAt: new Date(),
              })
              .where(
                and(
                  eq(researchProjects.id, prev.projectId),
                  sql`${researchProjects.filledSeats} < ${researchProjects.capacity}`,
                ),
              )
              .returning({ id: researchProjects.id });

            if (reserved.length === 0) {
              throw new Error('PROJECT_FULL');
            }
          }

          const now = new Date();
          const months = prev.preferredDuration.includes('6') ? 6 : 3;
          const endDate = new Date(now);
          endDate.setMonth(endDate.getMonth() + months);

          const [row] = await tx
            .update(internshipApplications)
            .set({
              status: targetStatus,
              enrollmentApprovalRequested: false,
              enrolledAt: approve ? now : prev.enrolledAt,
              targetEndDate: approve ? endDate : prev.targetEndDate,
            })
            .where(eq(internshipApplications.id, appId))
            .returning();
          return row;
        });

        await createPortalNotification({
          userId: updated.userId,
          category: 'Enrollment',
          title: approve
            ? 'Internship Enrollment Approved'
            : 'Enrollment Request Waitlisted',
          message: approve
            ? 'Your enrollment has been administratively approved. Welcome to the cohort!'
            : 'Your enrollment request was placed on the waitlist.',
          linkTab: 'my-research',
        });

        res.json({ application: updated });
      } catch (error) {
        if (error instanceof Error && error.message === 'NOT_FOUND') {
          res.status(404).json({ error: 'Application not found.' });
          return;
        }
        if (error instanceof Error && error.message === 'PROJECT_FULL') {
          res.status(409).json({
            error: 'Assigned research project has reached maximum intern capacity.',
          });
          return;
        }
        if (error instanceof Error && error.message.startsWith('INVALID_TRANSITION:')) {
          res.status(409).json({
            error: `Invalid enrollment state transition (${error.message.replace('INVALID_TRANSITION:', '')}).`,
          });
          return;
        }
        console.error('Failed to process enrollment request:', error);
        res.status(500).json({ error: 'Unable to process enrollment request.' });
      }
    },
  );

  app.patch(
    '/api/admin/session-proposals/:id',
    requireAuth,
    requireRoles(['admin']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const approvalStatus =
          req.body?.approvalStatus === 'Approved' ? 'Approved' : 'Declined';
        const [updated] = await db
          .update(cohortSessions)
          .set({ approvalStatus })
          .where(eq(cohortSessions.id, id))
          .returning();
        if (!updated) {
          res.status(404).json({ error: 'Session proposal not found.' });
          return;
        }
        if (updated.proposedByUserId) {
          await createPortalNotification({
            userId: updated.proposedByUserId,
            category: 'Live Session',
            title: `Session Proposal ${approvalStatus}: ${updated.title}`,
            message: `${updated.sessionDay} ${updated.sessionDate} (7:00–9:00 PM IST) status updated to ${approvalStatus}.`,
            linkTab: 'sessions',
          });
        }
        res.json({ session: updated });
      } catch (error) {
        console.error('Failed to review session proposal:', error);
        res.status(500).json({ error: 'Unable to update session proposal.' });
      }
    },
  );

  app.patch(
    '/api/admin/credential-recommendations/:id',
    requireAuth,
    requireRoles(['admin']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const approve = Boolean(req.body?.approve);
        const rows = await db
          .select({
            rec: credentialRecommendations,
            internName: users.fullName,
            projectTitle: researchProjects.title,
            projectDomain: researchProjects.domain,
          })
          .from(credentialRecommendations)
          .innerJoin(
            users,
            eq(credentialRecommendations.internUserId, users.id),
          )
          .leftJoin(
            researchProjects,
            eq(credentialRecommendations.projectId, researchProjects.id),
          )
          .where(eq(credentialRecommendations.id, id))
          .limit(1);

        if (rows.length === 0) {
          res.status(404).json({ error: 'Recommendation not found.' });
          return;
        }
        const { rec, internName, projectTitle, projectDomain } = rows[0];

        await db
          .update(credentialRecommendations)
          .set({ status: approve ? 'Issued' : 'Declined' })
          .where(eq(credentialRecommendations.id, id));

        let issuedCredential = null;
        if (approve) {
          const [createdCred] = await db
            .insert(credentials)
            .values({
              userId: rec.internUserId,
              verificationCode: generateVerificationCode(),
              holderName: internName || `Intern #${rec.internUserId}`,
              credentialType: `Research Internship ${rec.documentCategory}`,
              documentCategory: rec.documentCategory,
              projectTitle: projectTitle || 'Eerevna Labs Research Programme',
              domain: projectDomain || 'Interdisciplinary',
              status: 'Verified',
              notes: rec.rationale,
              issuedByUserId: req.dbUser!.id,
            })
            .returning();
          issuedCredential = createdCred;

          await createPortalNotification({
            userId: rec.internUserId,
            category: 'Credential Issued',
            title: `${rec.documentCategory} Authorized & Issued`,
            message: `Verification code ${createdCred.verificationCode} is now live with QR verification in your Certificates tab.`,
            linkTab: 'certificates',
          });
        }

        res.json({ ok: true, credential: issuedCredential });
      } catch (error) {
        console.error('Failed to process credential recommendation:', error);
        res.status(500).json({ error: 'Unable to process recommendation.' });
      }
    },
  );
}
