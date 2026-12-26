# LMS Release and Deployment Runbook

This repository uses Vercel's Git integration for preview and production deployments. GitHub Actions is the required source-quality gate; it does not deploy or promote production.

## Branch and release flow

1. Work on a feature branch and open a pull request against the intended integration branch.
2. Require the **LMS CI / Typecheck, production build, and artifact smoke test** check to pass.
3. Review the PR diff and preview deployment. Verify sign-in, workspace isolation, lead CRUD, import/export, settings, and mobile layouts against the current release scope.
4. Merge only after the authorised reviewer approves the PR.
5. Promote changes to `main` only through the repository's approved merge process. Vercel's production branch must be `main`.
6. Verify the resulting production deployment is **Ready**, then perform the post-deploy smoke checks below.

Do not merge a draft PR merely because its branch builds. Never bypass a failing required check without an explicitly documented incident decision.

## GitHub repository settings (supervisor action)

Configure these in GitHub repository Settings because they are access-control settings, not source files:

- Protect `main`; require pull requests before merging.
- Require the **LMS CI / Typecheck, production build, and artifact smoke test** status check.
- Require at least one authorised review and dismiss stale approvals after new commits.
- Restrict force pushes and branch deletion on `main`.
- Apply the same policy to administrators where the organisation's governance permits.
- Keep GitHub Actions permissions read-only by default.

## Vercel project settings (Vercel supervisor action)

- Confirm the linked project is the LMS project and its Root Directory is the repository root.
- Set the Production Branch to `main`.
- Keep Git-based Preview deployments enabled for pull requests.
- Do not add Supabase service-role keys, database passwords, or other privileged secrets to browser-exposed `VITE_*` variables.
- The current application accepts a Supabase project URL and publishable/legacy anon key through Settings. Only a publishable/anon key belongs in the browser; RLS must enforce all data access.
- No Vercel token is required by the GitHub Actions workflow. Do not create one solely for this workflow.

## Environment and secrets

The current Vite build does not require a deployment secret to compile. Supabase connection details are configured at runtime in the application UI. If future server-side integrations require environment variables, add names and validation to the application first, then configure values in the appropriate Vercel environment. Never commit real `.env` files or paste secrets into pull requests, logs, or ChatGPT.

## Database migration release order

Database migrations are deliberately not run automatically by the frontend deployment workflow.

1. Complete and review the matching Supabase fragment on the authorised Supabase account.
2. Take/verify a backup and confirm the target project/environment.
3. Apply the migration through the approved Supabase migration process.
4. Verify schema, grants, RLS policies, and rollback/forward-fix procedure.
5. Deploy the application that depends on the migrated schema.
6. Run the post-deploy checks. Do not deploy code that requires a schema change before that change is verified.

For destructive or non-backward-compatible changes, use an expand/migrate/contract sequence: add compatible schema, deploy compatible code, backfill and verify, then remove obsolete schema in a later release.

## Post-deploy smoke checks

- Open the deployed URL and confirm the app shell loads without a blank screen.
- Confirm manifest, icons, and service worker are served from the configured Vite base path.
- Sign in and sign out using a test account; confirm unauthorised access is blocked.
- Verify workspace switching and cross-workspace data isolation.
- Create, update, archive, restore, search, import, and export a test lead.
- Confirm persistence after reload and inspect diagnostics for unexpected errors.
- Check desktop and mobile layouts, Sheets pagination, Enquiries pagination, and offline navigation.
- Confirm no privileged key or personal lead data appears in browser console output or exported diagnostics.

## Rollback

- For an application-only regression, use Vercel's deployment rollback or redeploy the last known-good commit after identifying the exact deployment and project.
- Verify the rollback deployment is Ready and repeat the critical smoke checks.
- Database rollback is a separate operation. Do not assume reverting frontend code reverses a database migration; use the migration's reviewed rollback or a forward-fix.
- Record the affected commit, deployment ID/URL, symptom, action, and verification result in the release issue/PR.

## Build verification

Run locally with Node.js 20 or newer:

```sh
npm install
npm run typecheck
npm run build
npm run verify:build
```

The CI workflow currently uses `npm install` rather than `npm ci` because the checked-in lockfile predates the Supabase client dependency. Regenerate and commit `package-lock.json` with a current npm install before switching CI to `npm ci`.
