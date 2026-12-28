import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { desc, eq, ilike, and, inArray, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  contactInquiries,
  credentials,
  internshipApplications,
  liveDiscussions,
  projectCollaborators,
  publicationsAndBooks,
  researchProjects,
  users,
} from './src/db/schema.ts';
import { ensureDraftSeedData } from './src/db/seed.ts';
import {
  requireAuth,
  requireFreshAdminReauth,
  requireRoles,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  APPLICATION_STATUSES,
  CREDENTIAL_DOCUMENT_TYPES,
  INTERNSHIP_APPLICATION_STATES,
  RESEARCH_DOMAINS,
  RESEARCH_STAGES,
} from './src/types/research.ts';
import {
  createPortalNotification,
  registerInternshipAndPortalRoutes,
} from './src/server/internshipRoutes.ts';
import {
  registerResearcherRoutes,
  serializeResearchProject,
} from './src/server/researcherRoutes.ts';
import { registerStaffAuthRoutes } from './src/server/staffAuthRoutes.ts';
import { registerAdminCommandRoutes } from './src/server/adminCommandRoutes.ts';
import { registerIntelligenceAndPlatformRoutes } from './src/server/intelligenceAndPlatformRoutes.ts';
import { appendAuditLog, extractClientIp } from './src/lib/staffCrypto.ts';
import {
  isSafeHttpUrl,
  isValidApplicationTransition,
} from './src/lib/researchDomainLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()',
  );
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
    },
  }),
);

// Guard DB-backed /api/* routes cleanly if DATABASE_URL has not been attached yet
app.use(async (req, res, next) => {
  if (req.path.startsWith('/api/') && req.path !== '/api/health') {
    const { isDatabaseConfigured } = await import('./src/db/index.ts');
    if (!isDatabaseConfigured()) {
      res.setHeader('x-eerevna-db', 'unconfigured');
      res.status(503).json({
        error: 'Database not yet connected. Add DATABASE_URL to activate persistent storage.',
        database: 'not_configured',
      });
      return;
    }
  }
  next();
});

function serializeUser(row: typeof users.$inferSelect) {
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    fullName: row.fullName,
    role: row.role,
    isVerifiedResearcher: row.isVerifiedResearcher,
    publicInternConsent: row.publicInternConsent,
    publicResearcherConsent: row.publicResearcherConsent,
    hallNominationStatus: row.hallNominationStatus,
    hallNominationNote: row.hallNominationNote,
    affiliationNote: row.affiliationNote,
    bio: row.bio,
    domains: row.domainsCsv
      ? row.domainsCsv
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean)
      : [],
    internDistinction: row.internDistinction,
    country: row.country,
    professionalTitle: row.professionalTitle,
    researcherCategory: row.researcherCategory,
    highestQualification: row.highestQualification,
    specialization: row.specialization,
    researchExperience: row.researchExperience,
    researchInterests: row.researchInterests,
    cvUrl: row.cvUrl,
    portfolioUrl: row.portfolioUrl,
    publicationsSummary: row.publicationsSummary,
    organizationName: row.organizationName,
    organizationWebsite: row.organizationWebsite,
    department: row.department,
    professionalDesignation: row.professionalDesignation,
    affiliationProofUrl: row.affiliationProofUrl,
    researcherVerificationStatus: row.researcherVerificationStatus,
    affiliationVerificationStatus: row.affiliationVerificationStatus,
    verificationNotes: row.verificationNotes,
    orcidUrl: row.orcidUrl,
    zenodoUrl: row.zenodoUrl,
    researchGateUrl: row.researchGateUrl,
    academiaUrl: row.academiaUrl,
    googleScholarUrl: row.googleScholarUrl,
    githubUrl: row.githubUrl,
    linkedinUrl: row.linkedinUrl,
    arxivUrl: row.arxivUrl,
    roleLockedAt: row.roleLockedAt?.toISOString() ?? null,
    emailVerified: row.emailVerified,
    accountStatus: row.accountStatus,
    restrictionReason: row.restrictionReason,
    hallPhotoUrl: row.hallPhotoUrl,
    hallAchievementSummary: row.hallAchievementSummary,
    deletionRequestedAt: row.deletionRequestedAt?.toISOString() ?? null,
    deletionReason: row.deletionReason,
    createdAt: row.createdAt.toISOString(),
  };
}

