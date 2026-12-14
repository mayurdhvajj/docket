import "server-only";

// Waitlist and sign-up requests from the website.
// Production: Turso (hosted SQLite, free tier) via TURSO_DATABASE_URL + TURSO_AUTH_TOKEN.
// Development without those: a local SQLite file in DOCKET_DATA_DIR (.data/leads.db).
// Serverless hosts can't keep local files, so set the Turso variables before deploying.

import { createClient, type Client } from "@libsql/client/web";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { config } from "./config";

export type Lead = {
  id: string;
  kind: "waitlist" | "signup";
  created_at: string;
  updated_at: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  business: string | null;
  category: string | null;
  city: string | null;
  channels: string | null;
  volume: string | null;
  message: string | null;
  source: string | null;
  /** Google account id when the person used "Continue with Google". */
  google_id: string | null;
  /** "google" when the email was verified by Google sign-in. */
  verified: string | null;
};
export type LeadInput = Partial<Omit<Lead, "id" | "created_at" | "updated_at">> & { kind: Lead["kind"] };

const SCHEMA = `CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  name TEXT, email TEXT, phone TEXT, business TEXT, category TEXT, city TEXT,
  channels TEXT, volume TEXT, message TEXT, source TEXT
)`;
const COLS = ["name", "email", "phone", "business", "category", "city", "channels", "volume", "message", "source", "google_id", "verified"] as const;
// Columns added after the first version; added to existing tables on startup.
const ADDED = ["google_id TEXT", "verified TEXT"];

type Exec = { run(sql: string, args: (string | null)[]): Promise<void>; all<T>(sql: string, args: (string | null)[]): Promise<T[]> };

let exec: Promise<Exec> | undefined;

function connect(): Promise<Exec> {
  if (exec) return exec;
  const url = process.env.TURSO_DATABASE_URL?.trim();
  exec = (async () => {
    if (url) {
      const client: Client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN?.trim() });
      await client.execute(SCHEMA);
      for (const col of ADDED) await client.execute(`ALTER TABLE leads ADD COLUMN ${col}`).catch(() => {}); // already there
      return {
        async run(sql, args) { await client.execute({ sql, args }); },
        async all<T>(sql: string, args: (string | null)[]) { return (await client.execute({ sql, args })).rows as unknown as T[]; },
      };
    }
    const dir = path.resolve(/* turbopackIgnore: true */ process.cwd(), config.dataDir());
    mkdirSync(dir, { recursive: true });
    const db = new DatabaseSync(path.join(dir, "leads.db"));
    db.exec(SCHEMA);
    for (const col of ADDED) try { db.exec(`ALTER TABLE leads ADD COLUMN ${col}`); } catch { /* already there */ }
    return {
      async run(sql, args) { db.prepare(sql).run(...args); },
      async all<T>(sql: string, args: (string | null)[]) { return db.prepare(sql).all(...args) as T[]; },
    };
  })();
  exec.catch(() => (exec = undefined)); // retry the connection next time
  return exec;
}

export const leadStore = () => (process.env.TURSO_DATABASE_URL ? "Turso" : "local file");

/** Save a lead. The same phone or email for the same kind updates the earlier entry instead of duplicating it. */
export async function saveLead(input: LeadInput): Promise<"created" | "updated"> {
  const db = await connect();
  const now = new Date().toISOString();
  const existing = await db.all<{ id: string }>(
    "SELECT id FROM leads WHERE kind = ? AND ((phone IS NOT NULL AND phone = ?) OR (email IS NOT NULL AND email = ?)) LIMIT 1",
    [input.kind, input.phone ?? null, input.email ?? null],
  );
  const vals = COLS.map((c) => input[c] ?? null);
  if (existing[0]) {
    await db.run(`UPDATE leads SET ${COLS.map((c) => `${c} = COALESCE(?, ${c})`).join(", ")}, updated_at = ? WHERE id = ?`, [...vals, now, existing[0].id]);
    return "updated";
  }
  await db.run(`INSERT INTO leads (id, kind, created_at, updated_at, ${COLS.join(", ")}) VALUES (?, ?, ?, ?, ${COLS.map(() => "?").join(", ")})`, [randomUUID(), input.kind, now, now, ...vals]);
  return "created";
}

export async function listLeads(): Promise<Lead[]> {
  const db = await connect();
  return db.all<Lead>("SELECT * FROM leads ORDER BY created_at DESC LIMIT 2000", []);
}

export async function deleteLead(id: string) {
  const db = await connect();
  await db.run("DELETE FROM leads WHERE id = ?", [id]);
}
