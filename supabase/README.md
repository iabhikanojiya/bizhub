# Supabase Setup — WorkBridge

This directory contains the production-ready PostgreSQL foundation for WorkBridge.

## Migrations

| File | Purpose |
|------|---------|
| `migrations/20250917000001_initial_schema.sql` | Enums, tables, constraints, triggers, helper functions |
| `migrations/20250917000002_rls_policies.sql` | Row Level Security policies for public/company/contractor/admin |
| `migrations/20250917000003_seed.sql` | Fictional dev seed (categories, locations, companies, contractors, requirements) |

## Apply Migrations

### Option A — Supabase CLI (recommended, local)

```bash
# Install CLI: https://supabase.com/docs/guides/local-development
supabase link --project-ref YOUR_REF
supabase db push        # pushes migrations in order
# or
supabase db reset       # drops, reapplies all migrations + seed
```

### Option B — Supabase Dashboard

1. Open your Supabase project → SQL Editor
2. Run each migration file in order (001 → 002 → 003), copy-paste content and execute.
3. Verify: `select * from pg_tables where schemaname='public';`

### Option C — Direct psql

```bash
psql "postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres" -f supabase/migrations/20250917000001_initial_schema.sql
psql ... -f supabase/migrations/20250917000002_rls_policies.sql
psql ... -f supabase/migrations/20250917000003_seed.sql
```

## Environment

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
# fill in:
# NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
# NEXT_PUBLIC_SUPABASE_ANON_KEY=ey...
# SUPABASE_SERVICE_ROLE_KEY=ey...  # server only, never commit
```

Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser. Client code imports only `NEXT_PUBLIC_` vars via `src/lib/supabase/client.ts`.

## Auth — Google (users) and email/password (admin)

| Who | Sign-in | Where |
|-----|---------|-------|
| Company / Contractor | Google OAuth only | `/login` → Google → `/auth/callback` |
| Admin | Email + password (existing trusted account) | `/admin/login`, reset via `/admin/forgot-password` |

Flow for a new user:

1. `/login` → "Continue with Google" (`signInWithOAuth`, PKCE). The Company/Contractor tab is only a hint passed to the callback.
2. `public.handle_new_user()` (migration `20261021000001`) creates a `profiles` row with **`role = NULL`**. It never reads a role from metadata and never assigns `admin`.
3. `/auth/callback` exchanges the code for a session and routes by `profiles.role`: `NULL` → `/onboarding`, otherwise the role's dashboard (or a validated `next` inside that area).
4. `/onboarding` (server action) sets the role once (`NULL` → `company`/`contractor`) and creates the business listing. The trigger `enforce_profile_role_protection` only allows that change on the user's own row and only for a session whose JWT lists the `google` provider.

Middleware and every portal layout (`requireRole`) enforce roles server-side; RLS is unchanged.

### Admin access

- The existing admin keeps signing in at `/admin/login` with email and password. Google sign-in does not grant admin; a Google sign-in only lands in `/admin` if it resolves to the same auth user that already has `role = 'admin'` (Supabase links identities with the same verified email).
- The admin role can only be granted from a trusted backend context (SQL editor / service role), never from a user session. To create or rotate the admin, first create the auth user (Dashboard → Authentication → Add user, email + password), then in the SQL editor:

```sql
-- Only one admin is allowed (unique_single_admin). Demote the old admin first when rotating.
update public.profiles set role = 'admin' where email = 'admin@yourdomain.example';
```

### Hosted dashboard configuration (not applied automatically)

1. Authentication → Providers → **Google**: enable, paste the Google OAuth client ID/secret. In Google Cloud the authorized redirect URI is `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Authentication → URL Configuration: Site URL = production origin; add redirect URLs `https://<your-domain>/auth/callback**` and `http://localhost:3000/auth/callback**`.
3. After reviewing impact on existing phone users: disable **Phone** provider. Keep the **Email** provider enabled (admin password sign-in) and, if your plan exposes it, disable email signups.

## Verification

```bash
npm run typecheck
npm run build
# Check migrations syntax (requires psql or supabase CLI):
supabase db push --dry-run
```

## Seed

Seed is idempotent (`on conflict do update/do nothing`) and uses fictional data. No real auth users are seeded. Mock data in `src/mock` remains until screens are migrated.