function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 56);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'research-draft'}-${suffix}`;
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

// ---------- PUBLIC ROUTES ----------

app.get('/api/projects', async (req, res) => {
  try {
    await ensureDraftSeedData();
    const search =
      typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const domain =
      typeof req.query.domain === 'string' ? req.query.domain.trim() : '';
    const stage =
      typeof req.query.stage === 'string' ? req.query.stage.trim() : '';
    const status =
      typeof req.query.status === 'string' ? req.query.status.trim() : '';

    // Never expose unpublished/non-Public research materials through public project listings
    const conditions = [
      eq(researchProjects.visibility, 'Public'),
      eq(researchProjects.approvalStatus, 'Approved'),
    ];
    if (domain && domain !== 'All') {
      conditions.push(eq(researchProjects.domain, domain));
    }
    if (stage && stage !== 'All') {
      conditions.push(eq(researchProjects.stage, stage));
    }
    if (status && status !== 'All') {
      conditions.push(eq(researchProjects.applicationStatus, status));
    }

    const rows = await db
      .select()
      .from(researchProjects)
      .where(and(...conditions))
      .orderBy(
        desc(researchProjects.isFounderProject),
        desc(researchProjects.updatedAt),
      );

    const filtered = search
      ? rows.filter((p) => {
          const hay =
            `${p.title} ${p.domain} ${p.abstract} ${p.keywords ?? ''} ${p.researcherDisplay} ${p.eligibility} ${p.stage}`.toLowerCase();
          return hay.includes(search.toLowerCase());
        })
      : rows;

    res.json({
      projects: filtered.map((p) => serializeResearchProject(p, true)),
    });
  } catch (error) {
    console.error('Failed to fetch research projects:', error);
    res.status(500).json({ error: 'Unable to load research projects right now.' });
  }
});

app.get('/api/publications', async (req, res) => {
  try {
    await ensureDraftSeedData();
    const entryType =
      typeof req.query.type === 'string' ? req.query.type.trim() : '';
    const conditions = [eq(publicationsAndBooks.visibility, 'Public')];
    if (entryType) {
      conditions.push(eq(publicationsAndBooks.entryType, entryType));
    }
    const rows = await db
      .select()
      .from(publicationsAndBooks)
      .where(and(...conditions))
      .orderBy(desc(publicationsAndBooks.createdAt));

    res.json({
      items: rows.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Failed to fetch publications/books:', error);
    res.status(500).json({ error: 'Unable to load editorial catalog right now.' });
  }
});

app.get('/api/researchers', async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.isVerifiedResearcher, true),
          eq(users.publicResearcherConsent, true),
          eq(users.role, 'researcher'),
          eq(users.accountStatus, 'Active'),
        ),
      )
      .orderBy(desc(users.createdAt));

    res.json({
      researchers: rows.map((u) => ({
        id: u.id,
        fullName: u.fullName,
        affiliationNote: u.affiliationNote,
        bio: u.bio,
        domains: u.domainsCsv
          ? u.domainsCsv
              .split(',')
              .map((d) => d.trim())
              .filter(Boolean)
          : [],
        createdAt: u.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Failed to fetch verified researchers:', error);
    res.status(500).json({ error: 'Unable to load verified researchers right now.' });
  }
});

app.get('/api/interns/featured', async (_req, res) => {
  try {
    // Strictly require BOTH explicit publicInternConsent AND Administrator Hall approval
    const rows = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.publicInternConsent, true),
          eq(users.hallNominationStatus, 'Approved'),
          eq(users.accountStatus, 'Active'),
        ),
      )
      .orderBy(desc(users.createdAt));

    res.json({
      interns: rows.map((u) => ({
        id: u.id,
        fullName: u.fullName,
        affiliationNote: u.affiliationNote,
        bio: u.hallAchievementSummary || u.bio,
        hallPhotoUrl: u.hallPhotoUrl,
        domains: u.domainsCsv
          ? u.domainsCsv
              .split(',')
              .map((d) => d.trim())
              .filter(Boolean)
          : [],
        internDistinction: u.internDistinction,
        createdAt: u.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Failed to fetch consented interns:', error);
    res.status(500).json({ error: 'Unable to load featured interns right now.' });
  }
});

app.get('/api/discussions', async (_req, res) => {
  try {
    await ensureDraftSeedData();
    const rows = await db
      .select()
      .from(liveDiscussions)
      .orderBy(desc(liveDiscussions.createdAt));

    res.json({
      discussions: rows.map((d) => ({
        ...d,
        createdAt: d.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Failed to fetch discussions:', error);
    res.status(500).json({ error: 'Unable to load live discussions right now.' });
  }
});

app.get('/api/verify/:code', async (req, res) => {
  try {
    const code = req.params.code.trim().toUpperCase();
    if (!code || code.length < 4) {
      res.status(400).json({ error: 'Please provide a valid credential verification code.' });
      return;
    }

    const rows = await db
      .select()
      .from(credentials)
      .where(ilike(credentials.verificationCode, code))
      .limit(1);

    if (rows.length === 0) {
      res.status(404).json({
        found: false,
        error: 'No verified Eerevna Labs credential matches this code.',
      });
      return;
    }

    const c = rows[0];
    const isExpired =
      c.status === 'Verified' && c.expiresAt && c.expiresAt < new Date();
    // Minimal public disclosure: never expose internal userId or internal reviewer notes
    res.json({
      found: true,
      credential: {
        verificationCode: c.verificationCode,
        holderName: c.holderName,
        credentialType: c.credentialType,
        documentCategory: c.documentCategory,
        projectTitle: c.projectTitle,
        domain: c.domain,
        issuedAt: c.issuedAt.toISOString(),
        expiresAt: c.expiresAt?.toISOString() ?? null,
        revokedAt: c.revokedAt?.toISOString() ?? null,
        revocationReason: c.status === 'Revoked' ? c.revocationReason : null,
        status: isExpired ? 'Expired' : c.status,
      },
    });
  } catch (error) {
    console.error('Credential verification failed:', error);
    res.status(500).json({ error: 'Credential verification service encountered an error.' });
  }
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  category: z.string().trim().min(2).max(80),
  organization: z.string().trim().max(160).optional().nullable(),
  message: z.string().trim().min(10).max(4000),
});

app.post('/api/contact', async (req, res) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required inquiry fields accurately.' });
      return;
    }
    const [inserted] = await db
      .insert(contactInquiries)
      .values({
        name: parsed.data.name,
        email: parsed.data.email,
        category: parsed.data.category,
        organization: parsed.data.organization ?? null,
        message: parsed.data.message,
      })
      .returning();

    res.status(201).json({
      inquiry: {
        ...inserted,
        createdAt: inserted.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Contact submission failed:', error);
    res.status(500).json({ error: 'Unable to submit inquiry at this time.' });
  }
});

// ---------- AUTHENTICATED USER ROUTES ----------

app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  res.json({ user: serializeUser(req.dbUser!) });
});

const optionalUrlField = z
  .string()
  .trim()
  .max(300)
  .refine(isSafeHttpUrl, 'External links must use a valid http:// or https:// URL.')
  .nullable()
  .optional();

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  affiliationNote: z.string().trim().max(160).nullable().optional(),
  bio: z.string().trim().max(1200).nullable().optional(),
  domains: z.array(z.string().trim().max(60)).max(6).optional(),
  publicInternConsent: z.boolean().optional(),
  publicResearcherConsent: z.boolean().optional(),
  hallNominationStatus: z.enum(['None', 'Requested']).optional(),
  hallNominationNote: z.string().trim().max(800).nullable().optional(),
  orcidUrl: optionalUrlField,
  zenodoUrl: optionalUrlField,
  researchGateUrl: optionalUrlField,
  academiaUrl: optionalUrlField,
  googleScholarUrl: optionalUrlField,
  githubUrl: optionalUrlField,
  linkedinUrl: optionalUrlField,
});

app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile update details.' });
      return;
    }

    const updates: Partial<typeof users.$inferInsert> = {};
    if (parsed.data.fullName !== undefined) updates.fullName = parsed.data.fullName;
    if (parsed.data.affiliationNote !== undefined)
      updates.affiliationNote = parsed.data.affiliationNote;
    if (parsed.data.bio !== undefined) updates.bio = parsed.data.bio;
    if (parsed.data.domains !== undefined)
      updates.domainsCsv = parsed.data.domains.join(', ');
    if (parsed.data.publicInternConsent !== undefined)
      updates.publicInternConsent = parsed.data.publicInternConsent;
    if (parsed.data.publicResearcherConsent !== undefined)
      updates.publicResearcherConsent = parsed.data.publicResearcherConsent;
    if (parsed.data.hallNominationStatus !== undefined)
      updates.hallNominationStatus = parsed.data.hallNominationStatus;
    if (parsed.data.hallNominationNote !== undefined)
      updates.hallNominationNote = parsed.data.hallNominationNote;
    if (parsed.data.orcidUrl !== undefined) updates.orcidUrl = parsed.data.orcidUrl || null;
    if (parsed.data.zenodoUrl !== undefined) updates.zenodoUrl = parsed.data.zenodoUrl || null;
    if (parsed.data.researchGateUrl !== undefined)
      updates.researchGateUrl = parsed.data.researchGateUrl || null;
    if (parsed.data.academiaUrl !== undefined)
      updates.academiaUrl = parsed.data.academiaUrl || null;
    if (parsed.data.googleScholarUrl !== undefined)
      updates.googleScholarUrl = parsed.data.googleScholarUrl || null;
    if (parsed.data.githubUrl !== undefined) updates.githubUrl = parsed.data.githubUrl || null;
    if (parsed.data.linkedinUrl !== undefined)
      updates.linkedinUrl = parsed.data.linkedinUrl || null;

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, req.dbUser!.id))
      .returning();

    res.json({ user: serializeUser(updated) });
  } catch (error) {
    console.error('Profile update failed:', error);
    res.status(500).json({ error: 'Unable to save profile preferences.' });
  }
});

const applicationSchema = z.object({
  projectId: z.number().int().positive().nullable().optional(),
  applicantName: z.string().trim().min(2).max(120),
  applicantRole: z.string().trim().min(2).max(80),
  academicBackground: z.string().trim().min(5).max(500),
  preferredDuration: z.string().trim().min(2).max(60),
  statementOfInterest: z.string().trim().min(20).max(4000),
  portfolioUrl: optionalUrlField,
});

app.post('/api/applications', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (req.dbUser!.role === 'researcher' && req.dbUser!.roleLockedAt !== null) {
      res.status(403).json({
        error:
          'Researcher accounts are permanently role-locked and cannot apply as research interns.',
      });
      return;
    }

    const parsed = applicationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please fill in all required application fields (valid http/https portfolio URL and statement of at least 20 characters).',
      });
      return;
    }

    if (parsed.data.projectId) {
      const [proj] = await db
        .select()
        .from(researchProjects)
        .where(eq(researchProjects.id, parsed.data.projectId))
        .limit(1);

      if (!proj || proj.visibility !== 'Public' || proj.approvalStatus !== 'Approved') {
        res.status(404).json({
          error: 'Selected research project is not publicly open for internship applications.',
        });
        return;
      }
      if (proj.applicationStatus === 'Closed') {
        res.status(409).json({
          error: 'Applications for this research project are currently closed.',
        });
        return;
      }
      if (proj.filledSeats >= proj.capacity) {
        res.status(409).json({
          error: 'All internship seats for this research project are currently filled.',
        });
        return;
      }

      const duplicateRows = await db
        .select({ id: internshipApplications.id, status: internshipApplications.status })
        .from(internshipApplications)
        .where(
          and(
            eq(internshipApplications.userId, req.dbUser!.id),
            eq(internshipApplications.projectId, parsed.data.projectId),
          ),
        );
      const hasActive = duplicateRows.some(
        (r) => !['Rejected', 'Withdrawn', 'Expired'].includes(r.status),
      );
      if (hasActive) {
        res.status(409).json({
          error: 'You already have an active application for this research project.',
        });
        return;
      }
    }

    const [created] = await db
      .insert(internshipApplications)
      .values({
        userId: req.dbUser!.id,
        projectId: parsed.data.projectId ?? null,
        applicantName: parsed.data.applicantName,
        applicantEmail: req.dbUser!.email,
        applicantRole: parsed.data.applicantRole,
        academicBackground: parsed.data.academicBackground,
        preferredDuration: parsed.data.preferredDuration,
        statementOfInterest: parsed.data.statementOfInterest,
        portfolioUrl: parsed.data.portfolioUrl || null,
        status: 'Submitted',
      })
      .returning();

    res.status(201).json({
      application: {
        ...created,
        createdAt: created.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Application submission failed:', error);
    res.status(500).json({ error: 'Unable to submit application right now.' });
  }
});

app.get('/api/applications/mine', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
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
      .where(eq(internshipApplications.userId, req.dbUser!.id))
      .orderBy(desc(internshipApplications.createdAt));

    const mentorIds = Array.from(
      new Set(
        rows
          .map((r) => r.application.assignedMentorId)
          .filter((id): id is number => typeof id === 'number'),
      ),
    );
    const mentorMap = new Map<number, string>();
    if (mentorIds.length > 0) {
      const mentorRows = await db
        .select({ id: users.id, fullName: users.fullName })
        .from(users)
        .where(inArray(users.id, mentorIds));
      for (const m of mentorRows) mentorMap.set(m.id, m.fullName);
    }

    res.json({
      applications: rows.map((r) => ({
        ...r.application,
        assignedMentorName: r.application.assignedMentorId
          ? mentorMap.get(r.application.assignedMentorId) ?? null
          : null,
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
    console.error('Failed to fetch user applications:', error);
    res.status(500).json({ error: 'Unable to load your applications.' });
  }
});

app.get('/api/credentials/mine', requireAuth, async (req: AuthRequest, res) => {
  try {
    // Strictly scope credentials to the authenticated user's ID (never match by mutable display name)
    const rows = await db
      .select()
      .from(credentials)
      .where(eq(credentials.userId, req.dbUser!.id))
      .orderBy(desc(credentials.issuedAt));

    res.json({
      credentials: rows.map((c) => ({
        id: c.id,
        userId: c.userId,
        verificationCode: c.verificationCode,
        holderName: c.holderName,
        credentialType: c.credentialType,
        documentCategory: c.documentCategory,
        projectTitle: c.projectTitle,
        domain: c.domain,
        issuedAt: c.issuedAt.toISOString(),
        status: c.status,
        notes: c.notes,
      })),
    });
  } catch (error) {
    console.error('Failed to fetch user credentials:', error);
    res.status(500).json({ error: 'Unable to load credentials.' });
  }
});

// ---------- RESEARCHER & ADMIN ROUTES ----------

const projectInputSchema = z.object({
  title: z.string().trim().min(5).max(200),
  domain: z.enum(RESEARCH_DOMAINS),
  abstract: z.string().trim().min(20).max(3000),
  stage: z.enum(RESEARCH_STAGES),
  researcherDisplay: z.string().trim().min(2).max(160).optional(),
  internshipDuration: z.string().trim().min(2).max(60),
  eligibility: z.string().trim().min(5).max(800),
  capacity: z.number().int().min(1).max(50),
  filledSeats: z.number().int().min(0).max(50).optional(),
  applicationStatus: z.enum(APPLICATION_STATUSES),
  isDraft: z.boolean().optional(),
  isFounderProject: z.boolean().optional(),
  methodologyNote: z.string().trim().max(1500).nullable().optional(),
});

app.post(
  '/api/projects',
  requireAuth,
  requireRoles(['researcher', 'admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = projectInputSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid research project fields.' });
        return;
      }
      const d = parsed.data;
      const isAdmin = req.dbUser!.role === 'admin';
      const isVerified = isAdmin || req.dbUser!.isVerifiedResearcher;

      // Unverified researchers cannot publicly recruit or open applications
      const safeApplicationStatus =
        !isVerified && (d.applicationStatus === 'Open' || d.applicationStatus === 'Closing Soon')
          ? 'Waitlist'
          : d.applicationStatus;

      const [created] = await db
        .insert(researchProjects)
        .values({
          slug: slugify(d.title),
          title: d.title,
          domain: d.domain,
          abstract: d.abstract,
          stage: d.stage,
          leadResearcherId: req.dbUser!.id,
          researcherDisplay:
            d.researcherDisplay ||
            (req.dbUser!.isVerifiedResearcher
              ? req.dbUser!.fullName
              : `${req.dbUser!.fullName} (Draft Author)`),
          internshipDuration: d.internshipDuration,
          eligibility: d.eligibility,
          capacity: d.capacity,
          filledSeats: isAdmin ? Math.min(d.capacity, d.filledSeats ?? 0) : 0,
          applicationStatus: safeApplicationStatus,
          isDraft: isAdmin ? (d.isDraft ?? true) : true,
          approvalStatus: isAdmin && d.isDraft === false ? 'Approved' : 'Draft',
          visibility: isAdmin && d.isDraft === false ? 'Public' : 'Private',
          isFounderProject: isAdmin ? Boolean(d.isFounderProject) : false,
          methodologyNote: d.methodologyNote ?? null,
        })
        .returning();

      res.status(201).json({
        project: {
          ...created,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('Failed to create research project:', error);
      res.status(500).json({ error: 'Unable to save research project.' });
    }
  },
);

const projectPatchSchema = projectInputSchema.partial();

app.patch(
  '/api/projects/:id',
  requireAuth,
  requireRoles(['researcher', 'admin']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid project identifier.' });
        return;
      }
      const parsed = projectPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid project update fields.' });
        return;
      }

      const [existing] = await db
        .select()
        .from(researchProjects)
        .where(eq(researchProjects.id, id))
        .limit(1);

      if (!existing) {
        res.status(404).json({ error: 'Research project not found.' });
        return;
      }

      const isAdmin = req.dbUser!.role === 'admin';
      if (!isAdmin && existing.leadResearcherId !== req.dbUser!.id) {
        res.status(403).json({
          error: 'Forbidden: Only the lead researcher or platform administrator may modify this research project.',
        });
        return;
      }

      const safeUpdate: Partial<typeof researchProjects.$inferInsert> = {
        ...parsed.data,
        updatedAt: new Date(),
      };

      if (!isAdmin) {
        delete safeUpdate.filledSeats;
        delete safeUpdate.isFounderProject;
        if (safeUpdate.isDraft === false) {
          delete safeUpdate.isDraft;
        }
        if (
          !req.dbUser!.isVerifiedResearcher &&
          (safeUpdate.applicationStatus === 'Open' ||
            safeUpdate.applicationStatus === 'Closing Soon')
        ) {
          res.status(403).json({
            error:
              'Researcher identity verification is required before opening public internship recruitment.',
          });
          return;
        }
      }

      const [updated] = await db
        .update(researchProjects)
        .set(safeUpdate)
        .where(eq(researchProjects.id, id))
        .returning();

      res.json({
        project: {
          ...updated,
          createdAt: updated.createdAt.toISOString(),
          updatedAt: updated.updatedAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('Failed to update research project:', error);
      res.status(500).json({ error: 'Unable to update research project.' });
    }
  },
);

app.delete(
  '/api/projects/:id',
  requireAuth,
  requireRoles(['researcher', 'admin']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid project identifier.' });
        return;
      }

      const [existing] = await db
        .select({ id: researchProjects.id, leadResearcherId: researchProjects.leadResearcherId })
        .from(researchProjects)
        .where(eq(researchProjects.id, id))
        .limit(1);

      if (!existing) {
        res.status(404).json({ error: 'Research project not found.' });
        return;
      }

      if (req.dbUser!.role !== 'admin' && existing.leadResearcherId !== req.dbUser!.id) {
        res.status(403).json({
          error: 'Forbidden: Only the lead researcher or platform administrator may remove this research project.',
        });
        return;
      }

      await db
        .delete(researchProjects)
        .where(eq(researchProjects.id, id));

      res.json({ deletedId: id });
    } catch (error) {
      console.error('Failed to delete project:', error);
      res.status(500).json({ error: 'Unable to remove research project.' });
    }
  },
);

app.get(
  '/api/applications',
  requireAuth,
  requireRoles(['researcher', 'admin']),
  async (req: AuthRequest, res) => {
    try {
      let rows: Array<{
        application: typeof internshipApplications.$inferSelect;
        projectTitle: string | null;
        projectDomain: string | null;
        projectStage: string | null;
      }> = [];

      if (req.dbUser!.role === 'admin') {
        rows = await db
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
          .orderBy(desc(internshipApplications.createdAt));
      } else {
        // Strict tenant isolation: researchers may ONLY view applications for their own projects or mentees
        const ownedProjects = await db
          .select({ id: researchProjects.id })
          .from(researchProjects)
          .where(eq(researchProjects.leadResearcherId, req.dbUser!.id));
        const collabProjects = await db
          .select({ projectId: projectCollaborators.projectId })
          .from(projectCollaborators)
          .where(
            and(
              eq(projectCollaborators.status, 'Accepted'),
              or(
                eq(projectCollaborators.inviteeUserId, req.dbUser!.id),
                ilike(projectCollaborators.inviteeEmail, req.dbUser!.email),
              ),
            ),
          );
        const authorizedProjectIds = Array.from(
          new Set([
            ...ownedProjects.map((p) => p.id),
            ...collabProjects.map((c) => c.projectId),
          ]),
        );

        const scopeCondition =
          authorizedProjectIds.length > 0
            ? or(
                eq(internshipApplications.assignedMentorId, req.dbUser!.id),
                inArray(internshipApplications.projectId, authorizedProjectIds),
              )
            : eq(internshipApplications.assignedMentorId, req.dbUser!.id);

        rows = await db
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
          .where(scopeCondition)
          .orderBy(desc(internshipApplications.createdAt));
      }

      const mentorIds = Array.from(
        new Set(
          rows
            .map((r) => r.application.assignedMentorId)
            .filter((id): id is number => typeof id === 'number'),
        ),
      );
      const mentorMap = new Map<number, string>();
      if (mentorIds.length > 0) {
        const mentorRows = await db
          .select({ id: users.id, fullName: users.fullName })
          .from(users)
          .where(inArray(users.id, mentorIds));
        for (const m of mentorRows) mentorMap.set(m.id, m.fullName);
      }

      res.json({
        applications: rows.map((r) => ({
          ...r.application,
          assignedMentorName: r.application.assignedMentorId
            ? mentorMap.get(r.application.assignedMentorId) ?? null
            : null,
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
      console.error('Failed to load applications:', error);
      res.status(500).json({ error: 'Unable to load applications.' });
    }
  },
);

const applicationPatchSchema = z.object({
  status: z.enum(INTERNSHIP_APPLICATION_STATES),
  reviewerNote: z.string().trim().max(1000).nullable().optional(),
});

app.patch(
  '/api/applications/:id',
  requireAuth,
  requireRoles(['researcher', 'admin']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid application identifier.' });
        return;
      }
      const parsed = applicationPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid status update.' });
        return;
      }

      const [existing] = await db
        .select()
        .from(internshipApplications)
        .where(eq(internshipApplications.id, id))
        .limit(1);

      if (!existing) {
        res.status(404).json({ error: 'Application not found.' });
        return;
      }

      const isAdmin = req.dbUser!.role === 'admin';
      if (!isAdmin) {
        let authorized = existing.assignedMentorId === req.dbUser!.id;
        if (!authorized && existing.projectId) {
          const [proj] = await db
            .select({ leadResearcherId: researchProjects.leadResearcherId })
            .from(researchProjects)
            .where(eq(researchProjects.id, existing.projectId))
            .limit(1);
          authorized = Boolean(proj && proj.leadResearcherId === req.dbUser!.id);
        }
        if (!authorized) {
          res.status(403).json({
            error: 'Forbidden: You may only review applications associated with your own research projects.',
          });
          return;
        }
        if (parsed.data.status === 'Enrolled') {
          res.status(403).json({
            error:
              'Final enrollment requires platform administrator approval. Recommend Acceptance or Enrollment Pending instead.',
          });
          return;
        }
      }

      if (!isValidApplicationTransition(existing.status, parsed.data.status)) {
        res.status(409).json({
          error: `Invalid application state transition from '${existing.status}' to '${parsed.data.status}'.`,
        });
        return;
      }

      const updated = await db.transaction(async (tx) => {
        // Atomic seat reservation when enrolling into a project
        if (
          parsed.data.status === 'Enrolled' &&
          existing.status !== 'Enrolled' &&
          existing.projectId
        ) {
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
            throw new Error('PROJECT_SEAT_CAPACITY_EXCEEDED');
          }
        }

        // Release seat if moving off Enrolled
        if (
          existing.status === 'Enrolled' &&
          parsed.data.status !== 'Enrolled' &&
          existing.projectId
        ) {
          await tx
            .update(researchProjects)
            .set({
              filledSeats: sql`GREATEST(0, ${researchProjects.filledSeats} - 1)`,
              updatedAt: new Date(),
            })
            .where(eq(researchProjects.id, existing.projectId));
        }

        const [row] = await tx
          .update(internshipApplications)
          .set({
            status: parsed.data.status,
            reviewerNote: parsed.data.reviewerNote ?? existing.reviewerNote,
            enrolledAt:
              parsed.data.status === 'Enrolled' && !existing.enrolledAt
                ? new Date()
                : existing.enrolledAt,
          })
          .where(eq(internshipApplications.id, id))
          .returning();
        return row;
      });

      res.json({
        application: {
          ...updated,
          createdAt: updated.createdAt.toISOString(),
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'PROJECT_SEAT_CAPACITY_EXCEEDED') {
        res.status(409).json({
          error: 'Seat capacity reached: this research project has no available seats left.',
        });
        return;
      }
      console.error('Failed to update application:', error);
      res.status(500).json({ error: 'Unable to update application status.' });
    }
  },
);

const publicationSchema = z.object({
  entryType: z.enum(['Publication', 'Book', 'Library Brief']),
  title: z.string().trim().min(5).max(200),
  domain: z.enum(RESEARCH_DOMAINS),
  summary: z.string().trim().min(15).max(2000),
  stage: z.enum(RESEARCH_STAGES),
  contributorLabel: z.string().trim().min(2).max(160),
  targetRelease: z.string().trim().max(80).nullable().optional(),
  isDraft: z.boolean().optional(),
  isVerified: z.boolean().optional(),
});

app.post(
  '/api/publications',
  requireAuth,
  requireRoles(['researcher', 'admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = publicationSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid publication or book entry.' });
        return;
      }
      const d = parsed.data;
      const [created] = await db
        .insert(publicationsAndBooks)
        .values({
          entryType: d.entryType,
          title: d.title,
          domain: d.domain,
          summary: d.summary,
          stage: d.stage,
          contributorLabel: d.contributorLabel,
          targetRelease: d.targetRelease ?? null,
          isDraft: d.isDraft ?? true,
          isVerified: req.dbUser!.role === 'admin' ? Boolean(d.isVerified) : false,
        })
        .returning();

      res.status(201).json({
        item: {
          ...created,
          createdAt: created.createdAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('Failed to save editorial record:', error);
      res.status(500).json({ error: 'Unable to create publication or book record.' });
    }
  },
);

const discussionSchema = z.object({
  title: z.string().trim().min(5).max(200),
  domain: z.enum(RESEARCH_DOMAINS),
  topicSummary: z.string().trim().min(15).max(1200),
  scheduledAt: z.string().trim().min(3).max(100),
  format: z.string().trim().min(2).max(80),
  hostLabel: z.string().trim().min(2).max(140),
  isDraft: z.boolean().optional(),
  registrationOpen: z.boolean().optional(),
});

app.post(
  '/api/discussions',
  requireAuth,
  requireRoles(['researcher', 'admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = discussionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid discussion session details.' });
        return;
      }
      const d = parsed.data;
      const [created] = await db
        .insert(liveDiscussions)
        .values({
          title: d.title,
          domain: d.domain,
          topicSummary: d.topicSummary,
          scheduledAt: d.scheduledAt,
          format: d.format,
          hostLabel: d.hostLabel,
          isDraft: d.isDraft ?? true,
          registrationOpen: d.registrationOpen ?? true,
        })
        .returning();

      res.status(201).json({
        discussion: {
          ...created,
          createdAt: created.createdAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('Failed to create discussion:', error);
      res.status(500).json({ error: 'Unable to schedule live discussion.' });
    }
  },
);

// ---------- ADMINISTRATOR ROUTES ----------

app.get(
  '/api/admin/analytics',
  requireAuth,
  requireRoles(['admin']),
  async (_req: AuthRequest, res) => {
    try {
      await ensureDraftSeedData();
      const allProjects = await db.select().from(researchProjects);
      const allUsers = await db.select().from(users);
      const allApps = await db.select().from(internshipApplications);
      const allCreds = await db.select().from(credentials);

      const byDomainMap = new Map<string, number>();
      for (const domain of RESEARCH_DOMAINS) byDomainMap.set(domain, 0);
      for (const p of allProjects) {
        byDomainMap.set(p.domain, (byDomainMap.get(p.domain) ?? 0) + 1);
      }

      const byStageMap = new Map<string, number>();
      for (const stage of RESEARCH_STAGES) byStageMap.set(stage, 0);
      for (const p of allProjects) {
        byStageMap.set(p.stage, (byStageMap.get(p.stage) ?? 0) + 1);
      }

      res.json({
        analytics: {
          totalProjects: allProjects.length,
          draftProjects: allProjects.filter((p) => p.isDraft).length,
          publishedProjects: allProjects.filter((p) => !p.isDraft).length,
          openInternships: allProjects.filter(
            (p) => p.applicationStatus === 'Open' || p.applicationStatus === 'Closing Soon',
          ).length,
          totalApplications: allApps.length,
          verifiedResearchers: allUsers.filter((u) => u.isVerifiedResearcher).length,
          consentedInterns: allUsers.filter((u) => u.publicInternConsent).length,
          verifiedCredentials: allCreds.filter((c) => c.status === 'Verified').length,
          byDomain: Array.from(byDomainMap.entries()).map(([domain, count]) => ({
            domain,
            count,
          })),
          byStage: Array.from(byStageMap.entries()).map(([stage, count]) => ({
            stage,
            count,
          })),
        },
      });
    } catch (error) {
      console.error('Failed to load admin analytics:', error);
      res.status(500).json({ error: 'Unable to compute platform metrics.' });
    }
  },
);

app.get(
  '/api/admin/users',
  requireAuth,
  requireRoles(['admin']),
  async (_req: AuthRequest, res) => {
    try {
      const rows = await db.select().from(users).orderBy(desc(users.createdAt));
      res.json({ users: rows.map(serializeUser) });
    } catch (error) {
      console.error('Failed to list users:', error);
      res.status(500).json({ error: 'Unable to load user directory.' });
    }
  },
);

const adminUserPatchSchema = z.object({
  role: z.enum(['intern', 'researcher']).optional(),
  isVerifiedResearcher: z.boolean().optional(),
  internDistinction: z.string().trim().max(140).nullable().optional(),
  hallNominationStatus: z
    .enum(['None', 'Requested', 'Nominated', 'Approved'])
    .optional(),
  hallPhotoUrl: optionalUrlField,
  hallAchievementSummary: z.string().trim().max(1200).nullable().optional(),
  accountStatus: z.enum(['Active', 'Restricted', 'Suspended']).optional(),
  restrictionReason: z.string().trim().max(500).nullable().optional(),
});

app.patch(
  '/api/admin/users/:id',
  requireAuth,
  requireRoles(['admin']),
  requireFreshAdminReauth,
  async (req: AuthRequest, res) => {
    const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid user identifier.' });
        return;
      }

      // Reject any attempt to escalate a user to admin via API
      if (req.body?.role === 'admin') {
        res.status(403).json({
          error:
            'Single-administrator policy violation: promoting additional administrator accounts is strictly prohibited.',
        });
        return;
      }

      const parsed = adminUserPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid role, status, or verification update.' });
        return;
      }

      const [existing] = await db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);

      if (!existing) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      if (
        existing.role === 'admin' &&
        (parsed.data.role || parsed.data.accountStatus === 'Suspended')
      ) {
        res.status(403).json({
          error:
            'Cannot demote or suspend the sole authorized platform administrator.',
        });
        return;
      }

      // Permanent Role Immutability Invariant: never change role once locked
      if (
        parsed.data.role &&
        parsed.data.role !== existing.role &&
        existing.roleLockedAt !== null
      ) {
        res.status(403).json({
          error: `Role immutability policy: account #${id} is permanently locked as '${existing.role}' and cannot be converted to '${parsed.data.role}'.`,
        });
        return;
      }

      // Hall of Excellence Consent Invariant
      if (
        parsed.data.hallNominationStatus === 'Approved' &&
        !existing.publicInternConsent
      ) {
        res.status(400).json({
          error:
            'Consent required: intern must explicitly enable public showcase consent before Hall of Excellence publication.',
        });
        return;
      }

      const [updated] = await db
        .update(users)
        .set(parsed.data)
        .where(eq(users.id, id))
        .returning();

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'ADMIN_USER_GOVERNANCE_UPDATED',
        targetType: 'user',
        targetId: String(id),
        severity: parsed.data.accountStatus && parsed.data.accountStatus !== 'Active' ? 'critical' : 'warning',
        ipAddress: ip,
        metadata: parsed.data,
      });

      res.json({ user: serializeUser(updated) });
    } catch (error) {
      console.error('Failed to update user governance record:', error);
      res.status(500).json({ error: 'Unable to update user record.' });
    }
  },
);

