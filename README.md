# Eerevna Labs — Scientific Research & Collaboration Platform

> **Research Without Boundaries. Innovation Without Limits.**

Eerevna Labs is a full-stack scientific research collaboration platform connecting independent researchers, research organizations, academic publishers, and remote research interns through structured research programmes, collaborative workspaces, book/manuscript development, verifiable QR credentials, and centralized MFA-protected governance.

## Architecture & Technology Stack

- **Frontend**: React 19, Strict TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide Icons, Recharts, `qrcode.react`
- **Backend**: Express + TypeScript (`server.ts`, modular route modules under `src/server/`)
- **Database**: Hosted PostgreSQL (Cloud SQL) via Drizzle ORM (`src/db/schema.ts`, migrations in `/migrations/`)
- **Authentication**:
  - Public Interns & Researchers: Firebase Authentication synced to immutable PostgreSQL roles (`role_locked_at`)
  - Sole Administrator: Dedicated `/staff/login` MFA vault (`scrypt` salted password + RFC 6238 TOTP + 10 single-use recovery codes + fresh re-authentication)
- **Optional Research Intelligence**: Server-side `@google/genai` Interactions API (`gemini-helium`, `store: false`) with confidentiality gating and untrusted-document prompt-injection isolation.

## Local Setup & Scripts

1. Configure environment variables using `.env.example` (never commit real secrets).
2. Install dependencies: `npm install`
3. Verify schema / apply migrations: `npx drizzle-kit push --config=src/db/drizzle.config.ts`
4. Run automated test suite: `npm test`
5. Run strict TypeScript check: `npm run lint`
6. Build production bundle: `npm run build`
7. Start server: `npm run start` (serves API + SPA on port `3000`)

## Sole Administrator Provisioning Guide

1. Public registration **never** exposes administrator accounts.
2. Navigate to `/staff/login` (also accessible via the **Staff Access** link in the public website footer).
3. On a fresh database with zero administrator accounts, `/staff/login` presents the **First-Run Single-Administrator Provisioning** flow.
4. *(Recommended for production)* Set `ADMIN_SETUP_TOKEN` and `STAFF_VAULT_SECRET` in your environment secrets before provisioning so only the platform owner holding the setup token can claim the sole administrator slot.
5. Complete mandatory TOTP authenticator QR enrollment and download your 10 single-use recovery codes immediately.
6. Once claimed, PostgreSQL enforces `users_single_admin_idx` (`UNIQUE (role) WHERE role = 'admin'`) and `_internal_staff_auth_vault` singleton lock, permanently closing public setup.

## Repository Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System architecture, tenancy boundaries, and integration topology
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — Normalized PostgreSQL schema, constraints, indexes, and RLS migrations
- [SECURITY.md](./SECURITY.md) — Threat model, Staff MFA vault, prompt-injection defense, and Owner Recovery Procedure
- [ROLE_PERMISSIONS.md](./ROLE_PERMISSIONS.md) — Permanent role-based onboarding and RBAC authorization matrix
- [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) — Transparent verification ledger, test results, and external dependencies
