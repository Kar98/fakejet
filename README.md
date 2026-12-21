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
- The popular destinations shown when the Destination field is clicked come from the `popular_destinations` table, served by `GET /api/popular-destinations`. It's seeded once from `src/lib/popular-destinations.ts`; after that, edit the table to change the list (`label` is the text shown, `country_code` is what the quote uses).

## User accounts

People can create an account at `/register`, log in at `/login` and see their quotes at `/account` ("My quotes" in the header). "Log out" in the header ends the session.

- A quote belongs to an account if it was started while logged in, or saved while logged in (which claims a quote started before logging in). Quotes from before the account existed aren't matched by email.
- Passwords are hashed with scrypt and a random salt. Sessions are random tokens in an `HttpOnly` cookie (`fakejet_session`, 7 days); only a SHA-256 hash of each token is stored, in the `sessions` table. Logging out deletes the session on the server too.
- There are no seeded users. Make one through the UI or `POST /api/auth/register`.
- To remove accounts, stop the server and delete the `data/` folder (this resets everything), or delete rows from `users` and `sessions`.

API (JSON; the session cookie is set and read automatically):

| Method and path | Body | Response |
| --- | --- | --- |
| `POST /api/auth/register` | `firstName`, `lastName`, `email`, `password` (8+ chars) | 201 `{ user }` and logs in; 400 field errors; 409 email taken |
| `POST /api/auth/login` | `email`, `password` | 200 `{ user }`; 400 field errors; 401 wrong email or password |
| `POST /api/auth/logout` | none | 204 |
| `GET /api/auth/me` | none | 200 `{ user }`, where `user` is null when logged out |
| `GET /api/account/quotes` | none | 200 `{ quotes }`, newest first; 401 when logged out |

## Tests
Tests are located inside the playwright directory.