app.get(
  '/api/admin/credentials',
  requireAuth,
  requireRoles(['admin']),
  async (_req: AuthRequest, res) => {
    try {
      const rows = await db
        .select()
        .from(credentials)
        .orderBy(desc(credentials.issuedAt));
      res.json({
        credentials: rows.map((c) => ({
          id: c.id,
          userId: c.userId,
          verificationCode: c.verificationCode,
          holderName: c.holderName,
          credentialType: c.credentialType,
          documentCategory: c.documentCategory,
          projectTitle: c.projectTitle,
          domain: c.domain,
          issuedAt: c.issuedAt.toISOString(),
          expiresAt: c.expiresAt?.toISOString() ?? null,
          revokedAt: c.revokedAt?.toISOString() ?? null,
          revocationReason: c.revocationReason,
          auditHistory: (() => {
            try {
              return c.auditHistoryJson ? JSON.parse(c.auditHistoryJson) : [];
            } catch {
              return [];
            }
          })(),
          status:
            c.status === 'Verified' && c.expiresAt && c.expiresAt < new Date()
              ? 'Expired'
              : c.status,
          notes: c.notes,
        })),
      });
    } catch (error) {
      console.error('Failed to load credentials:', error);
      res.status(500).json({ error: 'Unable to load credentials registry.' });
    }
  },
);

