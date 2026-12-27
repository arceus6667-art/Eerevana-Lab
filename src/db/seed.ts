import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  internshipCohorts,
  liveDiscussions,
  publicationsAndBooks,
  researchProjects,
} from './schema.ts';

const INITIAL_COHORTS = [
  {
    title: '3-Month Remote Research Internship Track',
    durationMonths: 3,
    mode: 'Remote',
    sessionDays: 'Friday & Sunday',
    sessionTime: '7:00 PM – 9:00 PM Asia/Kolkata',
    cohortStartDate: 'Administrator Configurable',
    cohortEndDate: 'Administrator Configurable',
    feeStructure: 'Administrator Configurable',
    stipendStatus: 'Administrator Configurable',
    isActive: true,
  },
  {
    title: '6-Month Extended Research & Manuscript Track',
    durationMonths: 6,
    mode: 'Remote',
    sessionDays: 'Friday & Sunday',
    sessionTime: '7:00 PM – 9:00 PM Asia/Kolkata',
    cohortStartDate: 'Administrator Configurable',
    cohortEndDate: 'Administrator Configurable',
    feeStructure: 'Administrator Configurable',
    stipendStatus: 'Administrator Configurable',
    isActive: true,
  },
];

const INITIAL_DRAFT_PROJECTS = [
  {
    slug: 'afpi-adaptive-forensic-policy-intelligence',
    title:
      'AFPI: Adaptive Forensic & Policy Intelligence Framework (Founder Project Draft)',
    domain: 'Interdisciplinary',
    abstract:
      'Optional founder research project draft investigating a reproducible multi-modal audit framework that links digital evidence provenance, algorithmic decision logs, and institutional governance policies into verifiable analytical records.',
    stage: 'Literature Review',
    researcherDisplay:
      'Founder Project Draft — Editable in Researcher & Admin Portals',
    internshipDuration: '3 Months / 6 Months',
    eligibility:
      'Graduate researchers or final-year undergraduates in Computer Science, Digital Forensics, AI Governance, or Quantitative Policy with structured documentation skills.',
    capacity: 6,
    filledSeats: 0,
    applicationStatus: 'Open',
    isDraft: true,
    isFounderProject: true,
    methodologyNote:
      'Draft specification covering taxonomy design, reproducible benchmark construction, and formal verification documentation.',
  },
  {
    slug: 'interpretable-scientific-reasoning-models',
    title:
      'Calibrated Uncertainty & Mechanistic Interpretability in Scientific AI Systems',
    domain: 'AI',
    abstract:
      'Editable seed draft exploring rigorous evaluation protocols for measuring epistemic uncertainty, citation faithfulness, and out-of-distribution calibration in domain-specific machine learning models.',
    stage: 'Proposed',
    researcherDisplay: 'Draft — Seeking Verified AI Research Lead',
    internshipDuration: '3 Months / 6 Months',
    eligibility:
      'Strong Python, PyTorch, and statistical inference fundamentals; prior literature synthesis or open-source experimentation preferred.',
    capacity: 5,
    filledSeats: 0,
    applicationStatus: 'Open',
    isDraft: true,
    isFounderProject: false,
    methodologyNote:
      'Planned phases: benchmark curation, calibration metric evaluation, ablation study, and reproducible code release.',
  },
  {
    slug: 'cross-platform-artifact-provenance-forensics',
    title:
      'Tamper-Evident Timeline Reconstruction for Cloud & Mobile Digital Forensics',
    domain: 'Digital Forensics',
    abstract:
      'Editable seed draft examining deterministic artifact extraction, cryptographic log attestation, and chain-of-custody verification methodologies across containerized cloud workloads and mobile file systems.',
    stage: 'Experimentation',
    researcherDisplay: 'Draft — Seeking Verified Digital Forensics Lead',
    internshipDuration: '3 Months / 6 Months',
    eligibility:
      'Background in cybersecurity, operating system internals, digital forensics tooling, or formal log analysis.',
    capacity: 4,
    filledSeats: 0,
    applicationStatus: 'Open',
    isDraft: true,
    isFounderProject: false,
    methodologyNote:
      'Controlled synthetic forensic disk images and reproducible hash-chain validation scripts.',
  },
  {
    slug: 'systemic-liquidity-stress-modeling-finance',
    title:
      'Network Contagion & Macro-Liquidity Stress Testing in Multi-Asset Markets',
    domain: 'Finance',
    abstract:
      'Editable seed draft constructing transparent, open-data econometric and graph-theoretic models to evaluate cross-market volatility transmission and tail-risk resilience under regime shifts.',
    stage: 'Analysis',
    researcherDisplay: 'Draft — Seeking Verified Quantitative Finance Lead',
    internshipDuration: '3 Months / 6 Months',
    eligibility:
      'Quantitative Finance, Economics, Applied Mathematics, or Statistics students comfortable with time-series econometrics and Python/R.',
    capacity: 4,
    filledSeats: 0,
    applicationStatus: 'Open',
    isDraft: true,
    isFounderProject: false,
    methodologyNote:
      'Public macroeconomic datasets only; reproducible backtesting notebooks and sensitivity tables.',
  },
  {
    slug: 'formal-verification-distributed-consensus-cs',
    title:
      'Lightweight Formal Verification for Deterministic Distributed State Machines',
    domain: 'Computer Science',
    abstract:
      'Editable seed draft designing modular specification patterns and automated property-based testing harnesses for fault-tolerant distributed protocols with bounded latency guarantees.',
    stage: 'Literature Review',
    researcherDisplay: 'Draft — Seeking Verified Systems Research Lead',
    internshipDuration: '3 Months / 6 Months',
    eligibility:
      'Computer Science students with coursework or project experience in distributed systems, Rust/Go/TypeScript, or formal methods.',
    capacity: 5,
    filledSeats: 0,
    applicationStatus: 'Open',
    isDraft: true,
    isFounderProject: false,
    methodologyNote:
      'Protocol specification modeling, deterministic simulation testing, and failure-injection telemetry.',
  },
  {
    slug: 'thermal-structural-digital-twins-engineering',
    title:
      'Physics-Informed Surrogate Modeling for Resilient Microgrid & Thermal Systems',
    domain: 'Engineering',
    abstract:
      'Editable seed draft evaluating hybrid finite-element and physics-informed reduced-order models for predictive fault diagnostics in distributed renewable power and thermal assemblies.',
    stage: 'Proposed',
    researcherDisplay: 'Draft — Seeking Verified Engineering Lead',
    internshipDuration: '3 Months / 6 Months',
    eligibility:
      'Electrical, Mechanical, or Systems Engineering candidates familiar with numerical simulation, control theory, or scientific Python.',
    capacity: 4,
    filledSeats: 0,
    applicationStatus: 'Open',
    isDraft: true,
    isFounderProject: false,
    methodologyNote:
      'Open-source numerical benchmarks comparing classical finite-element solvers with constrained surrogate estimators.',
  },
  {
    slug: 'interdisciplinary-reproducible-evidence-atlas',
    title:
      'Open Protocols for Cross-Disciplinary Research Reproducibility & Evidence Graphs',
    domain: 'Interdisciplinary',
    abstract:
      'Editable seed draft defining shared metadata schemas, peer-review checklists, and open methodological briefs that bridge engineering, empirical finance, forensic verification, and computational science.',
    stage: 'Manuscript Preparation',
    researcherDisplay: 'Draft — Seeking Interdisciplinary Editorial Lead',
    internshipDuration: '3 Months / 6 Months',
    eligibility:
      'Open to analytical writers, information scientists, and interdisciplinary students committed to open-science documentation.',
    capacity: 6,
    filledSeats: 0,
    applicationStatus: 'Open',
    isDraft: true,
    isFounderProject: false,
    methodologyNote:
      'Structured literature audit, cross-domain taxonomy harmonization, and collaborative handbook drafting.',
  },
];

