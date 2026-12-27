# Eerevna Labs — System Architecture

## 1. High-Level Topology

Eerevna Labs runs as a unified full-stack TypeScript application serving both the SPA and REST API over port `3000`:

- **Public Scientific Platform (12+ Routes)**: Home, Explore Research (+ Public Open Science Knowledge Graph), Internships, Research Library, Publications, Books, Verified Researchers, Hall of Excellence, About, Contact, Verify Credentials (with live QR verification), Sign In & Apply (Permanent Role Onboarding), and Dedicated Staff Access (`/staff/login`).
- **Research Intern Portal (`/portal/intern`)**: 18 workspace modules covering Overview, My Research, Assigned Tasks (versioned rubric evaluation), Research Workspace, Live Sessions (Fri & Sun 7:00–9:00 PM `Asia/Kolkata`), Calendar + `.ics` export, Resources, Research Ideas, CRediT Contributions, Private Research Journal, Publications, Certificates, Eerevna Research Intelligence (optional AI), Authorized Knowledge Graph, Research Integrity & Completion Eligibility, Research Profile, Notifications, and Privacy/Protected Document Vault.
- **Researcher Portal (`/portal/researcher`)**: 19 workspace modules for Independent Researchers, Publishers, Faculty, Labs, and Institutions — including Project Creation & Lifecycle, Scoped Applications, Mentee Management, Task Rubrics, Project Workspace, Manuscripts & Books (chapter-level editorial workflow), CRediT Attribution Ledger, Credential Recommendations, Analytics, Research Intelligence, Authorized Knowledge Graph, and Research Integrity.
- **Administrator Command Centre (`/portal/admin`)**: 20 governance modules strictly guarded by verified Staff MFA sessions (`Authorization: Bearer staff.<token>` held exclusively in memory) + CSRF verification + Fresh Re-Authentication (`428 FRESH_REAUTH_REQUIRED`) for high-privilege mutations.

## 2. Project-Level Tenancy & Data Isolation

- Public discovery routes (`/api/projects`, `/api/publications`, `/api/knowledge-graph`, `/api/interns/featured`) return **only** `Public + Approved` records (or consented Hall of Excellence interns).
- Private, Invite Only, and Internal Community research projects are strictly restricted to:
  1. The owning `leadResearcherId`
  2. Accepted collaborators in `project_collaborators`
  3. Interns with `status = 'Enrolled'` in `internship_applications` (acceptance alone does not grant unauthorized access)
  4. The sole MFA-verified Administrator (audited in `audit_logs`)
- Protected files (CVs, affiliation proofs, manuscripts, ethics protocols) are written outside static web roots in `.protected_storage/` with `path.resolve` + `path.sep` confinement, MIME allowlisting, 5 MB limits, and 120-second HMAC-SHA256 signed download tokens.

## 3. Programme Automation & External Integrations

- **Timezone-Aware Scheduling**: Canonical schedule pinned to `Asia/Kolkata` (UTC+05:30), generating real Friday & Sunday 19:00–21:00 IST session records and RFC 5545 `.ics` calendar exports.
- **Truthful Integration States**: Every external provider (Gemini Research Intelligence, SMTP Transactional Email, Payment Provider Webhooks, Google Meet/Zoom links) reports real `Configured`, `Not Configured`, or `Policy Locked` states via `/api/integrations/status` without ever simulating external API success.