const credentialCreateSchema = z.object({
  userId: z.number().int().positive().nullable().optional(),
  holderName: z.string().trim().min(2).max(120),
  credentialType: z.string().trim().min(3).max(120),
  documentCategory: z.enum(CREDENTIAL_DOCUMENT_TYPES).optional(),
  projectTitle: z.string().trim().min(3).max(200),
  domain: z.enum(RESEARCH_DOMAINS),
  expiresAt: z.string().trim().max(40).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

app.post(
  '/api/admin/credentials',
  requireAuth,
  requireRoles(['admin']),
  async (req: AuthRequest, res) => {
    const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
    try {
      const parsed = credentialCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please complete all credential fields.' });
        return;
      }
      const d = parsed.data;
      const parsedExpiry =
        d.expiresAt && d.expiresAt.length > 0 ? new Date(d.expiresAt) : null;
      const validExpiry =
        parsedExpiry && !Number.isNaN(parsedExpiry.getTime()) ? parsedExpiry : null;

      const initialHistory = [
        {
          timestamp: new Date().toISOString(),
          action: 'Issued',
          actorEmail: req.dbUser!.email,
          reason: d.notes ?? 'Authorized credential issuance',
        },
      ];

      const docCategory = d.documentCategory ?? 'Completion Certificate';
      if (d.userId) {
        const dup = await db
          .select({ id: credentials.id, verificationCode: credentials.verificationCode })
          .from(credentials)
          .where(
            and(
              eq(credentials.userId, d.userId),
              eq(credentials.documentCategory, docCategory),
              eq(credentials.projectTitle, d.projectTitle),
              eq(credentials.status, 'Verified'),
            ),
          )
          .limit(1);
        if (dup.length > 0) {
          res.status(409).json({
            error: `An active verified '${docCategory}' credential (${dup[0].verificationCode}) already exists for this recipient and project. Revoke the prior record before re-issuing.`,
          });
          return;
        }
      }

      const [created] = await db
        .insert(credentials)
        .values({
          userId: d.userId ?? null,
          verificationCode: generateVerificationCode(),
          holderName: d.holderName,
          credentialType: d.credentialType,
          documentCategory: docCategory,
          projectTitle: d.projectTitle,
          domain: d.domain,
          status: 'Verified',
          expiresAt: validExpiry,
          auditHistoryJson: JSON.stringify(initialHistory),
          notes: d.notes ?? null,
          issuedByUserId: req.dbUser!.id,
        })
        .returning();

      if (created.userId) {
        await createPortalNotification({
          userId: created.userId,
          category: 'Credential Issued',
          title: `${created.documentCategory} Issued`,
          message: `Authorized credential (${created.verificationCode}) is now available in your Certificates tab with QR verification.`,
          linkTab: 'certificates',
        });
      }

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action: 'CREDENTIAL_ISSUED',
        targetType: 'credential',
        targetId: created.verificationCode,
        severity: 'info',
        ipAddress: ip,
        metadata: { holderName: created.holderName, category: created.documentCategory },
      });

      res.status(201).json({
        credential: {
          id: created.id,
          userId: created.userId,
          verificationCode: created.verificationCode,
          holderName: created.holderName,
          credentialType: created.credentialType,
          documentCategory: created.documentCategory,
          projectTitle: created.projectTitle,
          domain: created.domain,
          issuedAt: created.issuedAt.toISOString(),
          expiresAt: created.expiresAt?.toISOString() ?? null,
          revokedAt: created.revokedAt?.toISOString() ?? null,
          revocationReason: created.revocationReason,
          auditHistory: initialHistory,
          status: created.status,
          notes: created.notes,
        },
      });
    } catch (error) {
      console.error('Failed to issue credential:', error);
      res.status(500).json({ error: 'Unable to issue verifiable credential.' });
    }
  },
);

