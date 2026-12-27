import express from 'express';
import type { Express, Response } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { isValidApplicationTransition } from '../lib/researchDomainLogic.ts';
import { db } from '../db/index.ts';
import {
  auditLogs,
  cmsContentBlocks,
  cohortSessions,
  complaintsAndDisputes,
  credentials,
  creditContributions,
  ethicsReviews,
  financeRecords,
  internContributions,
  internTasks,
  internshipApplications,
  internshipCohorts,
  notifications,
  platformPolicies,
  privacyRequests,
  protectedDocuments,
  publicationsAndBooks,
  researchIdeas,
  researchJournalEntries,
  researchProjects,
  sessionAttendance,
  staffSessions,
  users,
} from '../db/schema.ts';
import {
  requireAdminMfa,
  requireAuth,
  requireFreshAdminReauth,
  type AuthRequest,
} from '../middleware/auth.ts';
import {
  appendAuditLog,
  extractClientIp,
  generateRandomToken,
  signFileDownloadUrl,
  verifyFileDownloadSignature,
} from '../lib/staffCrypto.ts';
import { createPortalNotification } from './internshipRoutes.ts';

const PROTECTED_STORAGE_DIR = path.resolve(process.cwd(), '.protected_storage');

const ALLOWED_MIME_TYPES = new Map<string, string>([
  ['application/pdf', '.pdf'],
  ['text/plain', '.txt'],
  ['text/csv', '.csv'],
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
]);

const MAX_PROTECTED_FILE_BYTES = 5 * 1024 * 1024; // 5 MB strict limit

async function ensureDefaultPoliciesAndCms(): Promise<
  typeof platformPolicies.$inferSelect
> {
  const existing = await db
    .select()
    .from(platformPolicies)
    .where(eq(platformPolicies.singletonKey, 'DEFAULT_POLICY'))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  const [created] = await db
    .insert(platformPolicies)
    .values({ singletonKey: 'DEFAULT_POLICY' })
    .onConflictDoNothing()
    .returning();

  if (created) {
    const existingCms = await db
      .select({ id: cmsContentBlocks.id })
      .from(cmsContentBlocks)
      .limit(1);
    if (existingCms.length === 0) {
      await db.insert(cmsContentBlocks).values([
        {
          blockKey: 'home_hero_notice',
          section: 'Homepage',
          title: 'Active Programme Governance Notice',
          body: 'Eerevna Labs connects independent researchers, academic institutions, and remote research interns across structured 3-month and 6-month cohorts with live Friday & Sunday mentorship sessions (7:00 PM – 9:00 PM Asia/Kolkata).',
          isPublished: true,
          updatedByEmail: 'system',
        },
        {
          blockKey: 'internships_admission_banner',
          section: 'Internships',
          title: 'Admissions & Fee Governance',
          body: 'Internship fees, stipend eligibility, and cohort dates are governed directly by platform administration. Live payment collection remains locked until formal pricing approval.',
          isPublished: true,
          updatedByEmail: 'system',
        },
      ]);
    }
    return created;
  }

  const [fallback] = await db
    .select()
    .from(platformPolicies)
    .where(eq(platformPolicies.singletonKey, 'DEFAULT_POLICY'))
    .limit(1);
  return fallback;
}

function serializePolicy(p: typeof platformPolicies.$inferSelect) {
  return {
    id: p.id,
    admissionCriteria: p.admissionCriteria,
    defaultFee3m: p.defaultFee3m,
    defaultFee6m: p.defaultFee6m,
    paymentRequired: p.paymentRequired,
    pricingApprovedByAdmin: p.pricingApprovedByAdmin,
    paymentProviderConfigured: p.paymentProviderConfigured,
    paymentProviderName: p.paymentProviderName,
    livePaymentsEnabled: p.livePaymentsEnabled,
    refundPolicy: p.refundPolicy,
    stipendDeclarationPolicy: p.stipendDeclarationPolicy,
    completionMinAttendancePct: p.completionMinAttendancePct,
    completionMinApprovedTasks: p.completionMinApprovedTasks,
    completionCriteriaNotes: p.completionCriteriaNotes,
    dataRetentionDays: p.dataRetentionDays,
    sessionMaxHours: p.sessionMaxHours,
    reauthWindowMinutes: p.reauthWindowMinutes,
    updatedAt: p.updatedAt.toISOString(),
  };
}

