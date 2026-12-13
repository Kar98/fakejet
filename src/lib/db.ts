import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { randomInt, randomUUID } from "node:crypto";
import { COUNTRIES } from "./countries";
import { POPULAR_DESTINATIONS_SEED } from "./popular-destinations";
import type { Country, PopularDestinationGroup, QuoteRecord } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "fakejet.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS countries (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  region TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS popular_destinations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  group_name TEXT NOT NULL,
  group_position INTEGER NOT NULL,
  position INTEGER NOT NULL,
  country_code TEXT NOT NULL REFERENCES countries(code),
  label TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS quotes (
  id TEXT PRIMARY KEY,
  trip_type TEXT NOT NULL,
  destination_code TEXT,
  residence_code TEXT,
  region TEXT,
  max_trip_days INTEGER,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  traveller_age INTEGER NOT NULL,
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
  saved_at TEXT
);
`;

function open(): DatabaseSync {
  mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec(SCHEMA);
  // Databases created before promo codes existed lack the column.
  const columns = db.prepare("PRAGMA table_info(quotes)").all() as { name: string }[];
  if (!columns.some((c) => c.name === "promo_code")) db.exec("ALTER TABLE quotes ADD COLUMN promo_code TEXT");
  // Add any seed countries the database doesn't have yet, so existing databases pick up new ones.
  const insertCountry = db.prepare("INSERT OR IGNORE INTO countries (code, name, region) VALUES (?, ?, ?)");
  db.exec("BEGIN");
  for (const c of COUNTRIES) insertCountry.run(c.code, c.name, c.region);
  db.exec("COMMIT");
  // The popular list is seeded once; after that the table is the configuration.
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM popular_destinations").get() as { n: number };
  if (n === 0) {
    const insert = db.prepare(
      "INSERT INTO popular_destinations (group_name, group_position, position, country_code, label) VALUES (?, ?, ?, ?, ?)",
    );
    db.exec("BEGIN");
    POPULAR_DESTINATIONS_SEED.forEach((g, gi) =>
      g.items.forEach((item, i) => insert.run(g.group, gi, i, item.code, item.label)),
    );
    db.exec("COMMIT");
  }
  return db;
}

/** Bump when the schema or seeding changes, so a connection kept across dev hot reloads is set up again. */
const SETUP_VERSION = 2;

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

export function searchCountries(q: string, exclude: string[], limit = 8): Country[] {
  const term = q.trim().toLowerCase();
  if (!term) return [];
  const all = db().prepare("SELECT code, name, region FROM countries ORDER BY name").all() as unknown as Country[];
  const candidates = all.filter((c) => !exclude.includes(c.code));
  const prefix = candidates.filter((c) => c.name.toLowerCase().startsWith(term));
  const contains = candidates.filter(
    (c) => !c.name.toLowerCase().startsWith(term) && c.name.toLowerCase().includes(term),
  );
  return [...prefix, ...contains].slice(0, limit);
}

/** The popular destinations list, grouped by region, in display order. Rows whose country is missing are skipped. */
export function getPopularDestinations(): PopularDestinationGroup[] {
  const rows = db()
    .prepare(
      `SELECT p.group_name, p.label, c.code, c.name, c.region
       FROM popular_destinations p JOIN countries c ON c.code = p.country_code
       ORDER BY p.group_position, p.group_name, p.position, p.id`,
    )
    .all() as unknown as { group_name: string; label: string; code: string; name: string; region: Country["region"] }[];
  const groups: PopularDestinationGroup[] = [];
  for (const r of rows) {
    let group = groups.at(-1);
    if (group?.name !== r.group_name) {
      group = { name: r.group_name, destinations: [] };
      groups.push(group);
    }
    group.destinations.push({ label: r.label, country: { code: r.code, name: r.name, region: r.region } });
  }
  return groups;
}

export function getCountry(code: string | null | undefined): Country | null {
  if (!code) return null;
  return (db().prepare("SELECT code, name, region FROM countries WHERE code = ?").get(code) as unknown as Country) ?? null;
}

export type NewQuote = Pick<
  QuoteRecord,
  | "trip_type"
  | "destination_code"
  | "residence_code"
  | "region"
  | "max_trip_days"
  | "start_date"
  | "end_date"
  | "traveller_age"
  | "promo_code"
>;

export function insertQuote(q: NewQuote): string {
  const id = randomUUID();
  db()
    .prepare(
      `INSERT INTO quotes (id, trip_type, destination_code, residence_code, region, max_trip_days,
        start_date, end_date, traveller_age, promo_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      q.trip_type,
      q.destination_code,
      q.residence_code,
      q.region,
      q.max_trip_days,
      q.start_date,
      q.end_date,
      q.traveller_age,
      q.promo_code,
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

export function saveQuote(
  id: string,
  s: { planCode: string; excess: number; totalPriceCents: number; firstName: string; lastName: string; email: string },
): string {
  const reference = newReference();
  db()
    .prepare(
      `UPDATE quotes SET status = 'saved', plan_code = ?, excess = ?, total_price_cents = ?, reference = ?,
        first_name = ?, last_name = ?, email = ?, saved_at = datetime('now') WHERE id = ?`,
    )
    .run(s.planCode, s.excess, s.totalPriceCents, reference, s.firstName, s.lastName, s.email, id);
  return reference;
}

export function findSavedQuote(reference: string, email: string): QuoteRecord | null {
  return (
    (db()
      .prepare("SELECT * FROM quotes WHERE reference = ? AND lower(email) = lower(?) AND status = 'saved'")
      .get(reference.trim().toUpperCase(), email.trim()) as unknown as QuoteRecord) ?? null
  );
}
