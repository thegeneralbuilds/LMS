# LMS application architecture

LMS uses a feature-oriented React + TypeScript structure.

## Source layout

- `components/`: reusable UI components, grouped by responsibility.
- `data/`: seed data and persistence adapters. UI components must not own storage mechanics.
- `features/`: domain workflows (leads, workspace configuration, outreach, team, reporting).
- `hooks/`: reusable stateful application behaviour.
- `lib/`: framework-agnostic utilities and domain helpers.
- `types/`: shared domain and API contracts.
- `App.tsx`: application composition and top-level routing/view selection.
- `styles.css`: global design system and application styling.

## Engineering conventions

1. Keep business rules out of presentational components.
2. Keep persistence behind a data adapter so local storage can later be replaced by Supabase without rewriting UI.
3. Keep feature-specific components and hooks close to their feature.
4. Share domain types; do not duplicate interfaces across features.
5. Prefer small, named components and single-purpose modules over monolithic files.
6. Keep side effects in hooks or data services, not render paths.
7. Validate changes with the production TypeScript/Vite build before merging.
8. Preserve existing user-facing behaviour during refactors.

This document is the default architecture contract for future LMS work and a reusable baseline for new applications.
