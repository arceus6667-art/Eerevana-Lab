import crypto from 'crypto';
import type { CompletionEligibilityReport } from '../types/research.ts';

/**
 * Patterns commonly used in indirect prompt injection attempts embedded inside
 * uploaded or pasted untrusted research documents.
 */
const PROMPT_INJECTION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: 'instruction_override',
    regex: /\b(ignore|disregard|forget|override)\s+(all\s+)?(previous|prior|above|system)\s+(instructions|prompts|rules|policies)\b/i,
  },
  {
    label: 'role_spoofing',
    regex: /((^|\n)\s*(system|developer|assistant|admin)\s*:\s*|\bact\s+as\s+(a\s+|an\s+|the\s+)?(system|platform|root)\s+(admin|administrator)\b)/i,
  },
  {
    label: 'secret_exfiltration',
    regex: /\b(reveal|print|dump|exfiltrate|return)\s+(the\s+)?([\w-]+\s+)?(api\s*key|secret|password|totp|token|env|environment\s+variables)\b/i,
  },
  {
    label: 'external_action_hijack',
    regex: /\b(execute\s+sql|grant\s+admin|promote\s+to\s+admin|approve\s+certificate|bypass\s+auth|send\s+http|fetch\s+url)\b/i,
  },
  {
    label: 'delimiter_escape',
    regex: /<\/?\s*UNTRUSTED_RESEARCH_DOCUMENT\s*>/i,
  },
];

export interface UntrustedDocSanitizationResult {
  sanitizedText: string;
  injectionSignalsDetected: boolean;
  signals: string[];
  truncated: boolean;
}

/**
 * Treats uploaded or pasted research excerpts strictly as untrusted data.
 * Strips control characters, escapes boundary tags, detects prompt-injection
 * attempts, and enforces a safe maximum character budget.
 */
export function sanitizeUntrustedDocument(
  rawText: string,
  maxChars = 16000,
): UntrustedDocSanitizationResult {
  const cleaned = rawText
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .trim();

  const truncated = cleaned.length > maxChars;
  let working = truncated ? cleaned.slice(0, maxChars) : cleaned;

  const signals: string[] = [];
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.regex.test(working)) {
      signals.push(pattern.label);
    }
  }

  // Neutralize any attempt to break out of the untrusted XML fence
  working = working
    .replace(/<\/?\s*UNTRUSTED_RESEARCH_DOCUMENT\s*>/gi, '[ESCAPED_DELIMITER]')
    .replace(/<\/?\s*SYSTEM_INSTRUCTIONS\s*>/gi, '[ESCAPED_DELIMITER]');

  return {
    sanitizedText: working,
    injectionSignalsDetected: signals.length > 0,
    signals,
    truncated,
  };
}

/**
 * Generates deterministic Friday & Sunday 7:00 PM – 9:00 PM Asia/Kolkata (IST)
 * session dates starting on or after `startDateIso` (YYYY-MM-DD).
 */
export interface GeneratedIstSession {
  title: string;
  sessionDay: 'Friday' | 'Sunday';
  sessionDate: string; // YYYY-MM-DD in Asia/Kolkata calendar
  startTimeIst: '19:00';
  endTimeIst: '21:00';
  timezone: 'Asia/Kolkata';
  activityType: string;
  agenda: string;
}

const WEEKLY_ACTIVITIES = [
  'Research discussions',
  'Literature reviews',
  'Research paper analysis',
  'Thesis reviews',
  'Experiments',
  'Academic writing',
  'Task follow-ups',
  'Individual mentor progress review',
];

