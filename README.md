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

## Browser-native installation

The production site is [https://lms-snowy-mu.vercel.app/](https://lms-snowy-mu.vercel.app/). Its manifest and service worker are served from the Vite base path, and the service worker is registered only in production. The worker keeps a public app shell for offline navigation and caches Vite-built static assets; it does not cache the manifest or application/API responses.

LMS does not provide an in-app installation control. On supported Chromium desktop browsers (Chrome, Edge, and Brave), installation is offered through the browser's own UI when its installability criteria are met. Chrome on Android can offer installation from its browser menu. Safari on iOS/iPadOS exposes its own “Add to Home Screen” action; browser and platform support, wording, and availability vary. Firefox desktop does not provide the same built-in PWA installation flow. These browser-native options are not controlled by LMS.