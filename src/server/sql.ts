import "server-only";

// One small database layer for the whole server.
//  - Production: PostgreSQL (Neon) when DATABASE_URL is set. Encrypted connection, pooled.
//  - Development without DATABASE_URL: a local SQLite file in DOCKET_DATA_DIR (.data/docket.db).
// Queries are written once with "?" placeholders and plain SQL that both databases understand.

import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { config } from "./config";

export type Row = Record<string, unknown>;
export type Db = {
  kind: "postgres" | "sqlite";
  /** Run a statement and return its rows (use RETURNING to get rows back from writes). */
  query<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
};

/** "?" → "$1, $2, …" for Postgres. Our SQL never contains a literal "?". */
const numbered = (sql: string) => {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
};

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS workspace (
    id TEXT PRIMARY KEY,
    state TEXT NOT NULL,
    version INTEGER NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    kind TEXT NOT NULL,
    received_at TEXT NOT NULL,
    payload TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS events_received ON events (source, received_at)`,
  `CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    name TEXT, email TEXT, phone TEXT, business TEXT, category TEXT, city TEXT,
    channels TEXT, volume TEXT, message TEXT, source TEXT,
    google_id TEXT, verified TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS leads_created ON leads (created_at)`,
];
// Columns added after a table first shipped (older local files may lack them).
const ADDED: [table: string, column: string][] = [
  ["leads", "google_id TEXT"],
  ["leads", "verified TEXT"],
];

function postgres(url: string): Db {
  const u = new URL(url);
  const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
  // Neon: always encrypted, with the server's certificate and hostname checked (verify-full).
  // A local test server has no TLS.
  if (local) u.searchParams.delete("sslmode");
  else u.searchParams.set("sslmode", "verify-full");
  const pool = new Pool({
    connectionString: u.toString(),
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
  pool.on("error", (e) => console.error("[docket] database connection error", e.message));
  return {
    kind: "postgres",
    async query<T>(sql: string, params: unknown[] = []) {
      return (await pool.query(numbered(sql), params)).rows as T[];
    },
  };
}

function sqlite(): Db {
  const dir = path.resolve(/* turbopackIgnore: true */ process.cwd(), config.dataDir());
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, "docket.db"));
  db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  return {
    kind: "sqlite",
    async query<T>(sql: string, params: unknown[] = []) {
      return db.prepare(sql).all(...(params as (string | number | null)[])) as T[];
    },
  };
}

let ready: Promise<Db> | undefined;

/** The database, with tables created on first use. */
export function getDb(): Promise<Db> {
  ready ??= (async () => {
    const url = process.env.DATABASE_URL?.trim();
    // Hosted servers (Vercel and similar) can't keep files, so a database is required there.
    if (!url && process.env.VERCEL)
      throw new Error("DATABASE_URL is not set. Add your Neon connection string to the host's environment variables and redeploy.");
    const db = url ? postgres(url) : sqlite();
    for (const s of SCHEMA) await db.query(s);
    for (const [table, col] of ADDED) {
      if (db.kind === "postgres") await db.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${col}`);
      else await db.query(`ALTER TABLE ${table} ADD COLUMN ${col}`).catch(() => {}); // already there
    }
    return db;
  })();
  ready.catch(() => (ready = undefined)); // try again on the next request
  return ready;
}

export const dbLabel = () => (process.env.DATABASE_URL?.trim() ? "Neon Postgres" : "local file");
