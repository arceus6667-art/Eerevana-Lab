# Eerevna Labs — Permanent Role Permissions Matrix

Eerevna Labs enforces three strictly isolated account roles: **INTERN**, **RESEARCHER**, and **ADMIN**. Public registration offers only **Option A: Research Intern** and **Option B: Researcher**, with a mandatory permanent-role acknowledgment persisted transactionally (`POST /api/auth/confirm-role`).

| Capability / Resource | Public Visitor | Research Intern (`intern`) | Verified Researcher (`researcher`) | Sole Administrator (`admin` + MFA) |
|---|---|---|---|---|
| Public Pages, Approved Catalog, Public Knowledge Graph, `/verify` | Read | Read | Read | Read / Manage CMS |
| Submit Internship Application & Drafts | No (Sign-In Required) | Own Applications Only | No (Role-Isolated) | Review / Enroll / Reject |
| Intern Workspace, Tasks, Journal, Ideas, Eligibility | No | Own & Enrolled Projects Only | Mentor Scoped Mentees Only | Full Audited Oversight |
| Researcher Registration & Affiliation Proof | No | No (No Intern→Researcher Switch) | Own Profile & Verification | Approve / Request Changes |
| Create & Manage Research Projects / Books / Chapters | No | No | Own & Collaborator Projects | Approve / Moderate / Ethics Gate |
| Evaluate Intern Tasks & Log CRediT Contributions | No | Acknowledge / Dispute Own | Assigned Project Mentees Only | Mediate Disputes / Audit |
| Eerevna Research Intelligence (Optional AI) | No | Authorized Non-Confidential Only | Authorized Non-Confidential Only | Audited Governance Access |
| Issue / Revoke Verifiable Credentials | No | View Own Verified Credentials | Recommend Only (Cannot Self-Issue) | Issue / Revoke (Fresh MFA Re-Auth) |
| Manage Policies, Billing Lock, Users, Security Sessions, Audit Log | No | No | No | Full Control (Fresh MFA Re-Auth) |

## Invariants Enforced

1. **No Role Switching**: No UI or API exists to convert an Intern into a Researcher or vice versa once `role_locked_at` is set.
2. **Wrong-Portal Boundary**: Users navigating to an unauthorized portal receive an explicit access-denied boundary screen with a safe redirect to their authorized portal.
3. **No Self-Approval**: Researchers cannot approve their own verification status or directly mint public credentials; completion eligibility never auto-issues certificates.
