import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { randomInt, randomUUID } from "node:crypto";
import { COUNTRIES } from "./countries";
import { POPULAR_DESTINATIONS_SEED } from "./popular-destinations";
import type { Country, PopularDestinationGroup, QuoteRecord, UserRecord } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "fakejet.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS countries (
  name TEXT PRIMARY KEY,
  region TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS popular_destinations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  group_name TEXT NOT NULL,
  group_position INTEGER NOT NULL,
  position INTEGER NOT NULL,
  country_name TEXT NOT NULL REFERENCES countries(name),
  label TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS quotes (
  id TEXT PRIMARY KEY,
  trip_type TEXT NOT NULL,
  destination TEXT REFERENCES countries(name),
  max_trip_days INTEGER,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  traveller_age INTEGER NOT NULL,
  traveller_ages TEXT,
  promo_code TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  plan_code TEXT,
  excess INTEGER,
  total_price_cents INTEGER,
  reference TEXT UNIQUE,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  saved_at TEXT,
  user_id TEXT REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
`;

/**
 * Databases created when countries were identified by a code can't be used as they are. Drops the tables that held
 * codes, including every quote, so they're created again. User accounts are kept.
 */
function dropCountryCodeTables(db: DatabaseSync) {
  const columns = db.prepare("PRAGMA table_info(countries)").all() as { name: string }[];
  if (!columns.some((c) => c.name === "code")) return;
  db.exec("BEGIN; DROP TABLE quotes; DROP TABLE IF EXISTS popular_destinations; DROP TABLE countries; COMMIT;");
}

/** Adds the column for several travellers to a quotes table created before it existed. Its quotes are kept. */
function addTravellerAges(db: DatabaseSync) {
  const columns = db.prepare("PRAGMA table_info(quotes)").all() as { name: string }[];
  if (!columns.some((c) => c.name === "traveller_ages")) db.exec("ALTER TABLE quotes ADD COLUMN traveller_ages TEXT");
}

function open(): DatabaseSync {
  mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  // On Cloud Run, Litestream (docker/entrypoint.sh) briefly locks the database to back it up. Wait for it rather
  // than failing the write.
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA journal_mode = WAL;");
  dropCountryCodeTables(db);
  db.exec(SCHEMA);
  addTravellerAges(db);
  db.exec("CREATE INDEX IF NOT EXISTS quotes_user_id ON quotes(user_id)");
  // Add any seed countries the database doesn't have yet, so existing databases pick up new ones.
  const insertCountry = db.prepare("INSERT OR IGNORE INTO countries (name, region) VALUES (?, ?)");
  db.exec("BEGIN");
  for (const c of COUNTRIES) insertCountry.run(c.name, c.region);
  db.exec("COMMIT");
  // The popular list is seeded once; after that the table is the configuration.
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM popular_destinations").get() as { n: number };
  if (n === 0) {
    const insert = db.prepare(
      "INSERT INTO popular_destinations (group_name, group_position, position, country_name, label) VALUES (?, ?, ?, ?, ?)",
    );
    db.exec("BEGIN");
    POPULAR_DESTINATIONS_SEED.forEach((g, gi) =>
      g.items.forEach((item, i) => insert.run(g.group, gi, i, item.name, item.label ?? item.name)),
    );
    db.exec("COMMIT");
  }
  return db;
}

/** Bump when the schema or seeding changes, so a connection kept across dev hot reloads is set up again. */
const SETUP_VERSION = 6;

// Reuse one connection across dev hot reloads.
const globalForDb = globalThis as unknown as { fakejetDb?: DatabaseSync; fakejetDbVersion?: number };

export function db(): DatabaseSync {
  if (!globalForDb.fakejetDb || globalForDb.fakejetDbVersion !== SETUP_VERSION) {
    globalForDb.fakejetDb?.close();
    globalForDb.fakejetDb = open();
    globalForDb.fakejetDbVersion = SETUP_VERSION;
  }
  return globalForDb.fakejetDb;
}

/** Countries whose name matches `q`. `exclude` is a list of names in lower case. */
export function searchCountries(q: string, exclude: string[], limit = 8): Country[] {
  const term = q.trim().toLowerCase();
  if (!term) return [];
  const all = db().prepare("SELECT name, region FROM countries ORDER BY name").all() as unknown as Country[];
  const candidates = all.filter((c) => !exclude.includes(c.name.toLowerCase()));
  const prefix = candidates.filter((c) => c.name.toLowerCase().startsWith(term));
  const contains = candidates.filter(
    (c) => !c.name.toLowerCase().startsWith(term) && c.name.toLowerCase().includes(term),
  );
  return [...prefix, ...contains].slice(0, limit);
}

/** Every country, sorted by name: the "See region list" dropdown. `exclude` is a list of names in lower case. */
export function listCountries(exclude: string[]): Country[] {
  const all = db().prepare("SELECT name, region FROM countries ORDER BY name").all() as unknown as Country[];
  return all.filter((c) => !exclude.includes(c.name.toLowerCase()));
}

/** The popular destinations list, grouped by region, in display order. Rows whose country is missing are skipped. */
export function getPopularDestinations(): PopularDestinationGroup[] {
  const rows = db()
    .prepare(
      `SELECT p.group_name, p.label, c.name, c.region
       FROM popular_destinations p JOIN countries c ON c.name = p.country_name
       ORDER BY p.group_position, p.group_name, p.position, p.id`,
    )
    .all() as unknown as { group_name: string; label: string; name: string; region: Country["region"] }[];
  const groups: PopularDestinationGroup[] = [];
  for (const r of rows) {
    let group = groups.at(-1);
    if (group?.name !== r.group_name) {
      group = { name: r.group_name, destinations: [] };
      groups.push(group);
    }
    group.destinations.push({ label: r.label, country: { name: r.name, region: r.region } });
  }
  return groups;
}

export function getCountry(name: string | null | undefined): Country | null {
  if (!name) return null;
  return (db().prepare("SELECT name, region FROM countries WHERE name = ?").get(name) as unknown as Country) ?? null;
}

export type NewQuote = Pick<
  QuoteRecord,
  | "trip_type"
  | "destination"
  | "max_trip_days"
  | "start_date"
  | "end_date"
  | "promo_code"
> & { ages: number[] };

/** Creates a draft quote. `userId` is the logged-in user, if any, so it shows under their quotes. */
export function insertQuote(q: NewQuote, userId: string | null = null): string {
  const id = randomUUID();
  db()
    .prepare(
      `INSERT INTO quotes (id, trip_type, destination, max_trip_days,
        start_date, end_date, traveller_age, traveller_ages, promo_code, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      q.trip_type,
      q.destination,
      q.max_trip_days,
      q.start_date,
      q.end_date,
      q.ages[0],
      JSON.stringify(q.ages),
      q.promo_code,
      userId,
    );
  return id;
}