app.patch(
  '/api/admin/credentials/:id',
  requireAuth,
  requireRoles(['admin']),
  requireFreshAdminReauth,
  async (req: AuthRequest, res) => {
    const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid credential ID.' });
        return;
      }

      const [existing] = await db
        .select()
        .from(credentials)
        .where(eq(credentials.id, id))
        .limit(1);

      if (!existing) {
        res.status(404).json({ error: 'Credential not found.' });
        return;
      }

      const status = req.body?.status === 'Revoked' ? 'Revoked' : 'Verified';
      const revocationReason =
        typeof req.body?.revocationReason === 'string'
          ? req.body.revocationReason.trim().slice(0, 500)
          : null;

      let history: Array<Record<string, unknown>> = [];
      try {
        if (existing.auditHistoryJson) {
          history = JSON.parse(existing.auditHistoryJson);
        }
      } catch {
        history = [];
      }
      history.push({
        timestamp: new Date().toISOString(),
        action: status === 'Revoked' ? 'Revoked' : 'Reinstated',
        actorEmail: req.dbUser!.email,
        reason:
          revocationReason ||
          (status === 'Revoked'
            ? 'Revoked by administrator'
            : 'Reinstated to Verified'),
      });

      const [updated] = await db
        .update(credentials)
        .set({
          status,
          revokedAt: status === 'Revoked' ? new Date() : null,
          revocationReason: status === 'Revoked' ? revocationReason : null,
          auditHistoryJson: JSON.stringify(history),
        })
        .where(eq(credentials.id, id))
        .returning();

      await appendAuditLog({
        actorUserId: req.dbUser!.id,
        actorEmail: req.dbUser!.email,
        actorRole: 'admin',
        action:
          status === 'Revoked' ? 'CREDENTIAL_REVOKED' : 'CREDENTIAL_REINSTATED',
        targetType: 'credential',
        targetId: updated.verificationCode,
        severity: status === 'Revoked' ? 'critical' : 'warning',
        ipAddress: ip,
        metadata: { revocationReason },
      });

      res.json({
        credential: {
          id: updated.id,
          userId: updated.userId,
          verificationCode: updated.verificationCode,
          holderName: updated.holderName,
          credentialType: updated.credentialType,
          documentCategory: updated.documentCategory,
          projectTitle: updated.projectTitle,
          domain: updated.domain,
          issuedAt: updated.issuedAt.toISOString(),
          expiresAt: updated.expiresAt?.toISOString() ?? null,
          revokedAt: updated.revokedAt?.toISOString() ?? null,
          revocationReason: updated.revocationReason,
          auditHistory: history,
          status: updated.status,
          notes: updated.notes,
        },
      });
    } catch (error) {
      console.error('Failed to update credential status:', error);
      res.status(500).json({ error: 'Unable to update credential status.' });
    }
  },
);

