import type { Express } from 'express';
import { and, asc, desc, eq, ilike, inArray, isNull, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  cohortSessions,
  credentials,
  internContributions,
  internshipApplications,
  internshipCohorts,
  internTasks,
  notifications,
  projectCollaborators,
  researchIdeas,
  researchJournalEntries,
  researchProjects,
  sessionAttendance,
  sharedResources,
  supportTickets,
  users,
  workspaceItems,
} from '../db/schema.ts';
import { ensureDraftSeedData } from '../db/seed.ts';
import {
  requireAuth,
  requireRoles,
  type AuthRequest,
} from '../middleware/auth.ts';
import {
  CREDENTIAL_DOCUMENT_TYPES,
  IDEA_VISIBILITIES,
  INTERNSHIP_APPLICATION_STATES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  WORKSPACE_ITEM_TYPES,
  type IdeaVersionEntry,
  type TaskRubricCriterion,
  type TaskVersionEntry,
} from '../types/research.ts';
import {
  isSafeHttpUrl,
  isValidApplicationTransition,
  isValidIstSessionDate,
  isValidTaskTransition,
} from '../lib/researchDomainLogic.ts';

const safeOptionalUrl = z
  .string()
  .trim()
  .max(400)
  .nullable()
  .optional()
  .refine((v) => isSafeHttpUrl(v), 'Links must use http:// or https://.');

/**
 * Returns authorized project IDs and mentee intern user IDs for a researcher
 * (strictly scoped to lead projects, accepted collaborations, and assigned mentees).
 */
async function getResearcherScope(user: NonNullable<AuthRequest['dbUser']>): Promise<{
  projectIds: number[];
  menteeUserIds: number[];
}> {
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
          eq(projectCollaborators.status, 'Accepted'),
          or(
            eq(projectCollaborators.inviteeUserId, user.id),
            ilike(projectCollaborators.inviteeEmail, user.email),
          ),
        ),
      ),
  ]);

  const projectIds = Array.from(
    new Set([...owned.map((p) => p.id), ...collab.map((c) => c.projectId)]),
  );

  const appScope =
    projectIds.length > 0
      ? or(
          eq(internshipApplications.assignedMentorId, user.id),
          inArray(internshipApplications.projectId, projectIds),
        )
      : eq(internshipApplications.assignedMentorId, user.id);

  const menteeApps = await db
    .select({ userId: internshipApplications.userId })
    .from(internshipApplications)
    .where(appScope);

  const menteeUserIds = Array.from(new Set(menteeApps.map((a) => a.userId)));
  return { projectIds, menteeUserIds };
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function createPortalNotification(params: {
  userId: number;
  category: string;
  title: string;
  message: string;
  linkTab?: string | null;
}) {
  try {
    await db.insert(notifications).values({
      userId: params.userId,
      category: params.category,
      title: params.title,
      message: params.message,
      linkTab: params.linkTab ?? null,
    });
  } catch (err) {
    console.error('Failed to insert portal notification:', err);
  }
}