## Types

Database types are in `src/lib/supabase/database.types.ts`. Regenerate after remote schema changes:

```bash
supabase gen types typescript --project-id YOUR_REF --schema public > src/lib/supabase/database.types.ts
```

## RLS

All tables have RLS enabled. Public can read active companies/contractors, published requirements, active categories/locations. Owners can edit own rows via `claimed_by = auth.uid()` (`claimed_by` is the owner link set at onboarding; profile claiming itself is deferred). Admins bypass via `public.is_admin()` which checks `profiles.role = 'admin'`. See `002_rls_policies.sql` for full matrix.

## Local Development — Google sign-in

Google OAuth needs real Google client credentials even locally:

1. Google Cloud → Credentials → OAuth client ID (Web). Authorized redirect URI: `http://127.0.0.1:54321/auth/v1/callback`.
2. `export SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=… SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=…`
3. In `config.toml` `[auth.external.google]`, uncomment `client_id`/`secret`, set `enabled = true`, restart `npx supabase start`.

Phone sign-in is disabled in the local `config.toml` (`[auth.sms] enable_signup = false`; the old test-OTP numbers were removed). The hosted Phone provider is unchanged until disabled in the dashboard.

### Start local Supabase

```bash
# Requires Docker Desktop or Podman
npx supabase start
# Expected: API URL http://127.0.0.1:54321, Studio http://127.0.0.1:54323, DB 54322
```

### Reset & apply migrations locally (only local DB)

```bash
npx supabase db reset
# Drops local DB, reapplies 001 → 002 → 003 → 004 in order, no remote change
# Verify: npx supabase status  should show all services healthy
```

Verify locally:
```bash
# Check tables
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -c "select table_name from information_schema.tables where table_schema='public' order by table_name;"
# Should show 11 tables: profiles, categories, etc.

# Check seed
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -c "select slug from categories limit 3;"
```

### Connect Next.js to local Supabase

Local credentials are printed by `npx supabase status` (API URL + anon key + service_role).

**Safe switching (keeps hosted intact):**

```bash
# First run once: backup hosted env
cp .env.local .env.hosted   # already created

# Switch to local (auto-fills from status)
./scripts/use-local-env.sh
# or manually:
# cp .env.local.local.example .env.local  # then paste URL/key from status
# NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
# NEXT_PUBLIC_SUPABASE_ANON_KEY=<from status>

# Verify health
npm run dev
curl http://localhost:3000/api/supabase-health
# → {"ok":true,"configured":true} when local DB is up and migrations applied
```

Test login flow against local:
1. Open `http://localhost:3000/login`, pick Company, Continue with Google
2. First sign-in → `/onboarding` → choose type, business name, city → `/company` (Studio → `profiles.role` is set, one `companies` row with `claimed_by` = the user)
3. Sign in again → straight to `/company`, no second company row
4. Logout → try `/company` while logged out → redirect to `/login?next=/company`
5. Role mismatch: as Company, visit `/contractor` → redirect to `/company`

### Switch back to hosted

```bash
./scripts/use-hosted-env.sh
# or: cp .env.hosted .env.local
npm run dev
```

### ⚠️ Security warnings

- Do **not** run `npx supabase db push` while `.env.local` points to local (54321) if you intend to push to hosted — switch to hosted first (`./scripts/use-hosted-env.sh`), then `npx supabase link` + `db push`.
- Never put `SUPABASE_SERVICE_ROLE_KEY` into `NEXT_PUBLIC_` vars or commit it. Server-only via `src/lib/supabase/server.ts` `createServiceClient()`.

## Troubleshooting

- `Missing Supabase env` warning at build: set env in Vercel dashboard or `.env.local`
- `relation "auth.users" does not exist` when running 001 locally without Supabase: run via `supabase db push` inside Docker, or mock `auth` schema for lint-only.
- `is_admin() = false` even for admin: ensure `profiles.role` is `admin` and `is_active = true`, and JWT is refreshed (middleware does this).
- `supabase start` fails `docker: command not found`: install Docker Desktop from https://docs.docker.com/desktop/ or Podman, ensure `docker` is on PATH.
- `permission denied for table categories` on local: ensure `004_api_grants.sql` applied (check `npx supabase db reset` output).