const INITIAL_DRAFT_BOOKS_AND_LIBRARY = [
  {
    entryType: 'Book',
    title:
      'Foundations of Verifiable Digital Investigation & Evidence Systems (Draft Outline)',
    domain: 'Digital Forensics',
    summary:
      'Editable monograph development proposal inviting chapter contributors across digital artifact preservation, chain-of-custody modeling, and empirical forensic evaluation.',
    stage: 'Proposed',
    contributorLabel:
      'Book Development Draft — Call for Verified Chapter Authors',
    targetRelease: 'Editorial Development (Unscheduled)',
    isDraft: true,
    isVerified: false,
  },
  {
    entryType: 'Book',
    title:
      'Applied Interdisciplinary Methods in Computational Systems & Quantitative Policy (Draft Outline)',
    domain: 'Interdisciplinary',
    summary:
      'Collaborative academic volume draft bridging AI evaluation, systems engineering, and quantitative financial modeling with open methodological appendices.',
    stage: 'Literature Review',
    contributorLabel: 'Book Development Draft — Call for Editors & Co-Authors',
    targetRelease: 'Editorial Development (Unscheduled)',
    isDraft: true,
    isVerified: false,
  },
  {
    entryType: 'Library Brief',
    title:
      'Eerevna Standard Protocol: Seven-Stage Research Lifecycle & Reproducibility Checklist',
    domain: 'Interdisciplinary',
    summary:
      'Open reference guide defining milestones, artifact expectations, and integrity review checkpoints from initial proposal through peer review and archival completion.',
    stage: 'Completed',
    contributorLabel: 'Eerevna Research Integrity Working Draft',
    targetRelease: 'Living Reference Document',
    isDraft: true,
    isVerified: false,
  },
];

