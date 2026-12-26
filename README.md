
## Build and release

Use Node.js 20 or newer.

```sh
npm install
npm run dev
npm run typecheck
npm run build
npm run verify:build
```

GitHub Actions runs TypeScript validation, a production Vite build, and a production-artifact smoke test for pull requests and feature/main pushes. Preview and production deployments are handled by the linked Vercel Git integration; production releases must go through an approved merge to `main`. See [docs/RELEASE_RUNBOOK.md](docs/RELEASE_RUNBOOK.md) for branch protection, Vercel settings, migration sequencing, smoke checks, and rollback procedures.

The application currently accepts Supabase URL and publishable/anon key at runtime in Settings. Never put a Supabase service-role key or other privileged secret in a browser build.
