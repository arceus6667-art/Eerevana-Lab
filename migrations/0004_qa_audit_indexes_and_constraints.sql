-- Migration 0004: QA Audit Production Performance Indexes & Uniqueness Constraints
-- Non-destructive DDL hardening for Eerevna Labs SaaS PostgreSQL database.

CREATE INDEX IF NOT EXISTS research_projects_vis_approval_idx
  ON research_projects (visibility, approval_status);

CREATE INDEX IF NOT EXISTS research_projects_lead_idx
  ON research_projects (lead_researcher_id);

CREATE UNIQUE INDEX IF NOT EXISTS project_collaborators_proj_email_uq
  ON project_collaborators (project_id, invitee_email);

CREATE INDEX IF NOT EXISTS project_collaborators_invitee_idx
  ON project_collaborators (invitee_user_id);

CREATE INDEX IF NOT EXISTS credit_contributions_proj_idx
  ON credit_contributions (project_id);

CREATE INDEX IF NOT EXISTS credit_contributions_contrib_idx
  ON credit_contributions (contributor_user_id);

CREATE INDEX IF NOT EXISTS internship_apps_user_idx
  ON internship_applications (user_id);

CREATE INDEX IF NOT EXISTS internship_apps_proj_status_idx
  ON internship_applications (project_id, status);

CREATE INDEX IF NOT EXISTS internship_apps_mentor_idx
  ON internship_applications (assigned_mentor_id);

CREATE INDEX IF NOT EXISTS intern_tasks_intern_idx
  ON intern_tasks (intern_user_id);

CREATE INDEX IF NOT EXISTS intern_tasks_mentor_idx
  ON intern_tasks (mentor_user_id);

CREATE INDEX IF NOT EXISTS intern_tasks_project_idx
  ON intern_tasks (project_id);

CREATE INDEX IF NOT EXISTS cohort_sessions_date_status_idx
  ON cohort_sessions (session_date, approval_status);

CREATE UNIQUE INDEX IF NOT EXISTS session_attendance_sess_user_uq
  ON session_attendance (session_id, user_id);

CREATE INDEX IF NOT EXISTS session_attendance_user_idx
  ON session_attendance (user_id);

CREATE INDEX IF NOT EXISTS notifications_user_read_idx
  ON notifications (user_id, is_read);

CREATE INDEX IF NOT EXISTS credentials_user_idx
  ON credentials (user_id);