export function registerInternshipAndPortalRoutes(app: Express) {
  // ---------- COHORT CONFIGURATION (PUBLIC READ + ADMIN CONFIG) ----------

  app.get('/api/cohorts', async (_req, res) => {
    try {
      await ensureDraftSeedData();
      const rows = await db
        .select()
        .from(internshipCohorts)
        .orderBy(asc(internshipCohorts.durationMonths), asc(internshipCohorts.id));
      res.json({
        cohorts: rows.map((c) => ({
          ...c,
          updatedAt: c.updatedAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('Failed to fetch cohorts:', error);
      res.status(500).json({ error: 'Unable to load internship cohort settings.' });
    }
  });

  const cohortSchema = z.object({
    title: z.string().trim().min(3).max(160),
    durationMonths: z.union([z.literal(3), z.literal(6)]),
    cohortStartDate: z.string().trim().min(2).max(80),
    cohortEndDate: z.string().trim().min(2).max(80),
    feeStructure: z.string().trim().min(2).max(160),
    stipendStatus: z.string().trim().min(2).max(160),
    isActive: z.boolean().optional(),
  });

  app.post(
    '/api/admin/cohorts',
    requireAuth,
    requireRoles(['admin']),
    async (req: AuthRequest, res) => {
      try {
        const parsed = cohortSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid cohort configuration fields.' });
          return;
        }
        const d = parsed.data;
        const [created] = await db
          .insert(internshipCohorts)
          .values({
            title: d.title,
            durationMonths: d.durationMonths,
            mode: 'Remote',
            sessionDays: 'Friday & Sunday',
            sessionTime: '7:00 PM – 9:00 PM Asia/Kolkata',
            cohortStartDate: d.cohortStartDate,
            cohortEndDate: d.cohortEndDate,
            feeStructure: d.feeStructure,
            stipendStatus: d.stipendStatus,
            isActive: d.isActive ?? true,
          })
          .returning();

        res.status(201).json({
          cohort: { ...created, updatedAt: created.updatedAt.toISOString() },
        });
      } catch (error) {
        console.error('Failed to create cohort:', error);
        res.status(500).json({ error: 'Unable to create internship cohort.' });
      }
    },
  );

  app.patch(
    '/api/admin/cohorts/:id',
    requireAuth,
    requireRoles(['admin']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const parsed = cohortSchema.partial().safeParse(req.body);
        if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
          res.status(400).json({ error: 'Invalid cohort update.' });
          return;
        }
        const [updated] = await db
          .update(internshipCohorts)
          .set({
            ...parsed.data,
            mode: 'Remote',
            sessionDays: 'Friday & Sunday',
            sessionTime: '7:00 PM – 9:00 PM Asia/Kolkata',
            updatedAt: new Date(),
          })
          .where(eq(internshipCohorts.id, id))
          .returning();

        if (!updated) {
          res.status(404).json({ error: 'Cohort configuration not found.' });
          return;
        }
        res.json({
          cohort: { ...updated, updatedAt: updated.updatedAt.toISOString() },
        });
      } catch (error) {
        console.error('Failed to update cohort:', error);
        res.status(500).json({ error: 'Unable to save cohort settings.' });
      }
    },
  );

  // ---------- EXTENDED INTERNSHIP APPLICATIONS (DRAFT + 8 STATES) ----------

  const extendedAppSchema = z.object({
    projectId: z.number().int().positive().nullable().optional(),
    cohortId: z.number().int().positive().nullable().optional(),
    applicantName: z.string().trim().min(2).max(120),
    phone: z.string().trim().max(40).nullable().optional(),
    education: z.string().trim().max(120).nullable().optional(),
    institution: z.string().trim().max(180).nullable().optional(),
    qualification: z.string().trim().max(140).nullable().optional(),
    specialization: z.string().trim().max(140).nullable().optional(),
    researchInterests: z.string().trim().max(600).nullable().optional(),
    submissionMode: z.enum(['existing_project', 'own_idea']).optional(),
    customIdeaTitle: z.string().trim().max(220).nullable().optional(),
    customIdeaAbstract: z.string().trim().max(3000).nullable().optional(),
    applicantRole: z.string().trim().min(2).max(80).optional(),
    academicBackground: z.string().trim().max(600).optional(),
    preferredDuration: z.string().trim().min(2).max(60),
    relevantSkills: z.string().trim().max(800).nullable().optional(),
    priorExperience: z.string().trim().max(2000).nullable().optional(),
    weeklyAvailability: z.string().trim().max(160).nullable().optional(),
    statementOfInterest: z.string().trim().max(4000),
    cvUrl: safeOptionalUrl,
    portfolioUrl: safeOptionalUrl,
    policyConsent: z.boolean(),
    saveAsDraft: z.boolean().optional(),
  });

  app.post('/api/intern/applications', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.dbUser!.role === 'researcher' && req.dbUser!.roleLockedAt !== null) {
        res.status(403).json({
          error:
            'Researcher accounts are permanently role-locked and cannot apply as research interns.',
        });
        return;
      }

      const parsed = extendedAppSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Please complete the required internship application fields with valid http/https links.',
        });
        return;
      }
      const d = parsed.data;
      const isDraft = Boolean(d.saveAsDraft);
      if (!isDraft) {
        if (!d.policyConsent) {
          res.status(400).json({
            error:
              'You must consent to the Eerevna Labs research programme policies before submitting.',
          });
          return;
        }
        if (d.statementOfInterest.length < 20) {
          res.status(400).json({
            error: 'Motivation / statement of interest must be at least 20 characters.',
          });
          return;
        }
      }

      const targetProjectId =
        d.submissionMode === 'own_idea' ? null : (d.projectId ?? null);

      if (targetProjectId) {
        const [proj] = await db
          .select()
          .from(researchProjects)
          .where(eq(researchProjects.id, targetProjectId))
          .limit(1);

        if (!proj || proj.visibility !== 'Public' || proj.approvalStatus !== 'Approved') {
          res.status(404).json({
            error: 'Selected research project is not publicly open for applications.',
          });
          return;
        }
        if (!isDraft) {
          if (proj.applicationStatus === 'Closed') {
            res.status(409).json({
              error: 'Applications for this research project are currently closed.',
            });
            return;
          }
          if (proj.filledSeats >= proj.capacity) {
            res.status(409).json({
              error: 'This research project has reached its maximum intern seat capacity.',
            });
            return;
          }
        }

        const existingApps = await db
          .select({ id: internshipApplications.id, status: internshipApplications.status })
          .from(internshipApplications)
          .where(
            and(
              eq(internshipApplications.userId, req.dbUser!.id),
              eq(internshipApplications.projectId, targetProjectId),
            ),
          );
        const activeDup = existingApps.some(
          (a) => !['Rejected', 'Withdrawn', 'Expired'].includes(a.status),
        );
        if (activeDup) {
          res.status(409).json({
            error: 'You already have an active or draft application for this research project.',
          });
          return;
        }
      }

      const backgroundSummary =
        d.academicBackground && d.academicBackground.length >= 4
          ? d.academicBackground
          : [d.qualification, d.specialization, d.institution]
              .filter(Boolean)
              .join(' · ') || 'Submitted via Internship Application';

      const [created] = await db
        .insert(internshipApplications)
        .values({
          userId: req.dbUser!.id,
          projectId:
            d.submissionMode === 'own_idea' ? null : (d.projectId ?? null),
          cohortId: d.cohortId ?? null,
          applicantName: d.applicantName,
          applicantEmail: req.dbUser!.email,
          phone: d.phone || null,
          education: d.education || null,
          institution: d.institution || null,
          qualification: d.qualification || null,
          specialization: d.specialization || null,
          researchInterests: d.researchInterests || null,
          submissionMode: d.submissionMode ?? 'existing_project',
          customIdeaTitle: d.customIdeaTitle || null,
          customIdeaAbstract: d.customIdeaAbstract || null,
          applicantRole: d.applicantRole ?? 'Research Intern',
          academicBackground: backgroundSummary,
          preferredDuration: d.preferredDuration,
          relevantSkills: d.relevantSkills || null,
          priorExperience: d.priorExperience || null,
          weeklyAvailability: d.weeklyAvailability || null,
          statementOfInterest: d.statementOfInterest || 'Draft application in progress',
          cvUrl: d.cvUrl || null,
          portfolioUrl: d.portfolioUrl || null,
          policyConsent: d.policyConsent,
          status: isDraft ? 'Draft' : 'Submitted',
        })
        .returning();

      if (!isDraft) {
        await createPortalNotification({
          userId: req.dbUser!.id,
          category: 'Application',
          title: 'Research Internship Application Submitted',
          message: `Your ${d.preferredDuration} remote research internship application has been recorded for review.`,
          linkTab: 'my-research',
        });
      }

      res.status(201).json({
        application: {
          ...created,
          enrolledAt: created.enrolledAt?.toISOString() ?? null,
          targetEndDate: created.targetEndDate?.toISOString() ?? null,
          createdAt: created.createdAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('Extended application submission failed:', error);
      res.status(500).json({ error: 'Unable to save internship application.' });
    }
  });

  app.patch(
    '/api/intern/applications/:id',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const existing = await db
          .select()
          .from(internshipApplications)
          .where(
            and(
              eq(internshipApplications.id, id),
              eq(internshipApplications.userId, req.dbUser!.id),
            ),
          )
          .limit(1);

        if (existing.length === 0) {
          res.status(404).json({ error: 'Application not found.' });
          return;
        }

        // Allow applicant to withdraw non-terminal, non-enrolled applications cleanly
        const withdrawRequested = req.body?.action === 'withdraw';
        if (withdrawRequested) {
          if (
            ['Enrolled', 'Rejected', 'Withdrawn', 'Expired'].includes(
              existing[0].status,
            )
          ) {
            res.status(409).json({
              error: `Cannot withdraw an application currently in '${existing[0].status}' state.`,
            });
            return;
          }
          const [withdrawn] = await db
            .update(internshipApplications)
            .set({ status: 'Withdrawn' })
            .where(eq(internshipApplications.id, id))
            .returning();
          res.json({
            application: {
              ...withdrawn,
              enrolledAt: withdrawn.enrolledAt?.toISOString() ?? null,
              targetEndDate: withdrawn.targetEndDate?.toISOString() ?? null,
              createdAt: withdrawn.createdAt.toISOString(),
            },
          });
          return;
        }

        if (existing[0].status !== 'Draft') {
          res.status(400).json({
            error: 'Only Draft applications can be edited by the applicant.',
          });
          return;
        }

        const submitNow = Boolean(req.body?.submitNow);
        if (submitNow && !req.body?.policyConsent && !existing[0].policyConsent) {
          res.status(400).json({
            error: 'Policy consent is required before final submission.',
          });
          return;
        }

        const [updated] = await db
          .update(internshipApplications)
          .set({
            status: submitNow ? 'Submitted' : 'Draft',
            policyConsent:
              req.body?.policyConsent !== undefined
                ? Boolean(req.body.policyConsent)
                : existing[0].policyConsent,
            statementOfInterest:
              typeof req.body?.statementOfInterest === 'string' &&
              req.body.statementOfInterest.trim().length > 0
                ? req.body.statementOfInterest.trim()
                : existing[0].statementOfInterest,
          })
          .where(eq(internshipApplications.id, id))
          .returning();

        if (submitNow) {
          await createPortalNotification({
            userId: req.dbUser!.id,
            category: 'Application',
            title: 'Draft Application Submitted',
            message: 'Your draft research internship application has been submitted for review.',
            linkTab: 'my-research',
          });
        }

        res.json({
          application: {
            ...updated,
            enrolledAt: updated.enrolledAt?.toISOString() ?? null,
            targetEndDate: updated.targetEndDate?.toISOString() ?? null,
            createdAt: updated.createdAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to update draft application:', error);
        res.status(500).json({ error: 'Unable to update application.' });
      }
    },
  );

  // Mentor/Admin review & enrollment state transition across all states (strictly scoped)
  const adminAppStatusSchema = z.object({
    status: z.enum(INTERNSHIP_APPLICATION_STATES),
    reviewerNote: z.string().trim().max(1200).nullable().optional(),
    assignedMentorId: z.number().int().positive().nullable().optional(),
    projectId: z.number().int().positive().nullable().optional(),
  });

  app.patch(
    '/api/mentor/applications/:id',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const parsed = adminAppStatusSchema.safeParse(req.body);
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

        const isAdmin = req.dbUser!.role === 'admin';
        if (!isAdmin) {
          const scope = await getResearcherScope(req.dbUser!);
          const authorized =
            prev.assignedMentorId === req.dbUser!.id ||
            (prev.projectId !== null && scope.projectIds.includes(prev.projectId));
          if (!authorized) {
            res.status(403).json({
              error: 'Forbidden: You may only review applications for your authorized projects.',
            });
            return;
          }
          if (parsed.data.status === 'Enrolled') {
            res.status(403).json({
              error:
                'Final enrollment requires Administrator approval. Use Accepted or Enrollment Pending to request enrollment.',
            });
            return;
          }
        }

        if (!isValidApplicationTransition(prev.status, parsed.data.status)) {
          res.status(409).json({
            error: `Invalid application state transition from '${prev.status}' to '${parsed.data.status}'.`,
          });
          return;
        }

        const targetProjectId =
          parsed.data.projectId !== undefined ? parsed.data.projectId : prev.projectId;

        const updated = await db.transaction(async (tx) => {
          const transitioningToEnrolled =
            parsed.data.status === 'Enrolled' && prev.status !== 'Enrolled';
          const leavingEnrolled =
            prev.status === 'Enrolled' && parsed.data.status !== 'Enrolled';

          if (transitioningToEnrolled && targetProjectId) {
            const reserved = await tx
              .update(researchProjects)
              .set({
                filledSeats: sql`${researchProjects.filledSeats} + 1`,
                updatedAt: new Date(),
              })
              .where(
                and(
                  eq(researchProjects.id, targetProjectId),
                  sql`${researchProjects.filledSeats} < ${researchProjects.capacity}`,
                ),
              )
              .returning({ id: researchProjects.id });
            if (reserved.length === 0) {
              throw new Error('PROJECT_FULL');
            }
          }

          if (leavingEnrolled && prev.projectId) {
            await tx
              .update(researchProjects)
              .set({
                filledSeats: sql`GREATEST(0, ${researchProjects.filledSeats} - 1)`,
                updatedAt: new Date(),
              })
              .where(eq(researchProjects.id, prev.projectId));
          }

          const updates: Partial<typeof internshipApplications.$inferInsert> = {
            status: parsed.data.status,
            reviewerNote:
              parsed.data.reviewerNote !== undefined
                ? parsed.data.reviewerNote
                : prev.reviewerNote,
          };
          if (isAdmin && parsed.data.assignedMentorId !== undefined) {
            updates.assignedMentorId = parsed.data.assignedMentorId;
          }
          if (isAdmin && parsed.data.projectId !== undefined) {
            updates.projectId = parsed.data.projectId;
          }

          if (transitioningToEnrolled && !prev.enrolledAt) {
            const now = new Date();
            const months = prev.preferredDuration.includes('6') ? 6 : 3;
            const endDate = new Date(now);
            endDate.setMonth(endDate.getMonth() + months);
            updates.enrolledAt = now;
            updates.targetEndDate = endDate;
            if (!updates.assignedMentorId && !prev.assignedMentorId) {
              updates.assignedMentorId = req.dbUser!.id;
            }
          }

          const [row] = await tx
            .update(internshipApplications)
            .set(updates)
            .where(eq(internshipApplications.id, id))
            .returning();
          return row;
        });

        await createPortalNotification({
          userId: updated.userId,
          category: 'Application',
          title: `Application Status: ${updated.status}`,
          message:
            updated.reviewerNote ||
            `Your research internship application status was updated to ${updated.status}.`,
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
        if (error instanceof Error && error.message === 'PROJECT_FULL') {
          res.status(409).json({
            error: 'Assigned research project has reached maximum intern seat capacity.',
          });
          return;
        }
        console.error('Failed to update application state:', error);
        res.status(500).json({ error: 'Unable to update application.' });
      }
    },
  );

  // ---------- INTERN DASHBOARD OVERVIEW (100% REAL DB STATS) ----------

  app.get('/api/intern/overview', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.dbUser!.id;

      const [myApps, myTasks, myAttendance, allSessions, myNotifs, myContribs, myCreds] =
        await Promise.all([
          db
            .select({
              app: internshipApplications,
              projectTitle: researchProjects.title,
              projectDomain: researchProjects.domain,
              projectStage: researchProjects.stage,
            })
            .from(internshipApplications)
            .leftJoin(
              researchProjects,
              eq(internshipApplications.projectId, researchProjects.id),
            )
            .where(eq(internshipApplications.userId, uid))
            .orderBy(desc(internshipApplications.createdAt)),
          db
            .select()
            .from(internTasks)
            .where(eq(internTasks.internUserId, uid))
            .orderBy(asc(internTasks.deadline)),
          db
            .select()
            .from(sessionAttendance)
            .where(eq(sessionAttendance.userId, uid))
            .orderBy(desc(sessionAttendance.recordedAt)),
          db
            .select()
            .from(cohortSessions)
            .orderBy(asc(cohortSessions.sessionDate)),
          db
            .select()
            .from(notifications)
            .where(eq(notifications.userId, uid))
            .orderBy(desc(notifications.createdAt))
            .limit(20),
          db
            .select()
            .from(internContributions)
            .where(eq(internContributions.userId, uid)),
          db
            .select()
            .from(credentials)
            .where(eq(credentials.userId, uid)),
        ]);

      const activeEnrollment =
        myApps.find((r) => r.app.status === 'Enrolled') ||
        myApps.find((r) => r.app.status === 'Accepted') ||
        myApps[0] ||
        null;

      let mentorInfo: { id: number; fullName: string; email: string } | null =
        null;
      if (activeEnrollment?.app.assignedMentorId) {
        const mentorRows = await db
          .select({
            id: users.id,
            fullName: users.fullName,
            email: users.email,
          })
          .from(users)
          .where(eq(users.id, activeEnrollment.app.assignedMentorId))
          .limit(1);
        mentorInfo = mentorRows[0] ?? null;
      }

      let remainingDays: number | null = null;
      if (activeEnrollment?.app.targetEndDate) {
        const diffMs =
          activeEnrollment.app.targetEndDate.getTime() - Date.now();
        remainingDays = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const cancelledSessionIds = new Set(
        allSessions
          .filter(
            (s) =>
              s.approvalStatus === 'Cancelled' || s.approvalStatus === 'Declined',
          )
          .map((s) => s.id),
      );
      const upcomingSessions = allSessions
        .filter(
          (s) => s.sessionDate >= todayIso && s.approvalStatus === 'Approved',
        )
        .slice(0, 4);

      // Cancelled or declined sessions never reduce intern attendance percentage
      const activeAttendance = myAttendance.filter(
        (a) => !cancelledSessionIds.has(a.sessionId),
      );
      const presentCount = activeAttendance.filter(
        (a) => a.status === 'Present',
      ).length;
      const totalAttendanceRecords = activeAttendance.length;
      const attendanceRate =
        totalAttendanceRecords > 0
          ? Math.round((presentCount / totalAttendanceRecords) * 100)
          : null;

      const approvedTasks = myTasks.filter((t) => t.status === 'Approved').length;
      const pendingTasks = myTasks.filter(
        (t) =>
          t.status === 'Assigned' ||
          t.status === 'In Progress' ||
          t.status === 'Revision Required',
      ).length;
      const taskCompletionPct =
        myTasks.length > 0
          ? Math.round((approvedTasks / myTasks.length) * 100)
          : null;

      const recentFeedback: Array<{
        source: string;
        title: string;
        comment: string;
        date: string;
      }> = [];
      for (const t of myTasks) {
        if (t.mentorComments) {
          recentFeedback.push({
            source: 'Task Review',
            title: t.title,
            comment: t.mentorComments,
            date: t.updatedAt.toISOString(),
          });
        }
      }
      for (const a of myAttendance) {
        if (a.mentorReviewNote) {
          recentFeedback.push({
            source: 'Weekly Session Review',
            title: `Session #${a.sessionId}`,
            comment: a.mentorReviewNote,
            date: a.recordedAt.toISOString(),
          });
        }
      }
      if (activeEnrollment?.app.reviewerNote) {
        recentFeedback.push({
          source: 'Enrollment Review',
          title:
            activeEnrollment.projectTitle ||
            activeEnrollment.app.customIdeaTitle ||
            'Research Application',
          comment: activeEnrollment.app.reviewerNote,
          date: activeEnrollment.app.createdAt.toISOString(),
        });
      }

      res.json({
        overview: {
          activeApplication: activeEnrollment
            ? {
                id: activeEnrollment.app.id,
                status: activeEnrollment.app.status,
                preferredDuration: activeEnrollment.app.preferredDuration,
                submissionMode: activeEnrollment.app.submissionMode,
                projectId: activeEnrollment.app.projectId,
                projectTitle:
                  activeEnrollment.projectTitle ||
                  activeEnrollment.app.customIdeaTitle ||
                  'Unassigned Track',
                projectDomain:
                  activeEnrollment.projectDomain || 'Interdisciplinary',
                projectStage: activeEnrollment.projectStage || 'Proposed',
                enrolledAt:
                  activeEnrollment.app.enrolledAt?.toISOString() ?? null,
                targetEndDate:
                  activeEnrollment.app.targetEndDate?.toISOString() ?? null,
                remainingDays,
              }
            : null,
          mentor: mentorInfo,
          taskStats: {
            total: myTasks.length,
            pending: pendingTasks,
            approved: approvedTasks,
            completionPct: taskCompletionPct,
          },
          attendanceStats: {
            present: presentCount,
            recorded: totalAttendanceRecords,
            ratePct: attendanceRate,
          },
          approvedContributions: myContribs.filter(
            (c) => c.status === 'Approved',
          ).length,
          totalContributions: myContribs.length,
          verifiedCredentialsCount: myCreds.filter(
            (c) => c.status === 'Verified',
          ).length,
          unreadNotifications: myNotifs.filter((n) => !n.isRead).length,
          upcomingSessions: upcomingSessions.map((s) => ({
            ...s,
            createdAt: s.createdAt.toISOString(),
          })),
          recentFeedback: recentFeedback.slice(0, 5),
        },
      });
    } catch (error) {
      console.error('Failed to build intern overview:', error);
      res.status(500).json({ error: 'Unable to load dashboard statistics.' });
    }
  });

  // ---------- TASK MANAGEMENT (LIFECYCLE, RUBRICS & VERSION HISTORY) ----------

  app.get('/api/intern/tasks', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rows = await db
        .select({
          task: internTasks,
          projectTitle: researchProjects.title,
        })
        .from(internTasks)
        .leftJoin(researchProjects, eq(internTasks.projectId, researchProjects.id))
        .where(eq(internTasks.internUserId, req.dbUser!.id))
        .orderBy(asc(internTasks.deadline), desc(internTasks.updatedAt));

      const mentorIds = Array.from(
        new Set(
          rows
            .map((r) => r.task.mentorUserId)
            .filter((v): v is number => typeof v === 'number'),
        ),
      );
      const mentorMap = new Map<number, string>();
      if (mentorIds.length > 0) {
        const mentors = await db
          .select({ id: users.id, fullName: users.fullName })
          .from(users)
          .where(inArray(users.id, mentorIds));
        for (const m of mentors) mentorMap.set(m.id, m.fullName);
      }

      res.json({
        tasks: rows.map(({ task, projectTitle }) => ({
          id: task.id,
          internUserId: task.internUserId,
          mentorUserId: task.mentorUserId,
          mentorName: task.mentorUserId
            ? mentorMap.get(task.mentorUserId) ?? 'Assigned Mentor'
            : 'Eerevna Research Desk',
          projectId: task.projectId,
          projectTitle: projectTitle ?? null,
          title: task.title,
          description: task.description,
          objectives: task.objectives,
          deadline: task.deadline,
          priority: task.priority,
          status: task.status,
          attachmentUrl: task.attachmentUrl,
          submissionLink: task.submissionLink,
          submissionNotes: task.submissionNotes,
          rubric: safeJsonParse<TaskRubricCriterion[]>(task.rubricJson, []),
          mentorComments: task.mentorComments,
          versionHistory: safeJsonParse<TaskVersionEntry[]>(
            task.versionHistoryJson,
            [],
          ),
          createdAt: task.createdAt.toISOString(),
          updatedAt: task.updatedAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('Failed to fetch intern tasks:', error);
      res.status(500).json({ error: 'Unable to load assigned tasks.' });
    }
  });

  app.patch(
    '/api/intern/tasks/:id',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const rows = await db
          .select()
          .from(internTasks)
          .where(
            and(
              eq(internTasks.id, id),
              eq(internTasks.internUserId, req.dbUser!.id),
            ),
          )
          .limit(1);

        if (rows.length === 0) {
          res.status(404).json({ error: 'Task not found.' });
          return;
        }
        const task = rows[0];
        if (task.status === 'Approved') {
          res.status(409).json({
            error: 'This task has already been approved by your mentor and is locked against edits.',
          });
          return;
        }
        const action = req.body?.action;

        if (action === 'start') {
          if (!isValidTaskTransition(task.status, 'In Progress')) {
            res.status(409).json({
              error: `Cannot start a task currently in '${task.status}' state.`,
            });
            return;
          }
          const [updated] = await db
            .update(internTasks)
            .set({ status: 'In Progress', updatedAt: new Date() })
            .where(eq(internTasks.id, id))
            .returning();
          res.json({ task: updated });
          return;
        }

        if (action === 'submit') {
          if (!isValidTaskTransition(task.status, 'Submitted')) {
            res.status(409).json({
              error: `Cannot submit a task currently in '${task.status}' state.`,
            });
            return;
          }
          const submissionLink =
            typeof req.body?.submissionLink === 'string'
              ? req.body.submissionLink.trim()
              : '';
          const submissionNotes =
            typeof req.body?.submissionNotes === 'string'
              ? req.body.submissionNotes.trim()
              : '';

          if (!submissionLink || !isSafeHttpUrl(submissionLink)) {
            res.status(400).json({
              error: 'Please provide a valid http:// or https:// submission link (document, repository, or artifact URL).',
            });
            return;
          }

          const history = safeJsonParse<TaskVersionEntry[]>(
            task.versionHistoryJson,
            [],
          );
          const nextVersion: TaskVersionEntry = {
            version: history.length + 1,
            submittedAt: new Date().toISOString(),
            submissionLink,
            notes: submissionNotes || 'Submitted deliverable for mentor review',
            statusAtSnapshot: 'Submitted',
          };
          const updatedHistory = [nextVersion, ...history];

          const [updated] = await db
            .update(internTasks)
            .set({
              status: 'Submitted',
              submissionLink,
              submissionNotes: submissionNotes || null,
              versionHistoryJson: JSON.stringify(updatedHistory),
              updatedAt: new Date(),
            })
            .where(eq(internTasks.id, id))
            .returning();

          if (task.mentorUserId) {
            await createPortalNotification({
              userId: task.mentorUserId,
              category: 'Task Submission',
              title: `Task Submitted: ${task.title}`,
              message: `${req.dbUser!.fullName} submitted Version ${nextVersion.version} for review.`,
              linkTab: 'tasks',
            });
          }

          res.json({ task: updated });
          return;
        }

        res.status(400).json({ error: 'Unsupported task action.' });
      } catch (error) {
        console.error('Failed to update intern task:', error);
        res.status(500).json({ error: 'Unable to update task status.' });
      }
    },
  );

  // Mentor/Admin Task Management (Strictly Scoped to Authorized Projects & Mentees)
  app.get(
    '/api/mentor/tasks',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        let rows;
        if (req.dbUser!.role === 'admin') {
          rows = await db
            .select({
              task: internTasks,
              internName: users.fullName,
              projectTitle: researchProjects.title,
            })
            .from(internTasks)
            .innerJoin(users, eq(internTasks.internUserId, users.id))
            .leftJoin(researchProjects, eq(internTasks.projectId, researchProjects.id))
            .orderBy(desc(internTasks.updatedAt));
        } else {
          const scope = await getResearcherScope(req.dbUser!);
          const cond =
            scope.projectIds.length > 0
              ? or(
                  eq(internTasks.mentorUserId, req.dbUser!.id),
                  inArray(internTasks.projectId, scope.projectIds),
                )
              : eq(internTasks.mentorUserId, req.dbUser!.id);
          rows = await db
            .select({
              task: internTasks,
              internName: users.fullName,
              projectTitle: researchProjects.title,
            })
            .from(internTasks)
            .innerJoin(users, eq(internTasks.internUserId, users.id))
            .leftJoin(researchProjects, eq(internTasks.projectId, researchProjects.id))
            .where(cond)
            .orderBy(desc(internTasks.updatedAt));
        }

        res.json({
          tasks: rows.map(({ task, internName, projectTitle }) => ({
            id: task.id,
            internUserId: task.internUserId,
            internName,
            mentorUserId: task.mentorUserId,
            projectId: task.projectId,
            projectTitle: projectTitle ?? null,
            title: task.title,
            description: task.description,
            objectives: task.objectives,
            deadline: task.deadline,
            priority: task.priority,
            status: task.status,
            attachmentUrl: task.attachmentUrl,
            submissionLink: task.submissionLink,
            submissionNotes: task.submissionNotes,
            rubric: safeJsonParse<TaskRubricCriterion[]>(task.rubricJson, []),
            mentorComments: task.mentorComments,
            versionHistory: safeJsonParse<TaskVersionEntry[]>(
              task.versionHistoryJson,
              [],
            ),
            createdAt: task.createdAt.toISOString(),
            updatedAt: task.updatedAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Failed to fetch mentor tasks:', error);
        res.status(500).json({ error: 'Unable to load assigned mentee tasks.' });
      }
    },
  );

  const createTaskSchema = z.object({
    internUserId: z.number().int().positive(),
    projectId: z.number().int().positive().nullable().optional(),
    title: z.string().trim().min(3).max(200),
    description: z.string().trim().min(10).max(2000),
    objectives: z.string().trim().min(5).max(1500),
    deadline: z.string().trim().min(4).max(40),
    priority: z.enum(TASK_PRIORITIES),
    attachmentUrl: safeOptionalUrl,
    rubric: z
      .array(
        z.object({
          criterion: z.string().trim().min(2).max(120),
          maxScore: z.number().int().min(1).max(100),
          score: z.number().min(0).max(100).nullable(),
          comment: z.string().max(300).optional(),
        }),
      )
      .optional(),
  });

  app.post(
    '/api/mentor/tasks',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const parsed = createTaskSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Please complete all required task fields with valid http/https links.' });
          return;
        }
        const d = parsed.data;

        if (req.dbUser!.role !== 'admin') {
          const scope = await getResearcherScope(req.dbUser!);
          if (d.projectId && !scope.projectIds.includes(d.projectId)) {
            res.status(403).json({
              error: 'Forbidden: You may only assign tasks under your authorized research projects.',
            });
            return;
          }
          if (!scope.menteeUserIds.includes(d.internUserId)) {
            res.status(403).json({
              error: 'Forbidden: You may only assign tasks to interns associated with your projects or mentorship.',
            });
            return;
          }
        }

        const defaultRubric: TaskRubricCriterion[] = d.rubric?.length
          ? d.rubric
          : [
              { criterion: 'Methodological Rigor', maxScore: 25, score: null },
              { criterion: 'Literature & Citation Accuracy', maxScore: 25, score: null },
              { criterion: 'Clarity of Analysis', maxScore: 25, score: null },
              { criterion: 'Timeliness & Documentation', maxScore: 25, score: null },
            ];

        const [created] = await db
          .insert(internTasks)
          .values({
            internUserId: d.internUserId,
            mentorUserId: req.dbUser!.id,
            projectId: d.projectId ?? null,
            title: d.title,
            description: d.description,
            objectives: d.objectives,
            deadline: d.deadline,
            priority: d.priority,
            status: 'Assigned',
            attachmentUrl: d.attachmentUrl || null,
            rubricJson: JSON.stringify(defaultRubric),
            versionHistoryJson: '[]',
          })
          .returning();

        await createPortalNotification({
          userId: d.internUserId,
          category: 'Task Assigned',
          title: `New Task Assigned: ${d.title}`,
          message: `Priority: ${d.priority} · Due ${d.deadline}. Review objectives in Assigned Tasks.`,
          linkTab: 'tasks',
        });

        res.status(201).json({ task: created });
      } catch (error) {
        console.error('Failed to assign task:', error);
        res.status(500).json({ error: 'Unable to assign task.' });
      }
    },
  );

  app.patch(
    '/api/mentor/tasks/:id',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const status = req.body?.status;
        if (!Number.isInteger(id) || id <= 0 || !TASK_STATUSES.includes(status)) {
          res.status(400).json({ error: 'Invalid task lifecycle status.' });
          return;
        }

        const [existing] = await db
          .select()
          .from(internTasks)
          .where(eq(internTasks.id, id))
          .limit(1);

        if (!existing) {
          res.status(404).json({ error: 'Task not found.' });
          return;
        }

        if (req.dbUser!.role !== 'admin') {
          const scope = await getResearcherScope(req.dbUser!);
          const authorized =
            existing.mentorUserId === req.dbUser!.id ||
            (existing.projectId !== null &&
              scope.projectIds.includes(existing.projectId));
          if (!authorized) {
            res.status(403).json({
              error: 'Forbidden: You may only review tasks belonging to your mentees or projects.',
            });
            return;
          }
        }

        if (!isValidTaskTransition(existing.status, status)) {
          res.status(409).json({
            error: `Invalid task transition from '${existing.status}' to '${status}'.`,
          });
          return;
        }

        const mentorComments =
          typeof req.body?.mentorComments === 'string'
            ? req.body.mentorComments.trim()
            : null;
        const rubricUpdate = Array.isArray(req.body?.rubric)
          ? JSON.stringify(req.body.rubric)
          : undefined;

        const [updated] = await db
          .update(internTasks)
          .set({
            status,
            mentorComments,
            ...(rubricUpdate !== undefined ? { rubricJson: rubricUpdate } : {}),
            updatedAt: new Date(),
          })
          .where(eq(internTasks.id, id))
          .returning();

        await createPortalNotification({
          userId: updated.internUserId,
          category: 'Task Review',
          title: `Task ${status}: ${updated.title}`,
          message:
            mentorComments ||
            `Your mentor updated this task to ${status}.`,
          linkTab: 'tasks',
        });

        res.json({ task: updated });
      } catch (error) {
        console.error('Failed to review task:', error);
        res.status(500).json({ error: 'Unable to update task review.' });
      }
    },
  );

  // ---------- RESEARCH WORKSPACE (ALL 8 TOOLS) ----------

  app.get(
    '/api/intern/workspace',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const typeFilter =
          typeof req.query.type === 'string' ? req.query.type : '';
        const rows = typeFilter
          ? await db
              .select()
              .from(workspaceItems)
              .where(
                and(
                  eq(workspaceItems.userId, req.dbUser!.id),
                  eq(workspaceItems.itemType, typeFilter),
                ),
              )
              .orderBy(desc(workspaceItems.updatedAt))
          : await db
              .select()
              .from(workspaceItems)
              .where(eq(workspaceItems.userId, req.dbUser!.id))
              .orderBy(desc(workspaceItems.updatedAt));

        res.json({
          items: rows.map((r) => ({
            id: r.id,
            userId: r.userId,
            projectId: r.projectId,
            itemType: r.itemType,
            title: r.title,
            content: r.content,
            metadata: safeJsonParse<Record<string, string>>(r.metadataJson, {}),
            createdAt: r.createdAt.toISOString(),
            updatedAt: r.updatedAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Failed to load workspace items:', error);
        res.status(500).json({ error: 'Unable to load research workspace.' });
      }
    },
  );

  const workspaceCreateSchema = z.object({
    itemType: z.enum(WORKSPACE_ITEM_TYPES),
    title: z.string().trim().min(2).max(220),
    content: z.string().trim().min(2).max(8000),
    projectId: z.number().int().positive().nullable().optional(),
    metadata: z.record(z.string(), z.string()).optional(),
  });

  app.post(
    '/api/intern/workspace',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const parsed = workspaceCreateSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid workspace record.' });
          return;
        }
        const d = parsed.data;
        const [created] = await db
          .insert(workspaceItems)
          .values({
            userId: req.dbUser!.id,
            projectId: d.projectId ?? null,
            itemType: d.itemType,
            title: d.title,
            content: d.content,
            metadataJson: JSON.stringify(d.metadata ?? {}),
          })
          .returning();

        res.status(201).json({
          item: {
            id: created.id,
            userId: created.userId,
            projectId: created.projectId,
            itemType: created.itemType,
            title: created.title,
            content: created.content,
            metadata: safeJsonParse<Record<string, string>>(
              created.metadataJson,
              {},
            ),
            createdAt: created.createdAt.toISOString(),
            updatedAt: created.updatedAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to create workspace item:', error);
        res.status(500).json({ error: 'Unable to save workspace entry.' });
      }
    },
  );

  app.delete(
    '/api/intern/workspace/:id',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        await db
          .delete(workspaceItems)
          .where(
            and(
              eq(workspaceItems.id, id),
              eq(workspaceItems.userId, req.dbUser!.id),
            ),
          );
        res.json({ deletedId: id });
      } catch (error) {
        console.error('Failed to delete workspace item:', error);
        res.status(500).json({ error: 'Unable to delete workspace item.' });
      }
    },
  );

  // ---------- TWO-WAY SHARED RESOURCES ----------

  app.get('/api/resources', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      let rows;
      if (user.role === 'admin') {
        rows = await db
          .select()
          .from(sharedResources)
          .orderBy(desc(sharedResources.createdAt));
      } else if (user.role === 'researcher') {
        const scope = await getResearcherScope(user);
        const conditions = [eq(sharedResources.uploadedByUserId, user.id)];
        if (scope.projectIds.length > 0) {
          conditions.push(inArray(sharedResources.projectId, scope.projectIds));
        }
        if (scope.menteeUserIds.length > 0) {
          conditions.push(
            inArray(sharedResources.uploadedByUserId, scope.menteeUserIds),
          );
          conditions.push(
            inArray(sharedResources.targetInternId, scope.menteeUserIds),
          );
        }
        rows = await db
          .select()
          .from(sharedResources)
          .where(or(...conditions))
          .orderBy(desc(sharedResources.createdAt));
      } else {
        // Intern: strictly own uploads, resources explicitly targeted to THIS intern,
        // or general/project broadcasts for projects this intern is Accepted/Enrolled in (never another intern's targeted resource)
        const myEnrolledApps = await db
          .select({ projectId: internshipApplications.projectId })
          .from(internshipApplications)
          .where(
            and(
              eq(internshipApplications.userId, user.id),
              inArray(internshipApplications.status, ['Accepted', 'Enrolled']),
            ),
          );
        const enrolledProjectIds = myEnrolledApps
          .map((a) => a.projectId)
          .filter((pid): pid is number => typeof pid === 'number');

        const conditions = [
          eq(sharedResources.uploadedByUserId, user.id),
          eq(sharedResources.targetInternId, user.id),
          and(
            eq(sharedResources.direction, 'Researcher to Intern'),
            isNull(sharedResources.targetInternId),
            isNull(sharedResources.projectId),
          ),
        ];
        if (enrolledProjectIds.length > 0) {
          conditions.push(
            and(
              eq(sharedResources.direction, 'Researcher to Intern'),
              isNull(sharedResources.targetInternId),
              inArray(sharedResources.projectId, enrolledProjectIds),
            ),
          );
        }

        rows = await db
          .select()
          .from(sharedResources)
          .where(or(...conditions))
          .orderBy(desc(sharedResources.createdAt));
      }

      res.json({
        resources: rows.map((r) => ({
          ...r,
          createdAt: r.createdAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('Failed to load shared resources:', error);
      res.status(500).json({ error: 'Unable to load shared resources.' });
    }
  });

  const resourceSchema = z.object({
    title: z.string().trim().min(2).max(200),
    category: z.string().trim().min(2).max(60),
    resourceUrl: z
      .string()
      .trim()
      .min(8)
      .max(500)
      .refine((v) => isSafeHttpUrl(v), 'Resource link must use http:// or https://.'),
    description: z.string().trim().min(5).max(1200),
    projectId: z.number().int().positive().nullable().optional(),
    targetInternId: z.number().int().positive().nullable().optional(),
  });

  app.post('/api/resources', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = resourceSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please complete all resource fields with a valid http/https URL.' });
        return;
      }
      const user = req.dbUser!;
      if (user.role === 'researcher') {
        const scope = await getResearcherScope(user);
        if (
          parsed.data.projectId &&
          !scope.projectIds.includes(parsed.data.projectId)
        ) {
          res.status(403).json({
            error: 'Forbidden: You may only share resources into your authorized projects.',
          });
          return;
        }
        if (
          parsed.data.targetInternId &&
          !scope.menteeUserIds.includes(parsed.data.targetInternId)
        ) {
          res.status(403).json({
            error: 'Forbidden: You may only target resources to your assigned mentees.',
          });
          return;
        }
      }
      const direction =
        user.role === 'researcher' || user.role === 'admin'
          ? 'Researcher to Intern'
          : 'Intern to Researcher';

      const [created] = await db
        .insert(sharedResources)
        .values({
          uploadedByUserId: user.id,
          uploaderName: user.fullName || user.email,
          uploaderRole: user.role,
          projectId: parsed.data.projectId ?? null,
          targetInternId:
            user.role === 'intern' ? null : (parsed.data.targetInternId ?? null),
          title: parsed.data.title,
          category: parsed.data.category,
          resourceUrl: parsed.data.resourceUrl,
          description: parsed.data.description,
          direction,
        })
        .returning();

      if (parsed.data.targetInternId) {
        await createPortalNotification({
          userId: parsed.data.targetInternId,
          category: 'Resource Shared',
          title: `New Resource Shared: ${parsed.data.title}`,
          message: `${user.fullName} shared a ${parsed.data.category} resource with you.`,
          linkTab: 'resources',
        });
      }

      res.status(201).json({
        resource: { ...created, createdAt: created.createdAt.toISOString() },
      });
    } catch (error) {
      console.error('Failed to share resource:', error);
      res.status(500).json({ error: 'Unable to share resource.' });
    }
  });

  app.delete('/api/resources/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const user = req.dbUser!;
      if (user.role === 'admin') {
        await db.delete(sharedResources).where(eq(sharedResources.id, id));
      } else {
        await db
          .delete(sharedResources)
          .where(
            and(
              eq(sharedResources.id, id),
              eq(sharedResources.uploadedByUserId, user.id),
            ),
          );
      }
      res.json({ deletedId: id });
    } catch (error) {
      console.error('Failed to delete resource:', error);
      res.status(500).json({ error: 'Unable to delete resource.' });
    }
  });

  // ---------- RESEARCH IDEAS (PRIVATE BY DEFAULT + VERSION HISTORY) ----------

  app.get('/api/intern/ideas', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rows = await db
        .select()
        .from(researchIdeas)
        .where(eq(researchIdeas.userId, req.dbUser!.id))
        .orderBy(desc(researchIdeas.updatedAt));

      res.json({
        ideas: rows.map((r) => ({
          ...r,
          versionHistory: safeJsonParse<IdeaVersionEntry[]>(
            r.versionHistoryJson,
            [],
          ),
          createdAt: r.createdAt.toISOString(),
          updatedAt: r.updatedAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('Failed to load intern ideas:', error);
      res.status(500).json({ error: 'Unable to load research ideas.' });
    }
  });

  const ideaSchema = z.object({
    title: z.string().trim().min(5).max(220),
    abstract: z.string().trim().min(15).max(3000),
    researchProblem: z.string().trim().min(10).max(2000),
    hypothesis: z.string().trim().min(10).max(2000),
    methodology: z.string().trim().min(10).max(3000),
    expectedOutcomes: z.string().trim().min(10).max(2000),
    referencesText: z.string().trim().max(3000).optional(),
    collaborationPreferences: z.string().trim().max(800).optional(),
    visibility: z.enum(IDEA_VISIBILITIES).optional(),
    versionNote: z.string().trim().max(240).optional(),
  });

  app.post('/api/intern/ideas', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = ideaSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Please complete title, abstract, problem, hypothesis, methodology, and expected outcomes.',
        });
        return;
      }
      const d = parsed.data;
      const nowIso = new Date().toISOString();
      const initialHistory: IdeaVersionEntry[] = [
        {
          version: 1,
          recordedAt: nowIso,
          title: d.title,
          summaryNote:
            d.versionNote || 'Initial private draft recorded in Eerevna Labs',
        },
      ];

      // Strictly default to Private regardless of missing visibility
      const requestedVisibility = d.visibility ?? 'Private';
      const [created] = await db
        .insert(researchIdeas)
        .values({
          userId: req.dbUser!.id,
          title: d.title,
          abstract: d.abstract,
          researchProblem: d.researchProblem,
          hypothesis: d.hypothesis,
          methodology: d.methodology,
          expectedOutcomes: d.expectedOutcomes,
          referencesText: d.referencesText ?? '',
          collaborationPreferences: d.collaborationPreferences ?? '',
          visibility: requestedVisibility,
          adminDiscoveryApproved: false,
          versionNumber: 1,
          versionHistoryJson: JSON.stringify(initialHistory),
        })
        .returning();

      res.status(201).json({
        idea: {
          ...created,
          versionHistory: initialHistory,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('Failed to save research idea:', error);
      res.status(500).json({ error: 'Unable to record research idea.' });
    }
  });

  app.patch(
    '/api/intern/ideas/:id',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const existingRows = await db
          .select()
          .from(researchIdeas)
          .where(
            and(
              eq(researchIdeas.id, id),
              eq(researchIdeas.userId, req.dbUser!.id),
            ),
          )
          .limit(1);
        if (existingRows.length === 0) {
          res.status(404).json({ error: 'Research idea not found.' });
          return;
        }
        const prev = existingRows[0];
        const parsed = ideaSchema.partial().safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid idea update.' });
          return;
        }
        const d = parsed.data;
        const prevHistory = safeJsonParse<IdeaVersionEntry[]>(
          prev.versionHistoryJson,
          [],
        );
        const nextVersionNum = prev.versionNumber + 1;
        const nextHistory: IdeaVersionEntry[] = [
          {
            version: nextVersionNum,
            recordedAt: new Date().toISOString(),
            title: d.title ?? prev.title,
            summaryNote:
              d.versionNote ||
              (d.visibility && d.visibility !== prev.visibility
                ? `Visibility changed to ${d.visibility}`
                : 'Updated idea content'),
          },
          ...prevHistory,
        ];

        const [updated] = await db
          .update(researchIdeas)
          .set({
            title: d.title ?? prev.title,
            abstract: d.abstract ?? prev.abstract,
            researchProblem: d.researchProblem ?? prev.researchProblem,
            hypothesis: d.hypothesis ?? prev.hypothesis,
            methodology: d.methodology ?? prev.methodology,
            expectedOutcomes: d.expectedOutcomes ?? prev.expectedOutcomes,
            referencesText: d.referencesText ?? prev.referencesText,
            collaborationPreferences:
              d.collaborationPreferences ?? prev.collaborationPreferences,
            visibility: d.visibility ?? prev.visibility,
            adminDiscoveryApproved:
              d.visibility === 'Private' || d.visibility === 'Shared with Mentor'
                ? false
                : prev.adminDiscoveryApproved,
            versionNumber: nextVersionNum,
            versionHistoryJson: JSON.stringify(nextHistory),
            updatedAt: new Date(),
          })
          .where(eq(researchIdeas.id, id))
          .returning();

        res.json({
          idea: {
            ...updated,
            versionHistory: nextHistory,
            createdAt: updated.createdAt.toISOString(),
            updatedAt: updated.updatedAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to update research idea:', error);
        res.status(500).json({ error: 'Unable to update research idea.' });
      }
    },
  );

  // Mentors see ONLY their own mentees' shared ideas + admin-approved public discovery ideas; Admins see all non-private
  app.get(
    '/api/mentor/ideas',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        let rows;
        if (req.dbUser!.role === 'admin') {
          rows = await db
            .select({
              idea: researchIdeas,
              authorName: users.fullName,
            })
            .from(researchIdeas)
            .innerJoin(users, eq(researchIdeas.userId, users.id))
            .where(
              or(
                eq(researchIdeas.visibility, 'Shared with Mentor'),
                eq(researchIdeas.visibility, 'Approved for Public Discovery'),
              ),
            )
            .orderBy(desc(researchIdeas.updatedAt));
        } else {
          const scope = await getResearcherScope(req.dbUser!);
          const cond =
            scope.menteeUserIds.length > 0
              ? or(
                  and(
                    eq(researchIdeas.visibility, 'Approved for Public Discovery'),
                    eq(researchIdeas.adminDiscoveryApproved, true),
                  ),
                  and(
                    eq(researchIdeas.visibility, 'Shared with Mentor'),
                    inArray(researchIdeas.userId, scope.menteeUserIds),
                  ),
                )
              : and(
                  eq(researchIdeas.visibility, 'Approved for Public Discovery'),
                  eq(researchIdeas.adminDiscoveryApproved, true),
                );
          rows = await db
            .select({
              idea: researchIdeas,
              authorName: users.fullName,
            })
            .from(researchIdeas)
            .innerJoin(users, eq(researchIdeas.userId, users.id))
            .where(cond)
            .orderBy(desc(researchIdeas.updatedAt));
        }

        res.json({
          ideas: rows.map(({ idea, authorName }) => ({
            ...idea,
            authorName,
            versionHistory: safeJsonParse<IdeaVersionEntry[]>(
              idea.versionHistoryJson,
              [],
            ),
            createdAt: idea.createdAt.toISOString(),
            updatedAt: idea.updatedAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Failed to load shared intern ideas:', error);
        res.status(500).json({ error: 'Unable to load shared research ideas.' });
      }
    },
  );

  app.patch(
    '/api/admin/ideas/:id/approve-discovery',
    requireAuth,
    requireRoles(['admin']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const approved = Boolean(req.body?.approved);
        const [updated] = await db
          .update(researchIdeas)
          .set({
            adminDiscoveryApproved: approved,
            visibility: approved
              ? 'Approved for Public Discovery'
              : 'Shared with Mentor',
            updatedAt: new Date(),
          })
          .where(eq(researchIdeas.id, id))
          .returning();
        if (!updated) {
          res.status(404).json({ error: 'Research idea not found.' });
          return;
        }
        await createPortalNotification({
          userId: updated.userId,
          category: 'Research Idea',
          title: approved
            ? 'Research Idea Approved for Public Discovery'
            : 'Public Discovery Approval Revoked',
          message: `Status updated for "${updated.title}".`,
          linkTab: 'ideas',
        });
        res.json({ idea: updated });
      } catch (error) {
        console.error('Failed to update idea discovery approval:', error);
        res.status(500).json({ error: 'Unable to update idea approval.' });
      }
    },
  );

  // ---------- CONTRIBUTIONS & RESEARCH JOURNAL ----------

  app.get(
    '/api/intern/contributions',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const rows = await db
          .select()
          .from(internContributions)
          .where(eq(internContributions.userId, req.dbUser!.id))
          .orderBy(desc(internContributions.createdAt));
        res.json({
          contributions: rows.map((r) => ({
            ...r,
            createdAt: r.createdAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Failed to load contributions:', error);
        res.status(500).json({ error: 'Unable to load contributions.' });
      }
    },
  );

  app.post(
    '/api/intern/contributions',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const title = String(req.body?.title || '').trim();
        const description = String(req.body?.description || '').trim();
        const contributionType = String(
          req.body?.contributionType || 'Milestone',
        ).trim();
        const artifactUrl = req.body?.artifactUrl
          ? String(req.body.artifactUrl).trim()
          : null;
        if (title.length < 3 || description.length < 10) {
          res.status(400).json({
            error: 'Please enter a contribution title and description.',
          });
          return;
        }
        if (artifactUrl && !isSafeHttpUrl(artifactUrl)) {
          res.status(400).json({
            error: 'Artifact link must use a valid http:// or https:// URL.',
          });
          return;
        }
        const [created] = await db
          .insert(internContributions)
          .values({
            userId: req.dbUser!.id,
            contributionType,
            title,
            description,
            artifactUrl,
            status: 'Logged',
          })
          .returning();
        res.status(201).json({
          contribution: {
            ...created,
            createdAt: created.createdAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Failed to log contribution:', error);
        res.status(500).json({ error: 'Unable to log contribution.' });
      }
    },
  );

  app.get(
    '/api/mentor/contributions',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        let rows;
        if (req.dbUser!.role === 'admin') {
          rows = await db
            .select({
              contribution: internContributions,
              internName: users.fullName,
            })
            .from(internContributions)
            .innerJoin(users, eq(internContributions.userId, users.id))
            .orderBy(desc(internContributions.createdAt));
        } else {
          const scope = await getResearcherScope(req.dbUser!);
          rows =
            scope.menteeUserIds.length > 0
              ? await db
                  .select({
                    contribution: internContributions,
                    internName: users.fullName,
                  })
                  .from(internContributions)
                  .innerJoin(users, eq(internContributions.userId, users.id))
                  .where(
                    inArray(internContributions.userId, scope.menteeUserIds),
                  )
                  .orderBy(desc(internContributions.createdAt))
              : [];
        }
        res.json({
          contributions: rows.map(({ contribution, internName }) => ({
            ...contribution,
            internName,
            createdAt: contribution.createdAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Failed to load mentee contributions:', error);
        res.status(500).json({ error: 'Unable to load contributions.' });
      }
    },
  );

  app.patch(
    '/api/mentor/contributions/:id',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const [existing] = await db
          .select()
          .from(internContributions)
          .where(eq(internContributions.id, id))
          .limit(1);
        if (!existing) {
          res.status(404).json({ error: 'Contribution not found.' });
          return;
        }
        if (req.dbUser!.role !== 'admin') {
          const scope = await getResearcherScope(req.dbUser!);
          if (!scope.menteeUserIds.includes(existing.userId)) {
            res.status(403).json({
              error: 'Forbidden: You may only approve contributions for your own mentees.',
            });
            return;
          }
        }
        const status = req.body?.status === 'Approved' ? 'Approved' : 'Logged';
        const [updated] = await db
          .update(internContributions)
          .set({
            status,
            approvedByUserId: status === 'Approved' ? req.dbUser!.id : null,
          })
          .where(eq(internContributions.id, id))
          .returning();
        if (status === 'Approved') {
          await createPortalNotification({
            userId: updated.userId,
            category: 'Milestone Approved',
            title: `Contribution Approved: ${updated.title}`,
            message: 'Your logged research contribution has been formally approved.',
            linkTab: 'contributions',
          });
        }
        res.json({ contribution: updated });
      } catch (error) {
        console.error('Failed to approve contribution:', error);
        res.status(500).json({ error: 'Unable to update contribution.' });
      }
    },
  );

  app.get(
    '/api/intern/journal',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const rows = await db
          .select()
          .from(researchJournalEntries)
          .where(eq(researchJournalEntries.userId, req.dbUser!.id))
          .orderBy(desc(researchJournalEntries.entryDate), desc(researchJournalEntries.createdAt));
        res.json({
          entries: rows.map((r) => ({
            ...r,
            createdAt: r.createdAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Failed to load research journal:', error);
        res.status(500).json({ error: 'Unable to load research journal.' });
      }
    },
  );

  app.post(
    '/api/intern/journal',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const entryDate =
          String(req.body?.entryDate || '').trim() ||
          new Date().toISOString().slice(0, 10);
        const title = String(req.body?.title || '').trim();
        const reflections = String(req.body?.reflections || '').trim();
        if (title.length < 3 || reflections.length < 10) {
          res.status(400).json({
            error: 'Please enter a journal title and reflection.',
          });
          return;
        }
        const [created] = await db
          .insert(researchJournalEntries)
          .values({
            userId: req.dbUser!.id,
            entryDate,
            title,
            reflections,
            blockers: req.body?.blockers
              ? String(req.body.blockers).trim()
              : null,
            nextSteps: req.body?.nextSteps
              ? String(req.body.nextSteps).trim()
              : null,
            mentorShared: Boolean(req.body?.mentorShared),
          })
          .returning();
        res.status(201).json({
          entry: { ...created, createdAt: created.createdAt.toISOString() },
        });
      } catch (error) {
        console.error('Failed to save journal entry:', error);
        res.status(500).json({ error: 'Unable to save journal entry.' });
      }
    },
  );

  // ---------- LIVE SESSIONS (FRI & SUN, 7:00-9:00 PM ASIA/KOLKATA) & ATTENDANCE ----------

  app.get('/api/sessions', requireAuth, async (req: AuthRequest, res) => {
    try {
      const [sessionsList, myAtt] = await Promise.all([
        db
          .select()
          .from(cohortSessions)
          .orderBy(asc(cohortSessions.sessionDate), asc(cohortSessions.id)),
        db
          .select()
          .from(sessionAttendance)
          .where(eq(sessionAttendance.userId, req.dbUser!.id)),
      ]);

      const attMap = new Map(myAtt.map((a) => [a.sessionId, a]));

      res.json({
        sessions: sessionsList.map((s) => {
          const rec = attMap.get(s.id);
          return {
            ...s,
            myAttendanceStatus: rec?.status ?? null,
            myReviewNote: rec?.mentorReviewNote ?? null,
            createdAt: s.createdAt.toISOString(),
          };
        }),
      });
    } catch (error) {
      console.error('Failed to load live sessions:', error);
      res.status(500).json({ error: 'Unable to load weekly live sessions.' });
    }
  });

  const sessionSchema = z.object({
    title: z.string().trim().min(3).max(200),
    sessionDay: z.enum(['Friday', 'Sunday']),
    sessionDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
    activityType: z.string().trim().min(3).max(120),
    agenda: z.string().trim().min(10).max(2000),
    meetingLink: safeOptionalUrl,
    hostName: z.string().trim().min(2).max(120).optional(),
    individualReviewSlots: z.boolean().optional(),
  });

  app.post(
    '/api/sessions',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const parsed = sessionSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error: 'Sessions must specify Friday or Sunday, YYYY-MM-DD date, activity, agenda, and valid http/https meeting link.',
          });
          return;
        }
        const d = parsed.data;
        const dateCheck = isValidIstSessionDate(d.sessionDate, d.sessionDay);
        if (!dateCheck.valid) {
          res.status(400).json({ error: dateCheck.reason });
          return;
        }

        const existingDup = await db
          .select({ id: cohortSessions.id })
          .from(cohortSessions)
          .where(
            and(
              eq(cohortSessions.sessionDate, d.sessionDate),
              eq(cohortSessions.title, d.title),
              inArray(cohortSessions.approvalStatus, ['Approved', 'Proposed']),
            ),
          )
          .limit(1);
        if (existingDup.length > 0) {
          res.status(409).json({
            error: 'A live session with this title is already scheduled on this date.',
          });
          return;
        }

        const [created] = await db
          .insert(cohortSessions)
          .values({
            title: d.title,
            sessionDay: d.sessionDay,
            sessionDate: d.sessionDate,
            startTimeIst: '19:00',
            endTimeIst: '21:00',
            timezone: 'Asia/Kolkata',
            activityType: d.activityType,
            agenda: d.agenda,
            meetingLink: d.meetingLink || null,
            hostName: d.hostName || req.dbUser!.fullName || 'Research Mentor',
            individualReviewSlots: d.individualReviewSlots ?? true,
            proposedByUserId: req.dbUser!.id,
            approvalStatus: req.dbUser!.role === 'admin' ? 'Approved' : 'Proposed',
          })
          .returning();

        res.status(201).json({
          session: { ...created, createdAt: created.createdAt.toISOString() },
        });
      } catch (error) {
        console.error('Failed to schedule live session:', error);
        res.status(500).json({ error: 'Unable to schedule session.' });
      }
    },
  );

  app.post(
    '/api/sessions/:id/attendance',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        const sessionId = Number(req.params.id);
        const userId = Number(req.body?.userId);
        const status =
          req.body?.status === 'Absent' || req.body?.status === 'Excused'
            ? req.body.status
            : 'Present';
        const mentorReviewNote = req.body?.mentorReviewNote
          ? String(req.body.mentorReviewNote).trim()
          : null;

        if (!Number.isInteger(sessionId) || !Number.isInteger(userId)) {
          res.status(400).json({ error: 'Invalid session or intern identifier.' });
          return;
        }

        const [sess] = await db
          .select({ id: cohortSessions.id, approvalStatus: cohortSessions.approvalStatus })
          .from(cohortSessions)
          .where(eq(cohortSessions.id, sessionId))
          .limit(1);
        if (!sess) {
          res.status(404).json({ error: 'Session not found.' });
          return;
        }
        if (sess.approvalStatus === 'Cancelled' || sess.approvalStatus === 'Declined') {
          res.status(409).json({
            error: 'Cannot record attendance for a cancelled or declined session.',
          });
          return;
        }

        if (req.dbUser!.role !== 'admin') {
          const scope = await getResearcherScope(req.dbUser!);
          if (!scope.menteeUserIds.includes(userId)) {
            res.status(403).json({
              error: 'Forbidden: You may only record attendance for interns mentored under your authorized projects.',
            });
            return;
          }
        }

        const existing = await db
          .select()
          .from(sessionAttendance)
          .where(
            and(
              eq(sessionAttendance.sessionId, sessionId),
              eq(sessionAttendance.userId, userId),
            ),
          )
          .limit(1);

        let record;
        if (existing.length > 0) {
          [record] = await db
            .update(sessionAttendance)
            .set({ status, mentorReviewNote, recordedAt: new Date() })
            .where(eq(sessionAttendance.id, existing[0].id))
            .returning();
        } else {
          [record] = await db
            .insert(sessionAttendance)
            .values({ sessionId, userId, status, mentorReviewNote })
            .returning();
        }

        await createPortalNotification({
          userId,
          category: 'Live Session',
          title: `Session Attendance Recorded: ${status}`,
          message:
            mentorReviewNote ||
            `Attendance for live weekly session #${sessionId} was recorded as ${status}.`,
          linkTab: 'sessions',
        });

        res.json({ attendance: record });
      } catch (error) {
        console.error('Failed to record attendance:', error);
        res.status(500).json({ error: 'Unable to record attendance.' });
      }
    },
  );

  // ---------- NOTIFICATIONS & SUPPORT TICKETS ----------

  app.get('/api/notifications', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rows = await db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, req.dbUser!.id))
        .orderBy(desc(notifications.createdAt))
        .limit(50);
      res.json({
        notifications: rows.map((n) => ({
          ...n,
          createdAt: n.createdAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('Failed to load notifications:', error);
      res.status(500).json({ error: 'Unable to load notifications.' });
    }
  });

  app.patch(
    '/api/notifications/:id/read',
    requireAuth,
    async (req: AuthRequest, res) => {
      const id = Number(req.params.id);
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(
          and(
            eq(notifications.id, id),
            eq(notifications.userId, req.dbUser!.id),
          ),
        );
      res.json({ ok: true });
    },
  );

  app.post(
    '/api/notifications/read-all',
    requireAuth,
    async (req: AuthRequest, res) => {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.userId, req.dbUser!.id));
      res.json({ ok: true });
    },
  );

  app.get('/api/support', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rows = await db
        .select()
        .from(supportTickets)
        .where(eq(supportTickets.userId, req.dbUser!.id))
        .orderBy(desc(supportTickets.createdAt));
      res.json({
        tickets: rows.map((t) => ({
          ...t,
          createdAt: t.createdAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('Failed to load support tickets:', error);
      res.status(500).json({ error: 'Unable to load support requests.' });
    }
  });

  app.post('/api/support', requireAuth, async (req: AuthRequest, res) => {
    try {
      const subject = String(req.body?.subject || '').trim();
      const category = String(req.body?.category || 'Programme Support').trim();
      const message = String(req.body?.message || '').trim();
      if (subject.length < 3 || message.length < 10) {
        res.status(400).json({
          error: 'Please enter a subject and detailed support message.',
        });
        return;
      }
      const [created] = await db
        .insert(supportTickets)
        .values({
          userId: req.dbUser!.id,
          subject,
          category,
          message,
          status: 'Open',
        })
        .returning();
      res.status(201).json({
        ticket: { ...created, createdAt: created.createdAt.toISOString() },
      });
    } catch (error) {
      console.error('Failed to submit support ticket:', error);
      res.status(500).json({ error: 'Unable to submit support request.' });
    }
  });

  app.get(
    '/api/admin/support',
    requireAuth,
    requireRoles(['admin']),
    async (_req: AuthRequest, res) => {
      try {
        const rows = await db
          .select({
            ticket: supportTickets,
            userName: users.fullName,
            userEmail: users.email,
          })
          .from(supportTickets)
          .innerJoin(users, eq(supportTickets.userId, users.id))
          .orderBy(desc(supportTickets.createdAt));
        res.json({
          tickets: rows.map(({ ticket, userName, userEmail }) => ({
            ...ticket,
            userName,
            userEmail,
            createdAt: ticket.createdAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Failed to load all support tickets:', error);
        res.status(500).json({ error: 'Unable to load support queue.' });
      }
    },
  );

  app.patch(
    '/api/admin/support/:id',
    requireAuth,
    requireRoles(['admin']),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const status =
          req.body?.status === 'Resolved' || req.body?.status === 'In Progress'
            ? req.body.status
            : 'Open';
        const adminReply = req.body?.adminReply
          ? String(req.body.adminReply).trim()
          : null;
        const [updated] = await db
          .update(supportTickets)
          .set({ status, adminReply })
          .where(eq(supportTickets.id, id))
          .returning();
        if (!updated) {
          res.status(404).json({ error: 'Support ticket not found.' });
          return;
        }
        await createPortalNotification({
          userId: updated.userId,
          category: 'Support',
          title: `Support Ticket Updated: ${updated.subject}`,
          message: adminReply || `Your ticket status is now ${status}.`,
          linkTab: 'support',
        });
        res.json({ ticket: updated });
      } catch (error) {
        console.error('Failed to update support ticket:', error);
        res.status(500).json({ error: 'Unable to update support ticket.' });
      }
    },
  );

  // ---------- MENTOR DIRECTORY FOR ASSIGNMENT (STRICTLY TENANT-SCOPED) ----------
  app.get(
    '/api/mentor/users-directory',
    requireAuth,
    requireRoles(['researcher', 'admin']),
    async (req: AuthRequest, res) => {
      try {
        let rows;
        if (req.dbUser!.role === 'admin') {
          rows = await db
            .select({
              id: users.id,
              fullName: users.fullName,
              email: users.email,
              role: users.role,
            })
            .from(users)
            .orderBy(asc(users.fullName));
        } else {
          // Researchers see ONLY their own mentees (never platform-wide user PII)
          const scope = await getResearcherScope(req.dbUser!);
          rows =
            scope.menteeUserIds.length > 0
              ? await db
                  .select({
                    id: users.id,
                    fullName: users.fullName,
                    email: users.email,
                    role: users.role,
                  })
                  .from(users)
                  .where(inArray(users.id, scope.menteeUserIds))
                  .orderBy(asc(users.fullName))
              : [];
        }
        res.json({ users: rows });
      } catch (error) {
        console.error('Failed to fetch users directory:', error);
        res.status(500).json({ error: 'Unable to load directory.' });
      }
    },
  );

  // Reference check to keep unused import clean
  void CREDENTIAL_DOCUMENT_TYPES;
}