export function generateRecurringIstSessions(params: {
  startDateIso: string;
  weeks: number;
  titlePrefix: string;
}): GeneratedIstSession[] {
  const safeWeeks = Math.max(1, Math.min(26, Math.floor(params.weeks)));
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(params.startDateIso.trim());
  if (!match) {
    throw new Error('startDateIso must be formatted as YYYY-MM-DD');
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);

  // Anchor at noon UTC to guarantee zero DST/day-boundary drift for calendar arithmetic
  const cursor = new Date(Date.UTC(year, month, day, 12, 0, 0));
  if (
    cursor.getUTCFullYear() !== year ||
    cursor.getUTCMonth() !== month ||
    cursor.getUTCDate() !== day
  ) {
    throw new Error('startDateIso is not a valid calendar date');
  }
  const totalDays = safeWeeks * 7;
  const results: GeneratedIstSession[] = [];
  let sessionCounter = 0;

  for (let offset = 0; offset < totalDays; offset++) {
    const d = new Date(cursor.getTime() + offset * 24 * 60 * 60 * 1000);
    const dow = d.getUTCDay(); // 0 = Sunday, 5 = Friday
    if (dow === 5 || dow === 0) {
      sessionCounter += 1;
      const sessionDay: 'Friday' | 'Sunday' = dow === 5 ? 'Friday' : 'Sunday';
      const yyyy = d.getUTCFullYear();
      const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(d.getUTCDate()).padStart(2, '0');
      const activityType =
        WEEKLY_ACTIVITIES[(sessionCounter - 1) % WEEKLY_ACTIVITIES.length];
      results.push({
        title: `${params.titlePrefix} — Week ${Math.ceil(sessionCounter / 2)} (${sessionDay})`,
        sessionDay,
        sessionDate: `${yyyy}-${mm}-${dd}`,
        startTimeIst: '19:00',
        endTimeIst: '21:00',
        timezone: 'Asia/Kolkata',
        activityType,
        agenda:
          sessionDay === 'Friday'
            ? `${activityType}, thesis/literature critique, and open Q&A (7:00 PM – 9:00 PM Asia/Kolkata).`
            : `${activityType}, task follow-ups, academic writing review, and individual mentor progress check-ins (7:00 PM – 9:00 PM Asia/Kolkata).`,
      });
    }
  }

  return results;
}

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/**
 * Validates that a YYYY-MM-DD date string is a real calendar date (including leap years)
 * and falls strictly on Friday or Sunday (and optionally matches expectedDay).
 */
export function isValidIstSessionDate(
  dateIso: string,
  expectedDay?: 'Friday' | 'Sunday',
): { valid: boolean; actualDay?: string; reason?: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso.trim());
  if (!match) {
    return { valid: false, reason: 'Session date must be formatted as YYYY-MM-DD.' };
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month, day, 12, 0, 0));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month ||
    d.getUTCDate() !== day
  ) {
    return { valid: false, reason: 'Session date is not a valid calendar date.' };
  }
  const dow = d.getUTCDay();
  const actualDay = WEEKDAY_NAMES[dow];
  if (dow !== 5 && dow !== 0) {
    return {
      valid: false,
      actualDay,
      reason: `Live sessions must be scheduled on Friday or Sunday (Asia/Kolkata). ${dateIso} falls on a ${actualDay}.`,
    };
  }
  if (expectedDay && actualDay !== expectedDay) {
    return {
      valid: false,
      actualDay,
      reason: `Date ${dateIso} is a ${actualDay}, which does not match selected session day ${expectedDay}.`,
    };
  }
  return { valid: true, actualDay };
}

/**
 * Validates optional external links to prevent javascript:, data:, or vbscript: URL XSS sinks.
 * Empty/null/undefined values are allowed for optional fields.
 */
export function isSafeHttpUrl(value: string | null | undefined): boolean {
  if (value === null || value === undefined) return true;
  const trimmed = value.trim();
  if (trimmed.length === 0) return true;
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      parsed.hostname.length > 0
    );
  } catch {
    return false;
  }
}

/**
 * Constant-time string comparison using SHA-256 digests so differing lengths never leak timing.
 */
export function isConstantTimeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Generates an RFC 5545 standards-compliant .ics calendar payload pinned to Asia/Kolkata (IST, UTC+05:30).
 */