const INITIAL_DRAFT_DISCUSSIONS = [
  {
    title:
      'Open Colloquium: Designing Reproducible Research Benchmarks Across Domains',
    domain: 'Interdisciplinary',
    topicSummary:
      'Draft seminar outline for independent researchers and prospective interns covering methodology preregistration, versioned datasets, and transparent authorship roles.',
    scheduledAt: 'Every Friday & Sunday · 7:00 PM – 9:00 PM Asia/Kolkata',
    format: 'Live Interactive Seminar (Draft)',
    hostLabel: 'Eerevna Editorial Desk — Open for Guest Chairs',
    isDraft: true,
    registrationOpen: true,
  },
  {
    title: 'Working Session: AFPI Architecture & Forensic Evidence Standards',
    domain: 'Digital Forensics',
    topicSummary:
      'Draft roundtable discussing evidence provenance taxonomies, policy traceability, and structured internship onboarding for the AFPI founder project.',
    scheduledAt: 'Schedule Pending Confirmation (Asia/Kolkata)',
    format: 'Project Working Group (Draft)',
    hostLabel: 'Founder Research Track — Editable Draft',
    isDraft: true,
    registrationOpen: true,
  },
];

let seededInProcess = false;

export async function ensureDraftSeedData(): Promise<void> {
  if (seededInProcess) return;
  try {
    const [{ value: cohortCount }] = await db
      .select({ value: count() })
      .from(internshipCohorts);
    if (cohortCount === 0) {
      await db.insert(internshipCohorts).values(INITIAL_COHORTS);
    }

    const [{ value: projectCount }] = await db
      .select({ value: count() })
      .from(researchProjects);
    if (projectCount === 0) {
      await db
        .insert(researchProjects)
        .values(INITIAL_DRAFT_PROJECTS)
        .onConflictDoNothing({ target: researchProjects.slug });
    }

    const [{ value: bookCount }] = await db
      .select({ value: count() })
      .from(publicationsAndBooks);
    if (bookCount === 0) {
      await db
        .insert(publicationsAndBooks)
        .values(INITIAL_DRAFT_BOOKS_AND_LIBRARY);
    }

    const [{ value: discussionCount }] = await db
      .select({ value: count() })
      .from(liveDiscussions);
    if (discussionCount === 0) {
      await db.insert(liveDiscussions).values(INITIAL_DRAFT_DISCUSSIONS);
    }

    seededInProcess = true;
  } catch (error) {
    console.error('Failed to ensure draft seed records:', error);
  }
}