export function getQuote(id: string): QuoteRecord | null {
  return (db().prepare("SELECT * FROM quotes WHERE id = ?").get(id) as unknown as QuoteRecord) ?? null;
}

function newReference(): string {
  const exists = db().prepare("SELECT 1 FROM quotes WHERE reference = ?");
  for (;;) {
    const ref = `FJ-${randomInt(0, 1_000_000).toString().padStart(6, "0")}`;
    if (!exists.get(ref)) return ref;
  }
}

/** Saves a quote. A logged-in `userId` claims it if no one owns it yet, e.g. a quote started before logging in. */
export function saveQuote(
  id: string,
  s: { planCode: string; excess: number; totalPriceCents: number; firstName: string; lastName: string; email: string },
  userId: string | null = null,
): string {
  const reference = newReference();
  db()
    .prepare(
      `UPDATE quotes SET status = 'saved', plan_code = ?, excess = ?, total_price_cents = ?, reference = ?,
        first_name = ?, last_name = ?, email = ?, saved_at = datetime('now'), user_id = COALESCE(user_id, ?)
        WHERE id = ?`,
    )
    .run(s.planCode, s.excess, s.totalPriceCents, reference, s.firstName, s.lastName, s.email, userId, id);
  return reference;
}

export function findSavedQuote(reference: string, email: string): QuoteRecord | null {
  return (
    (db()
      .prepare("SELECT * FROM quotes WHERE reference = ? AND lower(email) = lower(?) AND status = 'saved'")
      .get(reference.trim().toUpperCase(), email.trim()) as unknown as QuoteRecord) ?? null
  );
}

/** A user's quotes, newest first. */
export function listQuotesForUser(userId: string): QuoteRecord[] {
  return db()
    .prepare("SELECT * FROM quotes WHERE user_id = ? ORDER BY COALESCE(saved_at, created_at) DESC, created_at DESC")
    .all(userId) as unknown as QuoteRecord[];
}

/** Creates a user. Returns null if the email is already registered (case ignored). */
export function insertUser(u: { email: string; passwordHash: string; firstName: string; lastName: string }): string | null {
  const id = randomUUID();
  const { changes } = db()
    .prepare(
      "INSERT INTO users (id, email, password_hash, first_name, last_name) VALUES (?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING",
    )
    .run(id, u.email, u.passwordHash, u.firstName, u.lastName);
  return changes === 1 ? id : null;
}

export function findUserByEmail(email: string): UserRecord | null {
  return (db().prepare("SELECT * FROM users WHERE email = ?").get(email.trim()) as unknown as UserRecord) ?? null;
}

/** Stores a session by the hash of its token, so a leaked database can't be used to log in. */
export function insertSession(tokenHash: string, userId: string, maxAgeSeconds: number) {
  const d = db();
  d.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')").run();
  d.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', ?))").run(
    tokenHash,
    userId,
    `+${maxAgeSeconds} seconds`,
  );
}

/** The user an unexpired session belongs to. */
export function findUserBySession(tokenHash: string): UserRecord | null {
  return (
    (db()
      .prepare(
        `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > datetime('now')`,
      )
      .get(tokenHash) as unknown as UserRecord) ?? null
  );
}

export function deleteSession(tokenHash: string) {
  db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}
