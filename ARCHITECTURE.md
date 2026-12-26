# LMS application architecture

LMS uses a feature-oriented React + TypeScript structure.

## Source layout

- `components/`: reusable UI components, grouped by responsibility.
- `data/`: repository contracts, local persistence, Supabase query primitives, cache, and seed data. UI components must not own storage or transport mechanics.
- `data/repositories/`: application data contracts, validation, provider implementations, and repository selection.
- `data/supabase/`: shared Supabase query execution, pagination, and error normalisation. Schema-specific table operations belong in feature repositories once the deployed schema contract is verified.
- `data/cache/`: bounded in-memory query cache with request de-duplication and explicit invalidation.
- `features/`: domain workflows (leads, workspace configuration, outreach, team, reporting).
- `hooks/`: reusable stateful application behaviour.
- `lib/`: framework-agnostic utilities and domain helpers.
- `types/`: shared domain and API contracts.
- `App.tsx`: application composition and top-level routing/view selection.
- `styles.css`: global design system and application styling.

## Data access rules

1. UI components consume domain state and must not issue database queries directly.
2. All persistence is routed through the `LmsRepository` contract.
3. Repository boundaries validate untrusted persisted data before it enters application state.
4. Local storage uses a versioned envelope and migrates the original unversioned snapshot without discarding valid user data.
5. Remote queries use shared error normalisation and bounded pagination. Feature-specific table mappings must match the deployed Supabase schema; do not guess column names or bypass RLS.
6. Query caching is bounded, short-lived by default, de-duplicates concurrent loads, and supports explicit invalidation.
7. Never put a Supabase secret/service-role key in browser code. Browser clients use publishable/anon keys and rely on RLS.
8. Keep side effects in repositories and hooks, not render paths.

## Engineering conventions

1. Keep business rules out of presentational components.
2. Keep feature-specific components and hooks close to their feature.
3. Share domain types; do not duplicate interfaces across features.
4. Prefer small, named components and single-purpose modules over monolithic files.
5. Preserve existing user-facing behaviour during refactors.
6. Validate changes with the production TypeScript/Vite build before merging.