function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function registerAdminCommandRoutes(app: Express): void {
  // ---------- PUBLIC CMS READOUT ----------
  app.get('/api/cms', async (_req, res) => {
    try {
      await ensureDefaultPoliciesAndCms();
      const blocks = await db
        .select()
        .from(cmsContentBlocks)
        .where(eq(cmsContentBlocks.isPublished, true))
        .orderBy(cmsContentBlocks.section, cmsContentBlocks.id);
      res.json({
        blocks: blocks.map((b) => ({
          ...b,
          updatedAt: b.updatedAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('CMS public fetch error:', error);
      res.status(500).json({ error: 'Unable to load published CMS content.' });
    }
  });

  // ---------- COMMAND CENTRE OVERVIEW ----------
  app.get(
    '/api/admin/command-centre',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      try {
        const policy = await ensureDefaultPoliciesAndCms();
        const [
          allUsers,
          allProjects,
          allApps,
          allCohorts,
          allSessions,
          allTasks,
          allAttendance,
          allIdeas,
          allPubs,
          allCreds,
          allComplaints,
          allEthics,
          allPrivacy,
          allInternContribs,
          allCreditContribs,
          activeStaffSessions,
          recentAudit,
        ] = await Promise.all([
          db.select().from(users),
          db.select().from(researchProjects),
          db.select().from(internshipApplications),
          db.select().from(internshipCohorts),
          db.select().from(cohortSessions),
          db.select().from(internTasks),
          db.select().from(sessionAttendance),
          db.select().from(researchIdeas),
          db.select().from(publicationsAndBooks),
          db.select().from(credentials),
          db.select().from(complaintsAndDisputes),
          db.select().from(ethicsReviews),
          db.select().from(privacyRequests),
          db.select().from(internContributions),
          db.select().from(creditContributions),
          db.select().from(staffSessions).where(isNull(staffSessions.revokedAt)),
          db.select().from(auditLogs).orderBy(desc(auditLogs.id)).limit(15),
        ]);

        // Genuine per-intern metrics for Hall of Excellence eligibility
        const hallCandidates = allUsers
          .filter((u) => u.role === 'intern')
          .map((u) => {
            const userTasks = allTasks.filter((t) => t.internUserId === u.id);
            const approvedTasks = userTasks.filter(
              (t) => t.status === 'Approved' || t.status === 'Completed',
            ).length;
            const approvedInternContribs = allInternContribs.filter(
              (c) => c.userId === u.id && c.status === 'Approved',
            ).length;
            const approvedCreditContribs = allCreditContribs.filter(
              (c) =>
                c.contributorUserId === u.id &&
                (c.authorshipAgreementStatus === 'Agreed' || c.internAcknowledged),
            ).length;
            const cancelledIds = new Set(
              allSessions
                .filter(
                  (s) =>
                    s.approvalStatus === 'Cancelled' ||
                    s.approvalStatus === 'Declined',
                )
                .map((s) => s.id),
            );
            const userAtt = allAttendance.filter(
              (a) => a.userId === u.id && !cancelledIds.has(a.sessionId),
            );
            const presentAtt = userAtt.filter(
              (a) => a.status === 'Present',
            ).length;
            const attendanceRate =
              userAtt.length > 0
                ? Math.round((presentAtt / userAtt.length) * 100)
                : 0;
            const mentorEvaluated = allApps.some(
              (a) => a.userId === u.id && Boolean(a.reviewerNote),
            );

            return {
              id: u.id,
              fullName: u.fullName,
              email: u.email,
              publicInternConsent: u.publicInternConsent,
              hallNominationStatus: u.hallNominationStatus,
              hallNominationNote: u.hallNominationNote,
              internDistinction: u.internDistinction,
              hallPhotoUrl: u.hallPhotoUrl,
              hallAchievementSummary: u.hallAchievementSummary,
              accountStatus: u.accountStatus,
              approvedTasks,
              totalTasks: userTasks.length,
              approvedContributions:
                approvedInternContribs + approvedCreditContribs,
              attendanceRate,
              sessionsAttended: presentAtt,
              mentorEvaluated,
            };
          });

        const disputedContributions = allCreditContribs.filter(
          (c) =>
            c.disputeStatus === 'Open' || c.disputeStatus === 'Under Mediation',
        ).length;

        res.json({
          summary: {
            totalUsers: allUsers.length,
            internCount: allUsers.filter((u) => u.role === 'intern').length,
            researcherCount: allUsers.filter((u) => u.role === 'researcher')
              .length,
            adminCount: allUsers.filter((u) => u.role === 'admin').length,
            pendingResearcherVerifications: allUsers.filter(
              (u) => u.researcherVerificationStatus === 'Pending Review',
            ).length,
            pendingProjectApprovals: allProjects.filter(
              (p) =>
                p.approvalStatus === 'Submitted for Approval' ||
                p.approvalStatus === 'Draft',
            ).length,
            totalProjects: allProjects.length,
            pendingApplications: allApps.filter((a) =>
              ['Submitted', 'Under Review', 'Interview Requested'].includes(
                a.status,
              ),
            ).length,
            enrolledInterns: allApps.filter((a) => a.status === 'Enrolled')
              .length,
            totalCohorts: allCohorts.length,
            scheduledLiveSessions: allSessions.filter(
              (s) => s.approvalStatus === 'Approved',
            ).length,
            totalTasks: allTasks.length,
            approvedTasks: allTasks.filter((t) => t.status === 'Approved')
              .length,
            pendingResearchIdeas: allIdeas.filter(
              (i) => !i.adminDiscoveryApproved && i.visibility !== 'Private',
            ).length,
            publicationsCount: allPubs.length,
            verifiedCredentials: allCreds.filter((c) => c.status === 'Verified')
              .length,
            revokedCredentials: allCreds.filter((c) => c.status === 'Revoked')
              .length,
            openComplaints: allComplaints.filter(
              (c) =>
                c.status === 'Open' ||
                c.status === 'Under Investigation' ||
                c.status === 'Mediation',
            ).length,
            disputedContributions,
            pendingEthicsReviews: allEthics.filter(
              (e) =>
                e.reviewStatus === 'Pending Review' ||
                e.reviewStatus === 'Conditions Required',
            ).length,
            pendingPrivacyRequests: allPrivacy.filter(
              (r) => r.status === 'Pending',
            ).length,
            activeStaffSessions: activeStaffSessions.filter(
              (s) => s.expiresAt > new Date(),
            ).length,
            livePaymentsEnabled: policy.livePaymentsEnabled,
          },
          policy: serializePolicy(policy),
          hallCandidates,
          recentAudit: recentAudit.map((a) => ({
            id: a.id,
            actorUserId: a.actorUserId,
            actorEmail: a.actorEmail,
            actorRole: a.actorRole,
            action: a.action,
            targetType: a.targetType,
            targetId: a.targetId,
            severity: a.severity as 'info' | 'warning' | 'critical',
            ipAddress: a.ipAddress,
            metadata: parseJsonSafe<Record<string, unknown>>(a.metadataJson, {}),
            previousHash: a.previousHash,
            entryHash: a.entryHash,
            createdAt: a.createdAt.toISOString(),
          })),
          adminActor: {
            id: req.dbUser!.id,
            email: req.dbUser!.email,
            fullName: req.dbUser!.fullName,
          },
        });
      } catch (error) {
        console.error('Command centre fetch error:', error);
        res
          .status(500)
          .json({ error: 'Unable to load Command Centre overview.' });
      }
    },
  );

  // ---------- TRANSACTION-SAFE APPLICATION ENROLLMENT & MANAGEMENT ----------
  const adminAppPatchSchema = z.object({
    status: z.enum([
      'Draft',
      'Submitted',
      'Under Review',
      'Shortlisted',
      'Interview Requested',
      'Accepted',
      'Enrollment Pending',
      'Waitlisted',
      'Rejected',
      'Enrolled',
      'Withdrawn',
      'Expired',
    ]),
    reviewerNote: z.string().trim().max(1000).nullable().optional(),
    cohortId: z.number().int().positive().nullable().optional(),
    assignedMentorId: z.number().int().positive().nullable().optional(),
  });

  app.patch(
    '/api/admin/applications/:id',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid application ID.' });
        return;
      }

      const parsed = adminAppPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid application update payload.' });
        return;
      }

      try {
        const result = await db.transaction(async (tx) => {
          const [existing] = await tx
            .select()
            .from(internshipApplications)
            .where(eq(internshipApplications.id, id))
            .limit(1);

          if (!existing) {
            throw new Error('NOT_FOUND');
          }

          if (!isValidApplicationTransition(existing.status, parsed.data.status)) {
            throw new Error(
              `INVALID_TRANSITION:${existing.status}->${parsed.data.status}`,
            );
          }

          const targetCohortId =
            parsed.data.cohortId !== undefined
              ? parsed.data.cohortId
              : existing.cohortId;

          const transitioningToEnrolled =
            parsed.data.status === 'Enrolled' && existing.status !== 'Enrolled';
          const leavingEnrolled =
            existing.status === 'Enrolled' && parsed.data.status !== 'Enrolled';

          // Atomic conditional SQL update prevents concurrent oversubscription race conditions
          if (transitioningToEnrolled && existing.projectId) {
            const reserved = await tx
              .update(researchProjects)
              .set({
                filledSeats: sql`${researchProjects.filledSeats} + 1`,
                updatedAt: new Date(),
              })
              .where(
                and(
                  eq(researchProjects.id, existing.projectId),
                  sql`${researchProjects.filledSeats} < ${researchProjects.capacity}`,
                ),
              )
              .returning({ id: researchProjects.id });

            if (reserved.length === 0) {
              throw new Error('PROJECT_FULL');
            }
          }

          if (leavingEnrolled && existing.projectId) {
            await tx
              .update(researchProjects)
              .set({
                filledSeats: sql`GREATEST(0, ${researchProjects.filledSeats} - 1)`,
                updatedAt: new Date(),
              })
              .where(eq(researchProjects.id, existing.projectId));
          }

          const now = new Date();
          const durationMonths = existing.preferredDuration.includes('6') ? 6 : 3;
          const targetEndDate = transitioningToEnrolled
            ? new Date(now.getTime() + durationMonths * 30 * 24 * 60 * 60 * 1000)
            : existing.targetEndDate;

          const [updated] = await tx
            .update(internshipApplications)
            .set({
              status: parsed.data.status,
              reviewerNote:
                parsed.data.reviewerNote !== undefined
                  ? parsed.data.reviewerNote
                  : existing.reviewerNote,
              cohortId: targetCohortId ?? null,
              assignedMentorId:
                parsed.data.assignedMentorId !== undefined
                  ? parsed.data.assignedMentorId
                  : existing.assignedMentorId,
              enrolledAt: transitioningToEnrolled ? now : existing.enrolledAt,
              targetEndDate,
            })
            .where(eq(internshipApplications.id, id))
            .returning();

          return updated;
        });

        await createPortalNotification({
          userId: result.userId,
          category: 'Application Update',
          title: `Application Status: ${result.status}`,
          message:
            result.reviewerNote ||
            `Administration updated your internship application status to ${result.status}.`,
          linkTab: 'overview',
        });

        await appendAuditLog({
          actorUserId: req.dbUser!.id,
          actorEmail: req.dbUser!.email,
          actorRole: 'admin',
          action: 'APPLICATION_STATUS_UPDATED',
          targetType: 'internship_application',
          targetId: String(id),
          severity: result.status === 'Enrolled' ? 'warning' : 'info',
          ipAddress: ip,
          metadata: { status: result.status, cohortId: result.cohortId },
        });

        res.json({
          application: {
            ...result,
            enrolledAt: result.enrolledAt?.toISOString() ?? null,
            targetEndDate: result.targetEndDate?.toISOString() ?? null,
            createdAt: result.createdAt.toISOString(),
          },
        });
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
            error: `Invalid application transition (${error.message.replace('INVALID_TRANSITION:', '')}).`,
          });
          return;
        }
        console.error('Admin application update failed:', error);
        res.status(500).json({ error: 'Unable to update application record.' });
      }
    },
  );

  app.patch(
    '/api/admin/sessions/:id/status',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const id = Number(req.params.id);
      const nextStatus =
        req.body?.approvalStatus === 'Approved' ||
        req.body?.approvalStatus === 'Cancelled' ||
        req.body?.approvalStatus === 'Declined'
          ? req.body.approvalStatus
          : null;
      if (!Number.isInteger(id) || id <= 0 || !nextStatus) {
        res.status(400).json({ error: 'Invalid session status update.' });
        return;
      }

      const [updated] = await db
        .update(cohortSessions)
        .set({ approvalStatus: nextStatus })
        .where(eq(cohortSessions.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Session not found.' });
        return;
      }

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: `SESSION_${nextStatus.toUpperCase()}`,
        targetType: 'cohort_session',
        targetId: String(id),
        severity: nextStatus === 'Cancelled' ? 'warning' : 'info',
        ipAddress: ip,
      });

      res.json({
        session: { ...updated, createdAt: updated.createdAt.toISOString() },
      });
    },
  );

  // ---------- TASKS & ATTENDANCE OVERSIGHT ----------
  app.get(
    '/api/admin/tasks-attendance',
    requireAuth,
    requireAdminMfa,
    async (_req: AuthRequest, res: Response) => {
      try {
        const [tasksRows, attendanceRows, userRows, sessionRows, projectRows] =
          await Promise.all([
            db
              .select()
              .from(internTasks)
              .orderBy(desc(internTasks.createdAt))
              .limit(100),
            db
              .select()
              .from(sessionAttendance)
              .orderBy(desc(sessionAttendance.recordedAt))
              .limit(100),
            db
              .select({ id: users.id, fullName: users.fullName, email: users.email })
              .from(users),
            db
              .select({
                id: cohortSessions.id,
                title: cohortSessions.title,
                sessionDate: cohortSessions.sessionDate,
              })
              .from(cohortSessions),
            db
              .select({ id: researchProjects.id, title: researchProjects.title })
              .from(researchProjects),
          ]);

        const userMap = new Map(userRows.map((u) => [u.id, u]));
        const sessionMap = new Map(sessionRows.map((s) => [s.id, s]));
        const projectMap = new Map(projectRows.map((p) => [p.id, p]));

        res.json({
          tasks: tasksRows.map((t) => ({
            id: t.id,
            title: t.title,
            internName:
              userMap.get(t.internUserId)?.fullName ?? `User #${t.internUserId}`,
            projectTitle: t.projectId
              ? projectMap.get(t.projectId)?.title ?? 'General Research'
              : 'General Research',
            status: t.status,
            dueDate: t.deadline,
            createdAt: t.createdAt.toISOString(),
          })),
          attendance: attendanceRows.map((a) => ({
            id: a.id,
            internName: userMap.get(a.userId)?.fullName ?? `User #${a.userId}`,
            sessionTitle:
              sessionMap.get(a.sessionId)?.title ?? `Session #${a.sessionId}`,
            sessionDate: sessionMap.get(a.sessionId)?.sessionDate ?? '',
            attendanceStatus: a.status,
            individualProgressNote: a.mentorReviewNote,
            recordedAt: a.recordedAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Tasks/attendance fetch error:', error);
        res
          .status(500)
          .json({ error: 'Unable to load task & attendance oversight.' });
      }
    },
  );

  // ---------- RESEARCH IDEAS ADMIN QUEUE ----------
  app.get(
    '/api/admin/research-ideas',
    requireAuth,
    requireAdminMfa,
    async (_req: AuthRequest, res: Response) => {
      try {
        const [ideas, userRows] = await Promise.all([
          db.select().from(researchIdeas).orderBy(desc(researchIdeas.createdAt)),
          db
            .select({ id: users.id, fullName: users.fullName, email: users.email })
            .from(users),
        ]);
        const userMap = new Map(userRows.map((u) => [u.id, u]));
        res.json({
          ideas: ideas.map((i) => ({
            id: i.id,
            userId: i.userId,
            authorName: userMap.get(i.userId)?.fullName ?? `User #${i.userId}`,
            authorEmail: userMap.get(i.userId)?.email ?? '',
            title: i.title,
            abstract: i.abstract,
            researchProblem: i.researchProblem,
            hypothesis: i.hypothesis,
            methodology: i.methodology,
            expectedOutcomes: i.expectedOutcomes,
            referencesText: i.referencesText,
            collaborationPreferences: i.collaborationPreferences,
            visibility: i.visibility,
            adminDiscoveryApproved: i.adminDiscoveryApproved,
            versionNumber: i.versionNumber,
            versionHistory: parseJsonSafe(i.versionHistoryJson, []),
            createdAt: i.createdAt.toISOString(),
            updatedAt: i.updatedAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Admin research ideas fetch error:', error);
        res
          .status(500)
          .json({ error: 'Unable to load submitted research ideas.' });
      }
    },
  );

  // ---------- PUBLICATIONS & BOOKS VISIBILITY CONTROL ----------
  app.get(
    '/api/admin/publications',
    requireAuth,
    requireAdminMfa,
    async (_req: AuthRequest, res: Response) => {
      try {
        const rows = await db
          .select()
          .from(publicationsAndBooks)
          .orderBy(desc(publicationsAndBooks.createdAt));
        res.json({
          items: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
        });
      } catch (error) {
        console.error('Admin publications fetch error:', error);
        res.status(500).json({ error: 'Unable to load publications and books.' });
      }
    },
  );

  app.patch(
    '/api/admin/publications/:id',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const id = Number(req.params.id);
      const schema = z.object({
        visibility: z.enum(['Public', 'Internal', 'Hidden']).optional(),
        isVerified: z.boolean().optional(),
        isDraft: z.boolean().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
        res.status(400).json({ error: 'Invalid publication governance update.' });
        return;
      }

      const [updated] = await db
        .update(publicationsAndBooks)
        .set(parsed.data)
        .where(eq(publicationsAndBooks.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Publication record not found.' });
        return;
      }

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'PUBLICATION_VISIBILITY_UPDATED',
        targetType: 'publication',
        targetId: String(id),
        severity: 'info',
        ipAddress: ip,
        metadata: parsed.data,
      });

      res.json({ item: { ...updated, createdAt: updated.createdAt.toISOString() } });
    },
  );

  // ---------- PLATFORM POLICIES & PAYMENT LOCK ----------
  app.get(
    '/api/admin/policies',
    requireAuth,
    requireAdminMfa,
    async (_req: AuthRequest, res: Response) => {
      try {
        const policy = await ensureDefaultPoliciesAndCms();
        res.json({ policy: serializePolicy(policy) });
      } catch (error) {
        console.error('Policy fetch error:', error);
        res.status(500).json({ error: 'Unable to load platform policies.' });
      }
    },
  );

  const policyUpdateSchema = z.object({
    admissionCriteria: z.string().trim().min(10).max(2000).optional(),
    defaultFee3m: z.string().trim().min(1).max(160).optional(),
    defaultFee6m: z.string().trim().min(1).max(160).optional(),
    paymentRequired: z.boolean().optional(),
    pricingApprovedByAdmin: z.boolean().optional(),
    paymentProviderConfigured: z.boolean().optional(),
    paymentProviderName: z.string().trim().max(80).optional(),
    livePaymentsEnabled: z.boolean().optional(),
    refundPolicy: z.string().trim().min(10).max(2000).optional(),
    stipendDeclarationPolicy: z.string().trim().min(10).max(2000).optional(),
    completionMinAttendancePct: z.number().int().min(0).max(100).optional(),
    completionMinApprovedTasks: z.number().int().min(0).max(100).optional(),
    completionCriteriaNotes: z.string().trim().min(10).max(2000).optional(),
    dataRetentionDays: z.number().int().min(30).max(3650).optional(),
    sessionMaxHours: z.number().int().min(1).max(24).optional(),
    reauthWindowMinutes: z.number().int().min(2).max(60).optional(),
  });

  app.put(
    '/api/admin/policies',
    requireAuth,
    requireAdminMfa,
    requireFreshAdminReauth,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const parsed = policyUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid policy configuration values.' });
        return;
      }

      try {
        const current = await ensureDefaultPoliciesAndCms();
        const nextPricingApproved =
          parsed.data.pricingApprovedByAdmin ?? current.pricingApprovedByAdmin;
        const nextProviderConfigured =
          parsed.data.paymentProviderConfigured ??
          current.paymentProviderConfigured;
        const requestedLivePayments =
          parsed.data.livePaymentsEnabled ?? current.livePaymentsEnabled;

        // STRICT PAYMENT LOCK INVARIANT
        if (
          requestedLivePayments &&
          (!nextPricingApproved || !nextProviderConfigured)
        ) {
          res.status(400).json({
            error:
              'Live payment collection cannot be enabled until BOTH explicit administrator pricing approval AND payment provider configuration are confirmed.',
          });
          return;
        }

        const [updated] = await db
          .update(platformPolicies)
          .set({
            ...parsed.data,
            livePaymentsEnabled:
              nextPricingApproved && nextProviderConfigured
                ? requestedLivePayments
                : false,
            updatedAt: new Date(),
          })
          .where(eq(platformPolicies.id, current.id))
          .returning();

        await appendAuditLog({
          actorUserId: req.dbUser!.id,
          actorEmail: req.dbUser!.email,
          actorRole: 'admin',
          action: 'PLATFORM_POLICIES_UPDATED',
          targetType: 'platform_policies',
          targetId: String(updated.id),
          severity: 'critical',
          ipAddress: ip,
          metadata: {
            livePaymentsEnabled: updated.livePaymentsEnabled,
            pricingApprovedByAdmin: updated.pricingApprovedByAdmin,
            dataRetentionDays: updated.dataRetentionDays,
            sessionMaxHours: updated.sessionMaxHours,
          },
        });

        res.json({ policy: serializePolicy(updated) });
      } catch (error) {
        console.error('Policy update error:', error);
        res.status(500).json({ error: 'Unable to save platform policies.' });
      }
    },
  );

  // ---------- WEBSITE CMS ----------
  app.get(
    '/api/admin/cms',
    requireAuth,
    requireAdminMfa,
    async (_req: AuthRequest, res: Response) => {
      await ensureDefaultPoliciesAndCms();
      const blocks = await db
        .select()
        .from(cmsContentBlocks)
        .orderBy(desc(cmsContentBlocks.updatedAt));
      res.json({
        blocks: blocks.map((b) => ({ ...b, updatedAt: b.updatedAt.toISOString() })),
      });
    },
  );

  app.post(
    '/api/admin/cms',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const schema = z.object({
        blockKey: z
          .string()
          .trim()
          .min(3)
          .max(80)
          .regex(/^[a-z0-9_-]+$/),
        section: z.string().trim().min(2).max(60),
        title: z.string().trim().min(3).max(180),
        body: z.string().trim().min(10).max(5000),
        isPublished: z.boolean().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error:
            'Provide a valid lowercase block key, section, title, and body copy.',
        });
        return;
      }

      const [created] = await db
        .insert(cmsContentBlocks)
        .values({
          blockKey: parsed.data.blockKey,
          section: parsed.data.section,
          title: parsed.data.title,
          body: parsed.data.body,
          isPublished: parsed.data.isPublished ?? false,
          updatedByEmail: req.dbUser!.email,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: cmsContentBlocks.blockKey,
          set: {
            section: parsed.data.section,
            title: parsed.data.title,
            body: parsed.data.body,
            isPublished: parsed.data.isPublished ?? false,
            updatedByEmail: req.dbUser!.email,
            updatedAt: new Date(),
          },
        })
        .returning();

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'CMS_BLOCK_SAVED',
        targetType: 'cms_block',
        targetId: created.blockKey,
        severity: 'info',
        ipAddress: ip,
      });

      res.status(201).json({
        block: { ...created, updatedAt: created.updatedAt.toISOString() },
      });
    },
  );

  // ---------- FINANCE & PAYMENTS (FEE SCHEDULES / WAIVERS / STIPENDS) ----------
  app.get(
    '/api/admin/finance',
    requireAuth,
    requireAdminMfa,
    async (_req: AuthRequest, res: Response) => {
      const [records, policy] = await Promise.all([
        db.select().from(financeRecords).orderBy(desc(financeRecords.createdAt)),
        ensureDefaultPoliciesAndCms(),
      ]);
      res.json({
        records: records.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
        policy: serializePolicy(policy),
      });
    },
  );

  app.post(
    '/api/admin/finance',
    requireAuth,
    requireAdminMfa,
    requireFreshAdminReauth,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const schema = z.object({
        recordType: z.enum([
          'Fee Schedule',
          'Fee Waiver',
          'Stipend Declaration',
          'Payment Record',
        ]),
        title: z.string().trim().min(3).max(180),
        cohortId: z.number().int().positive().nullable().optional(),
        userId: z.number().int().positive().nullable().optional(),
        amountLabel: z.string().trim().min(1).max(120),
        currency: z.string().trim().min(3).max(8).optional(),
        status: z
          .enum([
            'Draft Policy',
            'Approved',
            'Waived',
            'Pending Provider',
            'Recorded',
          ])
          .optional(),
        policyNote: z.string().trim().max(1500).nullable().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid finance or stipend record.' });
        return;
      }

      const [created] = await db
        .insert(financeRecords)
        .values({
          recordType: parsed.data.recordType,
          title: parsed.data.title,
          cohortId: parsed.data.cohortId ?? null,
          userId: parsed.data.userId ?? null,
          amountLabel: parsed.data.amountLabel,
          currency: parsed.data.currency ?? 'INR',
          status: parsed.data.status ?? 'Draft Policy',
          policyNote: parsed.data.policyNote ?? null,
          approvedByAdmin: parsed.data.status === 'Approved',
        })
        .returning();

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'FINANCE_RECORD_CREATED',
        targetType: 'finance_record',
        targetId: String(created.id),
        severity: 'warning',
        ipAddress: ip,
        metadata: {
          recordType: created.recordType,
          amountLabel: created.amountLabel,
          status: created.status,
        },
      });

      res.status(201).json({
        record: { ...created, createdAt: created.createdAt.toISOString() },
      });
    },
  );

  // ---------- COMPLAINTS & DISPUTES ----------
  app.post('/api/complaints', requireAuth, async (req: AuthRequest, res: Response) => {
    const schema = z.object({
      category: z.string().trim().min(3).max(80),
      subject: z.string().trim().min(5).max(180),
      details: z.string().trim().min(15).max(3000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error:
          'Provide a clear category, subject, and detailed statement (15+ chars).',
      });
      return;
    }

    const [created] = await db
      .insert(complaintsAndDisputes)
      .values({
        reporterUserId: req.dbUser!.id,
        reporterName: req.dbUser!.fullName,
        reporterEmail: req.dbUser!.email,
        category: parsed.data.category,
        subject: parsed.data.subject,
        details: parsed.data.details,
        status: 'Open',
      })
      .returning();

    res.status(201).json({
      complaint: {
        ...created,
        resolvedAt: created.resolvedAt?.toISOString() ?? null,
        createdAt: created.createdAt.toISOString(),
      },
    });
  });

  app.get(
    '/api/admin/complaints',
    requireAuth,
    requireAdminMfa,
    async (_req: AuthRequest, res: Response) => {
      const [complaints, allCredit] = await Promise.all([
        db
          .select()
          .from(complaintsAndDisputes)
          .orderBy(desc(complaintsAndDisputes.createdAt)),
        db
          .select()
          .from(creditContributions)
          .orderBy(desc(creditContributions.createdAt)),
      ]);

      const disputedContribs = allCredit.filter(
        (c) =>
          c.disputeStatus === 'Open' || c.disputeStatus === 'Under Mediation',
      );

      res.json({
        complaints: complaints.map((c) => ({
          ...c,
          resolvedAt: c.resolvedAt?.toISOString() ?? null,
          createdAt: c.createdAt.toISOString(),
        })),
        disputedContributions: disputedContribs.map((c) => ({
          id: c.id,
          projectId: c.projectId,
          contributorUserId: c.contributorUserId,
          contributorName: c.contributorName,
          recordedByUserId: c.recordedByUserId,
          creditRoles: parseJsonSafe<string[]>(c.creditRolesJson, []),
          contributionSummary: c.contributionSummary,
          evidenceUrl: c.evidenceUrl,
          researcherAcknowledged: c.researcherAcknowledged,
          internAcknowledged: c.internAcknowledged,
          authorshipAgreementStatus: c.authorshipAgreementStatus,
          authorshipOrderNote: c.authorshipOrderNote,
          disputeStatus: c.disputeStatus,
          disputeReason: c.disputeReason,
          disputeResolutionNote: c.disputeResolutionNote,
          createdAt: c.createdAt.toISOString(),
          updatedAt: c.updatedAt.toISOString(),
        })),
      });
    },
  );

  app.patch(
    '/api/admin/complaints/:id',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const id = Number(req.params.id);
      const schema = z.object({
        status: z.enum([
          'Open',
          'Under Investigation',
          'Mediation',
          'Resolved',
          'Dismissed',
        ]),
        resolutionNotes: z.string().trim().max(2000).nullable().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
        res.status(400).json({ error: 'Invalid complaint resolution payload.' });
        return;
      }

      const isClosed =
        parsed.data.status === 'Resolved' || parsed.data.status === 'Dismissed';
      const [updated] = await db
        .update(complaintsAndDisputes)
        .set({
          status: parsed.data.status,
          resolutionNotes: parsed.data.resolutionNotes ?? null,
          resolvedAt: isClosed ? new Date() : null,
        })
        .where(eq(complaintsAndDisputes.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Complaint record not found.' });
        return;
      }

      if (updated.reporterUserId) {
        await createPortalNotification({
          userId: updated.reporterUserId,
          category: 'Governance Resolution',
          title: `Case #${updated.id}: ${updated.status}`,
          message:
            updated.resolutionNotes ||
            `Platform administration updated your case status to ${updated.status}.`,
          linkTab: 'support',
        });
      }

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'COMPLAINT_CASE_UPDATED',
        targetType: 'complaint',
        targetId: String(id),
        severity: 'warning',
        ipAddress: ip,
        metadata: { status: updated.status },
      });

      res.json({
        complaint: {
          ...updated,
          resolvedAt: updated.resolvedAt?.toISOString() ?? null,
          createdAt: updated.createdAt.toISOString(),
        },
      });
    },
  );

  // ---------- RESEARCH ETHICS GOVERNANCE ----------
  app.get(
    '/api/admin/ethics',
    requireAuth,
    requireAdminMfa,
    async (_req: AuthRequest, res: Response) => {
      const [reviews, projects] = await Promise.all([
        db.select().from(ethicsReviews).orderBy(desc(ethicsReviews.updatedAt)),
        db
          .select({
            id: researchProjects.id,
            title: researchProjects.title,
            domain: researchProjects.domain,
            researcherDisplay: researchProjects.researcherDisplay,
          })
          .from(researchProjects),
      ]);
      const projMap = new Map(projects.map((p) => [p.id, p]));
      res.json({
        reviews: reviews.map((r) => ({
          id: r.id,
          projectId: r.projectId,
          projectTitle:
            projMap.get(r.projectId)?.title ?? `Project #${r.projectId}`,
          projectDomain: projMap.get(r.projectId)?.domain ?? '',
          researcherDisplay: projMap.get(r.projectId)?.researcherDisplay ?? '',
          reviewStatus: r.reviewStatus,
          confidentialityTier: r.confidentialityTier,
          dataProtectionCompliant: r.dataProtectionCompliant,
          humanSubjectsCleared: r.humanSubjectsCleared,
          ethicsOfficerNotes: r.ethicsOfficerNotes,
          reviewedAt: r.reviewedAt?.toISOString() ?? null,
          updatedAt: r.updatedAt.toISOString(),
        })),
      });
    },
  );

  app.post(
    '/api/admin/ethics',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const schema = z.object({
        projectId: z.number().int().positive(),
        confidentialityTier: z.string().trim().min(2).max(80),
        humanSubjectsCleared: z.boolean().optional(),
        dataProtectionCompliant: z.boolean().optional(),
        reviewStatus: z
          .enum(['Pending Review', 'Approved', 'Conditions Required', 'Rejected'])
          .optional(),
        ethicsOfficerNotes: z.string().trim().max(2000).nullable().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Select a valid project and ethics details.' });
        return;
      }

      const now = new Date();
      const status = parsed.data.reviewStatus ?? 'Pending Review';
      const [saved] = await db
        .insert(ethicsReviews)
        .values({
          projectId: parsed.data.projectId,
          confidentialityTier: parsed.data.confidentialityTier,
          humanSubjectsCleared: Boolean(parsed.data.humanSubjectsCleared),
          dataProtectionCompliant: Boolean(parsed.data.dataProtectionCompliant),
          reviewStatus: status,
          ethicsOfficerNotes: parsed.data.ethicsOfficerNotes ?? null,
          reviewedAt: status !== 'Pending Review' ? now : null,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: ethicsReviews.projectId,
          set: {
            confidentialityTier: parsed.data.confidentialityTier,
            humanSubjectsCleared: Boolean(parsed.data.humanSubjectsCleared),
            dataProtectionCompliant: Boolean(parsed.data.dataProtectionCompliant),
            reviewStatus: status,
            ethicsOfficerNotes: parsed.data.ethicsOfficerNotes ?? null,
            reviewedAt: status !== 'Pending Review' ? now : null,
            updatedAt: now,
          },
        })
        .returning();

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'ETHICS_REVIEW_LOGGED',
        targetType: 'ethics_review',
        targetId: String(saved.id),
        severity: saved.reviewStatus === 'Rejected' ? 'critical' : 'info',
        ipAddress: ip,
        metadata: { projectId: saved.projectId, reviewStatus: saved.reviewStatus },
      });

      res.status(201).json({
        review: {
          ...saved,
          reviewedAt: saved.reviewedAt?.toISOString() ?? null,
          updatedAt: saved.updatedAt.toISOString(),
        },
      });
    },
  );

  app.patch(
    '/api/admin/ethics/:id',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const id = Number(req.params.id);
      const schema = z.object({
        reviewStatus: z.enum([
          'Pending Review',
          'Approved',
          'Conditions Required',
          'Rejected',
        ]),
        dataProtectionCompliant: z.boolean().optional(),
        humanSubjectsCleared: z.boolean().optional(),
        ethicsOfficerNotes: z.string().trim().max(2000).nullable().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
        res.status(400).json({ error: 'Invalid ethics decision.' });
        return;
      }

      const now = new Date();
      const [updated] = await db
        .update(ethicsReviews)
        .set({
          reviewStatus: parsed.data.reviewStatus,
          dataProtectionCompliant: parsed.data.dataProtectionCompliant,
          humanSubjectsCleared: parsed.data.humanSubjectsCleared,
          ethicsOfficerNotes: parsed.data.ethicsOfficerNotes ?? undefined,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(eq(ethicsReviews.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Ethics review not found.' });
        return;
      }

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'ETHICS_REVIEW_DECIDED',
        targetType: 'ethics_review',
        targetId: String(id),
        severity: updated.reviewStatus === 'Rejected' ? 'critical' : 'warning',
        ipAddress: ip,
        metadata: { reviewStatus: updated.reviewStatus },
      });

      res.json({
        review: {
          ...updated,
          reviewedAt: updated.reviewedAt?.toISOString() ?? null,
          updatedAt: updated.updatedAt.toISOString(),
        },
      });
    },
  );

  // ---------- ADMIN BROADCAST NOTIFICATIONS ----------
  app.post(
    '/api/admin/notifications/broadcast',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const schema = z.object({
        targetAudience: z.enum(['all', 'intern', 'researcher', 'single']),
        targetUserId: z.number().int().positive().optional(),
        category: z.string().trim().min(2).max(60),
        title: z.string().trim().min(3).max(160),
        message: z.string().trim().min(5).max(1200),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Provide audience, title, and message.' });
        return;
      }

      let recipientIds: number[] = [];
      if (parsed.data.targetAudience === 'single' && parsed.data.targetUserId) {
        recipientIds = [parsed.data.targetUserId];
      } else {
        const allUsers = await db
          .select({ id: users.id, role: users.role })
          .from(users);
        recipientIds = allUsers
          .filter((u) =>
            parsed.data.targetAudience === 'all'
              ? u.role !== 'admin'
              : u.role === parsed.data.targetAudience,
          )
          .map((u) => u.id);
      }

      if (recipientIds.length > 0) {
        await db.insert(notifications).values(
          recipientIds.map((uid) => ({
            userId: uid,
            category: parsed.data.category,
            title: parsed.data.title,
            message: parsed.data.message,
            linkTab: 'notifications',
          })),
        );
      }

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'ADMIN_NOTIFICATION_DISPATCHED',
        targetType: 'notifications',
        severity: 'info',
        ipAddress: ip,
        metadata: {
          audience: parsed.data.targetAudience,
          recipientCount: recipientIds.length,
        },
      });

      res.status(201).json({ sentCount: recipientIds.length });
    },
  );

  // ---------- APPEND-ONLY AUDIT LOGS & INTEGRITY VERIFICATION ----------
  app.get(
    '/api/admin/audit-logs',
    requireAuth,
    requireAdminMfa,
    async (req: AuthRequest, res: Response) => {
      try {
        const severity =
          typeof req.query.severity === 'string'
            ? req.query.severity.trim().toLowerCase()
            : '';
        const search =
          typeof req.query.search === 'string'
            ? req.query.search.trim().toLowerCase()
            : '';

        const allOrdered = await db
          .select()
          .from(auditLogs)
          .orderBy(auditLogs.id);

        let chainIntact = true;
        let expectedPrev = 'GENESIS';
        for (const row of allOrdered) {
          if (row.previousHash !== expectedPrev) {
            chainIntact = false;
            break;
          }
          expectedPrev = row.entryHash;
        }

        const reversed = [...allOrdered].reverse();
        const filtered = reversed.filter((row) => {
          if (severity && severity !== 'all' && row.severity !== severity) {
            return false;
          }
          if (search) {
            const hay =
              `${row.action} ${row.actorEmail} ${row.targetType} ${row.targetId ?? ''} ${row.metadataJson}`.toLowerCase();
            return hay.includes(search);
          }
          return true;
        });

        res.json({
          chainIntact,
          totalEntries: allOrdered.length,
          logs: filtered.slice(0, 150).map((l) => ({
            id: l.id,
            actorUserId: l.actorUserId,
            actorEmail: l.actorEmail,
            actorRole: l.actorRole,
            action: l.action,
            targetType: l.targetType,
            targetId: l.targetId,
            severity: l.severity as 'info' | 'warning' | 'critical',
            ipAddress: l.ipAddress,
            metadata: parseJsonSafe<Record<string, unknown>>(l.metadataJson, {}),
            previousHash: l.previousHash,
            entryHash: l.entryHash,
            createdAt: l.createdAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Audit logs fetch error:', error);
        res
          .status(500)
          .json({ error: 'Unable to load append-only audit logs.' });
      }
    },
  );

  // ---------- USER PRIVACY CONTROLS: DATA EXPORT & DELETION REQUESTS ----------
  app.post('/api/privacy/export', requireAuth, async (req: AuthRequest, res: Response) => {
    const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
    const uid = req.dbUser!.id;
    try {
      const [
        myApps,
        myTasks,
        myJournals,
        myIdeas,
        myInternContribs,
        myCreditContribs,
        myCreds,
        myNotifs,
        myDocs,
      ] = await Promise.all([
        db
          .select()
          .from(internshipApplications)
          .where(eq(internshipApplications.userId, uid)),
        db.select().from(internTasks).where(eq(internTasks.internUserId, uid)),
        db
          .select()
          .from(researchJournalEntries)
          .where(eq(researchJournalEntries.userId, uid)),
        db.select().from(researchIdeas).where(eq(researchIdeas.userId, uid)),
        db
          .select()
          .from(internContributions)
          .where(eq(internContributions.userId, uid)),
        db
          .select()
          .from(creditContributions)
          .where(eq(creditContributions.contributorUserId, uid)),
        db.select().from(credentials).where(eq(credentials.userId, uid)),
        db.select().from(notifications).where(eq(notifications.userId, uid)),
        db
          .select({
            id: protectedDocuments.id,
            originalName: protectedDocuments.originalName,
            mimeType: protectedDocuments.mimeType,
            sizeBytes: protectedDocuments.sizeBytes,
            confidentialityLevel: protectedDocuments.confidentialityLevel,
            uploadedAt: protectedDocuments.uploadedAt,
          })
          .from(protectedDocuments)
          .where(eq(protectedDocuments.ownerUserId, uid)),
      ]);

      await db.insert(privacyRequests).values({
        userId: uid,
        userEmail: req.dbUser!.email,
        requestType: 'Data Export',
        status: 'Completed',
        reason: 'Self-service JSON data export',
        processedAt: new Date(),
      });

      await appendAuditLog({
        actorUserId: uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'USER_PRIVACY_DATA_EXPORT',
        targetType: 'user',
        targetId: String(uid),
        severity: 'info',
        ipAddress: ip,
      });

      res.json({
        exportedAt: new Date().toISOString(),
        account: {
          id: req.dbUser!.id,
          email: req.dbUser!.email,
          fullName: req.dbUser!.fullName,
          role: req.dbUser!.role,
          publicInternConsent: req.dbUser!.publicInternConsent,
          publicResearcherConsent: req.dbUser!.publicResearcherConsent,
          affiliationNote: req.dbUser!.affiliationNote,
          bio: req.dbUser!.bio,
          createdAt: req.dbUser!.createdAt.toISOString(),
        },
        applications: myApps,
        tasks: myTasks,
        journalEntries: myJournals,
        researchIdeas: myIdeas,
        internContributions: myInternContribs,
        creditContributions: myCreditContribs,
        credentials: myCreds,
        notifications: myNotifs,
        protectedDocuments: myDocs,
      });
    } catch (error) {
      console.error('Data export failed:', error);
      res
        .status(500)
        .json({ error: 'Unable to compile your personal data export.' });
    }
  });

  app.post(
    '/api/privacy/deletion-request',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      if (req.dbUser!.role === 'admin') {
        res.status(403).json({
          error:
            'Sole administrator account cannot submit self-service deletion. Follow the Owner Recovery Procedure.',
        });
        return;
      }

      const schema = z.object({
        reason: z.string().trim().min(5).max(1000),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res
          .status(400)
          .json({ error: 'Provide a brief reason for account deletion.' });
        return;
      }

      const now = new Date();
      const [requestRow] = await db.transaction(async (tx) => {
        await tx
          .update(users)
          .set({
            deletionRequestedAt: now,
            deletionReason: parsed.data.reason,
            publicInternConsent: false,
            publicResearcherConsent: false,
          })
          .where(eq(users.id, req.dbUser!.id));

        return tx
          .insert(privacyRequests)
          .values({
            userId: req.dbUser!.id,
            userEmail: req.dbUser!.email,
            requestType: 'Account Deletion',
            status: 'Pending',
            reason: parsed.data.reason,
          })
          .returning();
      });

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'USER_ACCOUNT_DELETION_REQUESTED',
        targetType: 'privacy_request',
        targetId: String(requestRow.id),
        severity: 'warning',
        ipAddress: ip,
      });

      res.status(201).json({
        request: {
          ...requestRow,
          processedAt: null,
          createdAt: requestRow.createdAt.toISOString(),
        },
      });
    },
  );

  app.get(
    '/api/admin/privacy-requests',
    requireAuth,
    requireAdminMfa,
    async (_req: AuthRequest, res: Response) => {
      const rows = await db
        .select()
        .from(privacyRequests)
        .orderBy(desc(privacyRequests.createdAt));
      res.json({
        requests: rows.map((r) => ({
          ...r,
          processedAt: r.processedAt?.toISOString() ?? null,
          createdAt: r.createdAt.toISOString(),
        })),
      });
    },
  );

  app.patch(
    '/api/admin/privacy-requests/:id',
    requireAuth,
    requireAdminMfa,
    requireFreshAdminReauth,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const id = Number(req.params.id);
      const schema = z.object({
        status: z.enum(['Pending', 'Completed', 'Rejected']),
        adminNotes: z.string().trim().max(1000).nullable().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
        res.status(400).json({ error: 'Invalid privacy request update.' });
        return;
      }

      const [existing] = await db
        .select()
        .from(privacyRequests)
        .where(eq(privacyRequests.id, id))
        .limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Privacy request not found.' });
        return;
      }

      const [updated] = await db.transaction(async (tx) => {
        if (
          existing.requestType === 'Account Deletion' &&
          parsed.data.status === 'Completed'
        ) {
          await tx
            .update(users)
            .set({
              fullName: `Deleted Account #${existing.userId}`,
              email: `deleted-${existing.userId}@redacted.eerevna.local`,
              accountStatus: 'Suspended',
              publicInternConsent: false,
              publicResearcherConsent: false,
              bio: null,
              cvUrl: null,
              portfolioUrl: null,
              hallPhotoUrl: null,
            })
            .where(eq(users.id, existing.userId));
        }

        return tx
          .update(privacyRequests)
          .set({
            status: parsed.data.status,
            adminNotes: parsed.data.adminNotes ?? null,
            processedAt: parsed.data.status !== 'Pending' ? new Date() : null,
          })
          .where(eq(privacyRequests.id, id))
          .returning();
      });

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'PRIVACY_REQUEST_PROCESSED',
        targetType: 'privacy_request',
        targetId: String(id),
        severity: 'critical',
        ipAddress: ip,
        metadata: {
          requestType: updated.requestType,
          status: updated.status,
        },
      });

      res.json({
        request: {
          ...updated,
          processedAt: updated.processedAt?.toISOString() ?? null,
          createdAt: updated.createdAt.toISOString(),
        },
      });
    },
  );

  // ---------- PROTECTED FILE STORAGE WITH SIGNED TIME-LIMITED DOWNLOADS ----------
  app.post(
    '/api/files/upload',
    express.json({ limit: '8mb' }),
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
      const schema = z.object({
        fileName: z.string().trim().min(1).max(160),
        mimeType: z.string().trim().min(3).max(100),
        base64Data: z.string().min(4),
        confidentialityLevel: z
          .enum([
            'CV',
            'Affiliation Proof',
            'Manuscript',
            'Portfolio',
            'Ethics Document',
            'Confidential',
          ])
          .optional(),
        projectId: z.number().int().positive().nullable().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid protected file upload payload.' });
        return;
      }

      const ext = ALLOWED_MIME_TYPES.get(parsed.data.mimeType);
      if (!ext) {
        res.status(400).json({
          error:
            'Unsupported file type. Allowed formats: PDF, TXT, CSV, PNG, or JPEG.',
        });
        return;
      }

      const rawBase64 = parsed.data.base64Data.includes(',')
        ? parsed.data.base64Data.split(',')[1]
        : parsed.data.base64Data;
      const buffer = Buffer.from(rawBase64, 'base64');

      if (buffer.length === 0 || buffer.length > MAX_PROTECTED_FILE_BYTES) {
        res.status(400).json({
          error: 'File must be between 1 byte and 5 MB.',
        });
        return;
      }

      try {
        await fs.mkdir(PROTECTED_STORAGE_DIR, { recursive: true });
        const storageKey = `${Date.now()}-${generateRandomToken(16)}${ext}`;
        const safePath = path.resolve(PROTECTED_STORAGE_DIR, storageKey);
        if (!safePath.startsWith(PROTECTED_STORAGE_DIR + path.sep)) {
          res.status(400).json({ error: 'Invalid storage path.' });
          return;
        }

        await fs.writeFile(safePath, buffer, { mode: 0o600 });
        const safeOriginalName = path
          .basename(parsed.data.fileName)
          .replace(/[^\w.\- ()]/g, '_')
          .slice(0, 140);

        const [doc] = await db
          .insert(protectedDocuments)
          .values({
            ownerUserId: req.dbUser!.id,
            projectId: parsed.data.projectId ?? null,
            originalName: safeOriginalName,
            storageKey,
            mimeType: parsed.data.mimeType,
            sizeBytes: buffer.length,
            confidentialityLevel:
              parsed.data.confidentialityLevel ?? 'Confidential',
          })
          .returning();

        await appendAuditLog({
          actorUserId: req.dbUser!.id,
          actorEmail: req.dbUser!.email,
          actorRole: req.dbUser!.role,
          action: 'PROTECTED_FILE_UPLOADED',
          targetType: 'protected_document',
          targetId: String(doc.id),
          severity: 'info',
          ipAddress: ip,
          metadata: { mimeType: doc.mimeType, sizeBytes: doc.sizeBytes },
        });

        res.status(201).json({
          document: {
            id: doc.id,
            ownerUserId: doc.ownerUserId,
            projectId: doc.projectId,
            originalName: doc.originalName,
            mimeType: doc.mimeType,
            sizeBytes: doc.sizeBytes,
            confidentialityLevel: doc.confidentialityLevel,
            uploadedAt: doc.uploadedAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Protected file upload failed:', error);
        res.status(500).json({ error: 'Unable to store protected document.' });
      }
    },
  );

  app.get('/api/files', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const isStaffAdmin =
        req.dbUser!.role === 'admin' && req.staffSession?.mfaVerified;
      const rows = isStaffAdmin
        ? await db
            .select()
            .from(protectedDocuments)
            .orderBy(desc(protectedDocuments.uploadedAt))
            .limit(100)
        : await db
            .select()
            .from(protectedDocuments)
            .where(eq(protectedDocuments.ownerUserId, req.dbUser!.id))
            .orderBy(desc(protectedDocuments.uploadedAt))
            .limit(50);

      res.json({
        documents: rows.map((d) => ({
          id: d.id,
          ownerUserId: d.ownerUserId,
          projectId: d.projectId,
          originalName: d.originalName,
          mimeType: d.mimeType,
          sizeBytes: d.sizeBytes,
          confidentialityLevel: d.confidentialityLevel,
          uploadedAt: d.uploadedAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('List protected files failed:', error);
      res.status(500).json({ error: 'Unable to list protected documents.' });
    }
  });

  app.post(
    '/api/files/:id/sign',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid document ID.' });
        return;
      }

      const [doc] = await db
        .select()
        .from(protectedDocuments)
        .where(eq(protectedDocuments.id, id))
        .limit(1);

      if (!doc) {
        res.status(404).json({ error: 'Protected document not found.' });
        return;
      }

      const isAdmin =
        req.dbUser!.role === 'admin' && req.staffSession?.mfaVerified;
      if (doc.ownerUserId !== req.dbUser!.id && !isAdmin) {
        res.status(403).json({
          error: 'Access denied to this protected document.',
        });
        return;
      }

      const signed = signFileDownloadUrl(doc.id, req.dbUser!.id, 120);
      res.json(signed);
    },
  );

  app.get('/api/files/signed/:id', async (req, res) => {
    const id = Number(req.params.id);
    const uid = Number(req.query.uid);
    const exp = Number(req.query.exp);
    const sig = typeof req.query.sig === 'string' ? req.query.sig : '';

    if (
      !Number.isInteger(id) ||
      !Number.isInteger(uid) ||
      !verifyFileDownloadSignature(id, uid, exp, sig)
    ) {
      res
        .status(403)
        .json({ error: 'Signed download link is invalid or expired.' });
      return;
    }

    const [doc] = await db
      .select()
      .from(protectedDocuments)
      .where(eq(protectedDocuments.id, id))
      .limit(1);
    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }

    const safePath = path.resolve(PROTECTED_STORAGE_DIR, doc.storageKey);
    if (!safePath.startsWith(PROTECTED_STORAGE_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid file reference.' });
      return;
    }

    try {
      const bytes = await fs.readFile(safePath);
      res.setHeader('Content-Type', doc.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${doc.originalName.replace(/"/g, '')}"`,
      );
      res.send(bytes);
    } catch {
      res.status(404).json({ error: 'Stored document payload unavailable.' });
    }
  });
}
