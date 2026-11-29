# Morrow banking operations

Morrow is an administrator-managed customer account and internal-ledger application. The public root route provides an overview of the platform and links to customer sign-in and registration; administrators use `/admin` to create customer records, restrict or reactivate accounts, post internal ledger adjustments, and inspect a persistent audit log.

## Financial scope

This application is **not a bank** and is not connected to a bank, card network, payment processor, or deposit-taking institution. Account balances and ledger entries are application records only. It cannot open real deposit accounts, hold customer funds, or execute real deposits, withdrawals, or transfers. Do not use it to represent or process real money.

The current code is a production-oriented foundation, not a production banking authorization or compliance certification. A real financial product requires a licensed banking/core provider, legal and compliance review, operational controls, independent security testing, and production infrastructure hardening.

## Apps

- `apps/web` — Next.js customer authentication pages and administrator console.
- `apps/api` — Express API, Supabase Auth identity verification, PostgreSQL persistence, and Prisma models.

Customer sign-in is available at `/login`; new customer identities can register at `/register`. Registration creates a Supabase login only. An administrator still needs to provision an internal ledger account in the operations console.

## Configuration

1. Create a Supabase project and configure password sign-in for administrator identities.
2. Set `apps/api/.env` from `.env.example`:
   - `DATABASE_URL` — PostgreSQL connection string.
   - `SUPABASE_URL` and `SUPABASE_ANON_KEY` — Supabase project URL and public anon key used to verify user sessions.
   - `SUPABASE_ADMIN_USER_IDS` — comma-separated Supabase user UUIDs allowed to administer the application. This is server-only and fails closed if empty.
   - `FRONTEND_ORIGIN` — exact web origin allowed by the API.
3. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the web app environment. `NEXT_PUBLIC_API_URL` is only needed for local web development; Vercel routes `/api/*` to the API service on the same origin. The Supabase anon key is public; never place service-role keys or database credentials in `NEXT_PUBLIC_*`.
4. Apply the Prisma migration from `apps/api` with `npx prisma migrate deploy`, then generate the client with `npm run prisma:generate`.
5. From the repository root, run `npm run dev:api` and `npm run dev:web` in separate terminals.

Admin sessions remain in memory in the browser and are discarded on reload or sign-out. Customer sign-in sessions are kept in the current browser tab. The API verifies admin bearer tokens with Supabase and checks each user ID against the server-side admin allowlist before permitting any admin endpoint. No sample customer data is seeded.

## Deploy to Vercel

The root [`vercel.json`](./vercel.json) defines one Vercel project with an Express API service and a Next.js web service. Import the repository once and leave the Vercel project root at the repository root.

1. Configure the following environment variables for Production (and separate non-production values for Preview):
   - `DATABASE_URL` — PostgreSQL connection string. Use a serverless-friendly pooled connection string where your database provider offers one.
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_ADMIN_USER_IDS`
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `FRONTEND_ORIGIN` — the exact deployed Vercel origin, including `https://`.
2. Before using the API, apply database migrations from a trusted environment with `npx prisma migrate deploy` in `apps/api`. Do not run production migrations as part of concurrent Preview builds.
3. Deploy the project and confirm `GET https://<deployment-domain>/api/health` returns `status: "ok"`. The remaining routes are served by the Next.js service.

The API is public only under `/api/*`; admin endpoints still require Supabase authentication and an administrator allowlist. The web service is public on all other paths. The browser calls the public same-origin `/api/*` route, so there are no internal service bindings; the API calls Supabase, which is an external service. Connect the repository to Vercel for automatic deployments and Preview URLs. Use separate database and Supabase projects for Preview; never expose production credentials in Preview or `NEXT_PUBLIC_*` variables. The API fails closed when Supabase admin configuration is missing.

## Deployment readiness

Before deploying, configure HTTPS, secure production secrets, database backups and restore testing, monitoring/alerting, rate limits, incident response, access reviews, and an independent application security review. This internal ledger must not be used as a substitute for a regulated banking ledger or payment integration.
