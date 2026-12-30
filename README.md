# FakeJet Travel Insurance (local test site)

A mock Australian travel insurance quote site, used as the system under test for a Playwright
framework. Prices and benefits are placeholders.

Stack: Next.js 16 (App Router, TypeScript), SQLite via Node's built-in `node:sqlite` (Node 22.13+).

## Run

```bash
npm install
npm run dev        # http://localhost:3100
```

Other scripts: `npm run build`, `npm start` (production, port 3100), `npm run lint`, `npm run typecheck`.

## Database

- The database file is `data/fakejet.db`. It is git-ignored and created on first request, along with the schema and the country seed data.
- Countries are identified by name, spelled as in `src/lib/countries.ts`, in the database, the API (`destination` in `POST /api/quotes`) and the pricing rules. A database from when they had codes is upgraded on startup: its quotes and any edits to the popular destinations are deleted, and user accounts are kept.
- To reset all state, stop the server and delete the `data/` folder.
- Prices come from `src/lib/pricing.ts`: a base rate plus an increase for the destination's tier. Country discounts, applied after the tier, are listed by country name in `src/lib/country-discounts.ts`.
- A quote covers 1 to 8 travellers, sent as `ages` in `POST /api/quotes` (or `age` for just one). The price is the total for all of them, each with their own age loading.
- The popular destinations shown when the Destination field is clicked come from the `popular_destinations` table, served by `GET /api/popular-destinations`. It's seeded once from `src/lib/popular-destinations.ts`; after that, edit the table to change the list (`label` is the text shown, `country_name` is the country the quote uses).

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

## Environments

| Environment | Runs from | Where |
| --- | --- | --- |
| local | your working copy | `npm run dev`, http://localhost:3100 |
| DEV | `main` branch | Cloud Run service `fakejet-dev` |
| SIT | `sit` branch | Cloud Run service `fakejet-sit` |

`GET /api/health` returns `{ status, env, commit }`, so you can see which environment and commit a URL is running. The Playwright setup checks it before every run.

### Deploying to GCP (manual)

One-time setup, with the [gcloud CLI](https://cloud.google.com/sdk/docs/install):

```bash
gcloud auth login
gcloud config set project <your-project-id>
npm run gcp:setup
```

`scripts/gcp-setup.sh` turns on the APIs, creates the `<project>-fakejet-db` bucket for database backups, and creates the `fakejet-run` service account the services run as. It's safe to run again.

Then deploy from the matching branch:

```bash
git switch main && npm run deploy:dev
git switch sit  && npm run deploy:sit
```

`scripts/deploy.sh` refuses to deploy from the wrong branch or with uncommitted changes (`ALLOW_DIRTY=1` overrides). It uploads the source, Cloud Build builds the `Dockerfile`, and the service URL is printed at the end. The region defaults to `australia-southeast1`; set `GCP_REGION`, `GCP_PROJECT` or `GCP_BUCKET` to change them.

The services allow unauthenticated access. If your organization's policy blocks public Cloud Run services, the deploy finishes but the URL returns 403.

### Data on DEV and SIT

Each environment keeps its data across deploys and idle shutdowns. The database is still SQLite on the Cloud Run instance's in-memory disk, but [Litestream](https://litestream.io) backs up every change to `gs://<project>-fakejet-db/<env>` about once a second, and restores it before the app starts on a new instance (`docker/entrypoint.sh`, `docker/litestream.yml`).

- **Don't run tests during a deploy.** For a few seconds the old and new instances both run. Anything the old one saves after the new one has restored is lost. Nothing is corrupted.
- If an instance crashes outright, up to the last second of writes can be lost. A normal stop backs up everything first.
- The bucket keeps every backup file (old ones aren't cleaned up; see `docker/litestream.yml`). They're a few KB each, so this costs very little.
- Each service runs at most one instance, and the CPU stays on while an instance is up so backups run between requests. You pay for an instance for as long as it's running, including up to about 15 minutes idle before Cloud Run stops it.
- **Resetting an environment** (DEV shown): stop the service before touching its backup. If the folder is deleted while an instance is running and that instance saves anything afterwards, the backup is left incomplete, and from then on every new instance starts empty without any error.
  ```bash
  gcloud run services delete fakejet-dev --region australia-southeast1
  sleep 30   # let the instance finish its last backup and stop
  gcloud storage rm -r gs://<project>-fakejet-db/dev
  npm run deploy:dev
  ```
  The same steps fix an environment that has stopped keeping its data.
- A local `docker run` of the image skips Litestream unless `LITESTREAM_REPLICA_URL` is set, so its data goes when the container stops.

## Tests
Tests are located inside the playwright directory. See [playwright/README.md](playwright/README.md) for running them against each environment.