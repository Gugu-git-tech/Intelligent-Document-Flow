# DocFlow — Document Management System

Secure enterprise document management for invoices and credit notes with AI extraction, 3-step approval workflows, duplicate detection, and reporting.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at `/api`)
- `pnpm --filter @workspace/docflow run dev` — run the React frontend (served at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run typecheck:libs` — rebuild composite lib declarations (run after changing `lib/*`)
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Optional env: `OPENAI_API_KEY` — enables AI data extraction and AI insights
- Required env: `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` — Clerk auth

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + TailwindCSS + shadcn/ui, Clerk auth (`@clerk/react`)
- API: Express 5 + Clerk middleware (`@clerk/express`)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec in `lib/api-spec/openapi.yaml`)
- Build: esbuild (CJS bundle)
- Auth: Clerk (managed tenant, provisioned)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/api-zod/src/generated/` — generated Zod schemas (from codegen)
- `lib/db/src/schema/` — Drizzle ORM schema (documents, approvals, users)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/lib/auth.ts` — Clerk auth helpers (requireAuth, requireRole, getOrCreateUser)
- `artifacts/docflow/src/pages/` — React page components
- `artifacts/docflow/src/lib/api.ts` — typed fetch API client
- `artifacts/api-server/uploads/` — uploaded files (auto-created, dev only)

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → Zod validators used in both server and client
- AI extraction is optional: if `OPENAI_API_KEY` is missing, mock/rule-based extraction runs instead
- Duplicate detection: checks by filename on upload and by invoice number after extraction
- 3-step approval pipeline: Reviewer (step 1) → Manager (step 2) → Finance/Admin (step 3)
- Users are auto-provisioned in DB on first authenticated request (Clerk ID as primary key)

## Product

- **Upload** invoices and credit notes (PDF, image); AI extracts vendor, amount, VAT, invoice number, date
- **Duplicate detection** prevents double payments (by filename and invoice number)
- **3-step approval workflow** with comments at each stage
- **Reports**: spend by vendor/month/status/type, VAT reports, CSV export with filters
- **AI Insights**: automated analysis of trends, anomalies, and recommendations
- **Role-based access**: admin, approver, viewer roles managed from the admin panel

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After changing `lib/*` packages, run `pnpm run typecheck:libs` before leaf artifact typechecks — stale declarations cause false "no exported member" errors
- `req.params.id` in Express 5 types as `string | string[]`; cast with `as string` before `parseInt`
- The API server serves at `/api` path prefix (see `artifact.toml`); all API routes are relative to `/api`
- Clerk proxy middleware must be mounted before all routes in `app.ts`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `clerk-auth` skill for Clerk configuration and customization
