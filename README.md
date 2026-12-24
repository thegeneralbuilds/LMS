# LMS — Sales Workspace

A Vite + React + TypeScript MVP for configurable sales operations.

## Run locally
`npm install`
`npm run dev`

## MVP notes
- Workspaces, users, leads, attributes, activity statuses and WhatsApp pitches are configurable in the UI.
- Data persists in the current browser using localStorage. This is a single-browser prototype, not yet a multi-user hosted database.
- WhatsApp buttons open wa.me with a URL-encoded, variable-resolved message. No messages are sent automatically.
- JSON import supports bulk leads and users. Review data before importing.
- The Leads section is a prospect sourcing/import staging area; it does not scrape websites.
