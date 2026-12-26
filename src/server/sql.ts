import "server-only";

// One small database layer for the whole server.
//  - Production: PostgreSQL (Neon) when DATABASE_URL is set. Encrypted connection, pooled.
//  - Development without DATABASE_URL: a local SQLite file (.data/docket.db).
// Queries are written once with "?" placeholders and plain SQL that both databases understand.

import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { Pool } from "pg";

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

  // --- The app. Every business's rows carry business_id, and every query filters on it. ---
  `CREATE TABLE IF NOT EXISTS businesses (id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses (id),
    email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users (id), expires_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS attempts (name TEXT NOT NULL, at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS attempts_name ON attempts (name, at)`,
  `CREATE TABLE IF NOT EXISTS flags (name TEXT PRIMARY KEY, at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS channels (
    id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses (id),
    phone_number_id TEXT NOT NULL UNIQUE, waba_id TEXT NOT NULL, display_phone TEXT, created_at TEXT NOT NULL
  )`,
  // A customer may have a phone, a WhatsApp user id, or both: people with usernames can hide their number.
  `CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses (id), channel_id TEXT NOT NULL REFERENCES channels (id),
    phone TEXT, wa_user_id TEXT, name TEXT, read_at TEXT, created_at TEXT NOT NULL,
    UNIQUE (channel_id, phone), UNIQUE (channel_id, wa_user_id)
  )`,
  `CREATE INDEX IF NOT EXISTS conversations_business ON conversations (business_id)`,
  `CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses (id), channel_id TEXT NOT NULL REFERENCES channels (id),
    conversation_id TEXT NOT NULL REFERENCES conversations (id),
    wamid TEXT, direction TEXT NOT NULL, type TEXT NOT NULL, body TEXT NOT NULL, media_id TEXT,
    error TEXT, sent_at TEXT NOT NULL, received_at TEXT NOT NULL,
    UNIQUE (channel_id, wamid)
  )`,
  `CREATE INDEX IF NOT EXISTS messages_conversation ON messages (conversation_id, sent_at)`,
  // Delivery updates live apart from messages because Meta can report one before we have saved the message's id.
  `CREATE TABLE IF NOT EXISTS message_status (
    channel_id TEXT NOT NULL REFERENCES channels (id), wamid TEXT NOT NULL, status TEXT NOT NULL, step INTEGER NOT NULL, error TEXT,
    PRIMARY KEY (channel_id, wamid)
  )`,
  // Our copy of photos, voice notes and small files, because Meta deletes them after 7 days. data is base64.
  `CREATE TABLE IF NOT EXISTS files (message_id TEXT PRIMARY KEY REFERENCES messages (id), mime TEXT NOT NULL, data TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses (id), conversation_id TEXT NOT NULL REFERENCES conversations (id),
    number INTEGER NOT NULL, status TEXT NOT NULL,
    product TEXT, quantity INTEGER, details TEXT, due TEXT, budget INTEGER, address TEXT, total INTEGER,
    reply TEXT, read_upto TEXT, edited INTEGER NOT NULL,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL, confirmed_at TEXT, closed_at TEXT,
    UNIQUE (business_id, number)
  )`,
  // An earlier version allowed one open order per customer.
  `DROP INDEX IF EXISTS orders_open`,
  `CREATE INDEX IF NOT EXISTS orders_conversation ON orders (conversation_id)`,
  `CREATE TABLE IF NOT EXISTS catalogue (
    id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses (id), name TEXT NOT NULL,
    price INTEGER NOT NULL, cost INTEGER NOT NULL, prep INTEGER, needs TEXT, available INTEGER NOT NULL, created_at TEXT NOT NULL,
    UNIQUE (business_id, name)
  )`,
  // lines is JSON, copied from the catalogue so later price changes don't alter a quote someone already has.
  `CREATE TABLE IF NOT EXISTS quotes (
    id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses (id), order_id TEXT NOT NULL REFERENCES orders (id),
    token TEXT NOT NULL UNIQUE, revision INTEGER NOT NULL, status TEXT NOT NULL, lines TEXT NOT NULL,
    discount INTEGER NOT NULL, delivery INTEGER NOT NULL, total INTEGER NOT NULL, cost INTEGER NOT NULL, due TEXT,
    created_at TEXT NOT NULL, sent_at TEXT, accepted_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS quotes_order ON quotes (order_id)`,
  `CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses (id), order_id TEXT NOT NULL REFERENCES orders (id),
    title TEXT NOT NULL, due TEXT NOT NULL, done_at TEXT, UNIQUE (order_id, title)
  )`,
  // What happened to a chat and its order, and whether Docket, the owner or the customer did it.
  // Not called "events": the first version of Docket left a table with that name in the live database.
  `CREATE TABLE IF NOT EXISTS chat_history (
    id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses (id), conversation_id TEXT NOT NULL REFERENCES conversations (id),
    who TEXT NOT NULL, what TEXT NOT NULL, at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS chat_history_conversation ON chat_history (conversation_id, at)`,
  // Calls with Docket in the last two days: whose they are, until when, and the last few questions. id is the fingerprint of the call's code.
  `CREATE TABLE IF NOT EXISTS voice_calls (id TEXT PRIMARY KEY, business_id TEXT NOT NULL, demo INTEGER NOT NULL, day TEXT NOT NULL, ends_at TEXT NOT NULL, turns TEXT NOT NULL)`,
];
// Columns added after a table first shipped (older local files may lack them).
const ADDED: [table: string, column: string][] = [
  ["leads", "google_id TEXT"],
  ["leads", "verified TEXT"],
  ["messages", "transcript TEXT"],
  ["businesses", "ai_on INTEGER"], // replaced by ai_mode, still read for businesses that switched AI on earlier
  ["businesses", "ai_mode TEXT"],
  ["businesses", "rules TEXT"],
  ["businesses", "demo_until TEXT"], // set only for a visitor's temporary demo shop
  ["businesses", "about TEXT"],
  ["businesses", "voice_id TEXT"], // the shop's own voice, saved at Sarvam
  ["businesses", "voice_name TEXT"],
  ["businesses", "voice_made INTEGER"], // 1 when Docket made it, so Docket also deletes it
  ["businesses", "voice_agreed TEXT"], // when the owner said they may use this voice
  ["businesses", "site_key TEXT"], // fingerprint of the key the shop's website sends orders with
  ["businesses", "site_key_end TEXT"],
  ["businesses", "site_key_at TEXT"],
  ["businesses", "site_url TEXT"], // where changes to website orders are sent
  ["businesses", "site_error TEXT"], // why the last change didn't arrive
  ["conversations", "email TEXT"], // only for customers from the shop's website
  ["conversations", "ai_paused INTEGER"],
  ["conversations", "draft TEXT"],
  ["messages", "by_ai INTEGER"],
  ["orders", "paid INTEGER"],
  ["orders", "since TEXT"], // when the messages about this order start, if it began while another was still open. Orders split from one message share it
  ["orders", "part INTEGER"], // tells apart the orders one customer is discussing at the same time, from 0
  ["orders", "personal TEXT"], // what the customer filled in on the website, such as a gift message
  ["orders", "hook_due TEXT"], // when to next tell the website about a change. Null when it knows
  ["orders", "hook_tries INTEGER"],
  ["orders", "site_status TEXT"], // the status the website last knew
  ["orders", "undo TEXT"], // how the order was before the last move, for the Undo button
  ["orders", "external_id TEXT"], // the website's own order number. Null for orders from a chat
];
// These need the columns above. The first two stop two servers from adding the same enquiry or website order twice.
const LAST = [
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_part ON orders (conversation_id, COALESCE(part, 0)) WHERE closed_at IS NULL AND status IN ('new', 'quoted')`,
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_external ON orders (business_id, external_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS businesses_site_key ON businesses (site_key)`,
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
  const dir = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DOCKET_DATA_DIR || ".data");
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, "docket.db"));
  db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  return {
    kind: "sqlite",
    async query<T>(sql: string, params: unknown[] = []) {
      // Copied because node:sqlite's rows have no prototype, and React only passes ordinary objects to the browser.
      return db.prepare(sql).all(...(params as (string | number | null)[])).map((r) => ({ ...r })) as T[];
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
    if (db.kind === "postgres") {
      // Sent together, so a new server makes one trip to the database and either everything is created or nothing is.
      // The lock makes servers that start at the same moment take turns.
      await db.query(["SELECT pg_advisory_xact_lock(7301)", ...SCHEMA, ...ADDED.map(([table, col]) => `ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${col}`), ...LAST].join(";\n"));
      return db;
    }
    for (const s of SCHEMA) await db.query(s);
    for (const [table, col] of ADDED) await db.query(`ALTER TABLE ${table} ADD COLUMN ${col}`).catch(() => {}); // already there
    for (const s of LAST) await db.query(s);
    return db;
  })();
  ready.catch(() => (ready = undefined)); // try again on the next request
  return ready;
}