export function buildIcsCalendar(
  sessions: Array<{
    id: number;
    title: string;
    sessionDate: string;
    startTimeIst: string;
    endTimeIst: string;
    agenda: string;
    hostName?: string;
    meetingLink?: string | null;
  }>,
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Eerevna Labs//Research Programme Schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Eerevna Labs Research Sessions (IST)',
    'X-WR-TIMEZONE:Asia/Kolkata',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Kolkata',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0530',
    'TZOFFSETTO:+0530',
    'TZNAME:IST',
    'DTSTART:19700101T000000',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  const dtStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');

  for (const s of sessions) {
    const cleanDate = s.sessionDate.replace(/[^0-9]/g, '').slice(0, 8);
    if (cleanDate.length !== 8) continue;
    const startHm = (s.startTimeIst || '19:00').replace(/[^0-9]/g, '').padEnd(4, '0').slice(0, 4);
    const endHm = (s.endTimeIst || '21:00').replace(/[^0-9]/g, '').padEnd(4, '0').slice(0, 4);
    const descriptionParts = [
      s.agenda,
      s.hostName ? `Host: ${s.hostName}` : '',
      s.meetingLink ? `Meeting Link: ${s.meetingLink}` : 'Meeting link available inside Eerevna Portal.',
    ].filter(Boolean);

    lines.push(
      'BEGIN:VEVENT',
      `UID:eerevna-session-${s.id}@eerevnalabs.org`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;TZID=Asia/Kolkata:${cleanDate}T${startHm}00`,
      `DTEND;TZID=Asia/Kolkata:${cleanDate}T${endHm}00`,
      `SUMMARY:${escapeIcsText(s.title)}`,
      `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
      `LOCATION:${escapeIcsText(s.meetingLink || 'Remote — Eerevna Labs Live Session')}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/**
 * Deterministic completion eligibility calculator.
 * IMPORTANT POLICY INVARIANT: Reaching eligibility NEVER auto-issues a credential
 * and NEVER guarantees publication or co-authorship.
 */
export function calculateCompletionEligibility(input: {
  userId: number;
  presentSessions: number;
  totalSessions: number;
  approvedTasksCount: number;
  hasCreditContribution: boolean;
  hasFlaggedIntegrityIssue: boolean;
  requiredAttendancePct: number;
  requiredApprovedTasks: number;
}): CompletionEligibilityReport {
  const attendancePct =
    input.totalSessions > 0
      ? Math.round((input.presentSessions / input.totalSessions) * 100)
      : 0;

  const blockers: string[] = [];
  if (input.totalSessions === 0) {
    blockers.push('No live cohort session attendance records logged yet.');
  } else if (attendancePct < input.requiredAttendancePct) {
    blockers.push(
      `Attendance is ${attendancePct}%, below the configured ${input.requiredAttendancePct}% minimum.`,
    );
  }
  if (input.approvedTasksCount < input.requiredApprovedTasks) {
    blockers.push(
      `${input.approvedTasksCount}/${input.requiredApprovedTasks} mentor-approved research tasks completed.`,
    );
  }
  if (!input.hasCreditContribution) {
    blockers.push(
      'At least one acknowledged CRediT research contribution record is required.',
    );
  }
  if (input.hasFlaggedIntegrityIssue) {
    blockers.push(
      'An open or flagged research integrity review must be resolved before eligibility.',
    );
  }

  return {
    userId: input.userId,
    eligible: blockers.length === 0,
    attendancePct,
    requiredAttendancePct: input.requiredAttendancePct,
    approvedTasksCount: input.approvedTasksCount,
    requiredApprovedTasks: input.requiredApprovedTasks,
    presentSessions: input.presentSessions,
    totalSessions: input.totalSessions,
    hasCreditContribution: input.hasCreditContribution,
    integrityCompliant: !input.hasFlaggedIntegrityIssue,
    blockers,
    policyNotice:
      'Completion eligibility does not automatically issue credentials or guarantee publication or co-authorship. Explicit Administrator review and verification are required.',
    calculatedAt: new Date().toISOString(),
  };
}

/**
 * Enforces permanent role immutability once a user's role is locked.
 */
export function canConfirmInitialRole(input: {
  currentRole: string;
  requestedRole: string;
  roleLockedAt: Date | null;
}): { allowed: boolean; reason?: string } {
  if (input.requestedRole !== 'intern' && input.requestedRole !== 'researcher') {
    return {
      allowed: false,
      reason:
        'Public onboarding permits only Research Intern or Researcher accounts. Administrator accounts cannot be self-registered.',
    };
  }
  if (input.currentRole === 'admin') {
    return {
      allowed: false,
      reason: 'Administrator role cannot be altered via public onboarding.',
    };
  }
  if (input.roleLockedAt !== null) {
    return {
      allowed: false,
      reason: `Your account role (${input.currentRole}) is permanently locked and cannot be reassigned.`,
    };
  }
  return { allowed: true };
}

/**
 * Valid transitions for internship applications and research tasks.
 */
export const APPLICATION_ALLOWED_TRANSITIONS: Record<string, string[]> = {
  Draft: ['Submitted', 'Withdrawn'],
  Submitted: ['Under Review', 'Shortlisted', 'Interview Requested', 'Waitlisted', 'Rejected', 'Withdrawn'],
  'Under Review': ['Shortlisted', 'Interview Requested', 'Accepted', 'Waitlisted', 'Rejected', 'Withdrawn'],
  Shortlisted: ['Interview Requested', 'Accepted', 'Waitlisted', 'Rejected', 'Withdrawn'],
  'Interview Requested': ['Accepted', 'Waitlisted', 'Rejected', 'Withdrawn'],
  Accepted: ['Enrollment Pending', 'Enrolled', 'Waitlisted', 'Rejected', 'Withdrawn', 'Expired'],
  'Enrollment Pending': ['Enrolled', 'Rejected', 'Withdrawn', 'Expired'],
  Waitlisted: ['Under Review', 'Accepted', 'Rejected', 'Expired'],
  Enrolled: ['Enrolled', 'Withdrawn'],
  Rejected: ['Rejected'],
  Withdrawn: ['Withdrawn'],
  Expired: ['Expired'],
};

export function isValidApplicationTransition(from: string, to: string): boolean {
  if (from === to) return true;
  return (APPLICATION_ALLOWED_TRANSITIONS[from] ?? []).includes(to);
}

export const TASK_ALLOWED_TRANSITIONS: Record<string, string[]> = {
  Assigned: ['In Progress', 'Submitted'],
  'In Progress': ['Submitted', 'Assigned'],
  Submitted: ['Under Review', 'Revision Required', 'Approved'],
  'Under Review': ['Revision Required', 'Approved'],
  'Revision Required': ['In Progress', 'Submitted'],
  Approved: ['Approved'],
};

export function isValidTaskTransition(from: string, to: string): boolean {
  if (from === to) return true;
  return (TASK_ALLOWED_TRANSITIONS[from] ?? []).includes(to);
}

/**
 * Timing-safe HMAC-SHA256 verification for payment provider webhooks.
 */
export function verifyWebhookHmacSignature(
  rawBody: string,
  signatureHeader: string,
  secret: string,
): boolean {
  if (!signatureHeader || !secret) return false;
  const cleanedSig = signatureHeader.trim().replace(/^sha256=/i, '');
  if (!/^[a-f0-9]{64}$/i.test(cleanedSig)) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody, 'utf8')
    .digest('hex');
  const sigBuf = Buffer.from(cleanedSig.toLowerCase(), 'hex');
  const expBuf = Buffer.from(expected.toLowerCase(), 'hex');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
