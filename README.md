# FakeJet Travel Insurance (local test site)

A mock Australian travel insurance quote site, used as the system under test for a Playwright
framework. It runs locally only, and prices and benefits are placeholders.

Stack: Next.js 16 (App Router, TypeScript), SQLite via Node's built-in `node:sqlite` (Node 22.13+).

## Run

```bash
npm install
npm run dev        # http://localhost:3100
```

Other scripts: `npm run build`, `npm start` (production, port 3100), `npm run lint`, `npm run typecheck`.

## Database

- The database file is `data/fakejet.db`. It is git-ignored and created on first request, along with the schema and the country seed data.
- To reset all state, stop the server and delete the `data/` folder.

## Tests
Tests are located inside the playwright directory.