app.get(
  '/api/admin/inquiries',
  requireAuth,
  requireRoles(['admin']),
  async (_req: AuthRequest, res) => {
    try {
      const rows = await db
        .select()
        .from(contactInquiries)
        .orderBy(desc(contactInquiries.createdAt));
      res.json({
        inquiries: rows.map((r) => ({
          ...r,
          createdAt: r.createdAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('Failed to load inquiries:', error);
      res.status(500).json({ error: 'Unable to load contact inquiries.' });
    }
  },
);

app.patch(
  '/api/admin/inquiries/:id',
  requireAuth,
  requireRoles(['admin']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const status =
        req.body?.status === 'Reviewed' || req.body?.status === 'Archived'
          ? req.body.status
          : 'New';
      const [updated] = await db
        .update(contactInquiries)
        .set({ status })
        .where(eq(contactInquiries.id, id))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }
      res.json({
        inquiry: { ...updated, createdAt: updated.createdAt.toISOString() },
      });
    } catch (error) {
      console.error('Failed to update inquiry:', error);
      res.status(500).json({ error: 'Unable to update inquiry status.' });
    }
  },
);

// Mount Dedicated Staff MFA Auth & Single-Admin Provisioning routes
registerStaffAuthRoutes(app);

// Mount Central Admin Command Centre, Governance, Privacy & Protected File Storage routes
registerAdminCommandRoutes(app);

// Mount Internship Enrollment & Intern Portal routes
registerInternshipAndPortalRoutes(app);

// Mount Researcher Portal & Governance routes
registerResearcherRoutes(app);

// Mount Research Intelligence (Gemini), Knowledge Graph, Permanent Role Lock, Integrity, Automation & Billing routes
registerIntelligenceAndPlatformRoutes(app);

// SEO: Dynamic robots.txt (disallows private portals & staff login from search indexing)
app.get('/robots.txt', (_req, res) => {
  const baseUrl = (process.env.APP_URL || '').replace(/\/$/, '');
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /portal/',
    'Disallow: /staff-login',
    'Disallow: /staff/login',
    'Disallow: /api/',
    baseUrl ? `Sitemap: ${baseUrl}/sitemap.xml` : '',
  ].filter(Boolean);
  res.type('text/plain').send(lines.join('\n') + '\n');
});

// SEO: Dynamic sitemap.xml covering all public Eerevna Labs discovery pages
app.get('/sitemap.xml', (req, res) => {
  const baseUrl =
    process.env.APP_URL?.replace(/\/$/, '') ||
    `${req.protocol}://${req.get('host')}`;
  const publicPaths = [
    '/',
    '/explore',
    '/internships',
    '/library',
    '/publications',
    '/books',
    '/researchers',
    '/hall-of-excellence',
    '/about',
    '/contact',
    '/verify',
  ];
  const today = new Date().toISOString().slice(0, 10);
  const urls = publicPaths
    .map(
      (p) =>
        `  <url>\n    <loc>${baseUrl}${p}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n  </url>`,
    )
    .join('\n');
  res
    .type('application/xml')
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    );
});

// Health & live PostgreSQL connectivity probe
app.get('/api/health', async (_req, res) => {
  const { isDatabaseConfigured } = await import('./src/db/index.ts');
  const dbConfigured = isDatabaseConfigured();
  if (!dbConfigured) {
    res.json({
      ok: true,
      api: 'live',
      database: 'not_configured',
      message:
        'Backend API is live on Vercel. Connect DATABASE_URL (Neon/Postgres) to activate persistent storage.',
    });
    return;
  }
  try {
    await db.execute(sql`SELECT 1`);
    res.json({
      ok: true,
      api: 'live',
      database: 'connected',
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      api: 'live',
      database: 'error',
      error: err instanceof Error ? err.message : 'Database connection failed',
    });
  }
});

// ---------- VITE / STATIC FRONTEND MOUNT ----------

async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env['PORT'] || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Eerevna Labs server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env['VERCEL']) {
  startServer().catch((err) => {
    console.error('Failed to start Eerevna Labs server:', err);
    process.exit(1);
  });
}

export { app };
export default app;
