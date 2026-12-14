import "server-only";

// Storage: one SQLite file (Node's built-in node:sqlite, no extra packages).
//  - workspace: the business's whole state as JSON, with a version number for safe concurrent writes
//  - events:    every webhook received (raw), for debugging and to ignore duplicates Meta re-sends
// Fine for one business on one server. For serverless hosting, swap this file for Postgres/Turso:
// the rest of the server only uses the functions exported here.

import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { config } from "./config";
import { emptyState, STATE_VERSION } from "@/lib/empty";
import type { State } from "@/lib/types";

let db: DatabaseSync | undefined;

function open() {
  if (db) return db;
  const dir = path.resolve(/* turbopackIgnore: true */ process.cwd(), config.dataDir());
  mkdirSync(dir, { recursive: true });
  db = new DatabaseSync(path.join(dir, "docket.db"));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS workspace (
      id TEXT PRIMARY KEY,
      state TEXT NOT NULL,
      version INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      kind TEXT NOT NULL,
      received_at TEXT NOT NULL,
      payload TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS events_received ON events(source, received_at);
  `);
  return db;
}

const WS = "main";

export function loadWorkspace(): { state: State; version: number } {
  const row = open().prepare("SELECT state, version FROM workspace WHERE id = ?").get(WS) as { state: string; version: number } | undefined;
  if (!row) {
    const state = emptyState();
    open().prepare("INSERT INTO workspace (id, state, version, updated_at) VALUES (?, ?, 0, ?)").run(WS, JSON.stringify(state), new Date().toISOString());
    return { state, version: 0 };
  }
  const state = JSON.parse(row.state) as State;
  if (state.version !== STATE_VERSION) state.version = STATE_VERSION;
  return { state, version: row.version };
}

export function workspaceVersion(): number {
  const row = open().prepare("SELECT version FROM workspace WHERE id = ?").get(WS) as { version: number } | undefined;
  return row?.version ?? 0;
}

/** Save only if nobody else saved since we loaded. Returns the new version, or null on conflict. */
export function saveWorkspace(state: State, expectedVersion: number): number | null {
  const r = open()
    .prepare("UPDATE workspace SET state = ?, version = version + 1, updated_at = ? WHERE id = ? AND version = ?")
    .run(JSON.stringify(state), new Date().toISOString(), WS, expectedVersion);
  return Number(r.changes) === 1 ? expectedVersion + 1 : null;
}

/** Record a webhook event. Returns false if this id was already recorded (a duplicate delivery). */
export function recordEvent(id: string, source: string, kind: string, payload: unknown): boolean {
  const r = open()
    .prepare("INSERT OR IGNORE INTO events (id, source, kind, received_at, payload) VALUES (?, ?, ?, ?, ?)")
    .run(id, source, kind, new Date().toISOString(), JSON.stringify(payload));
  return Number(r.changes) === 1;
}

export function recentEvents(source: string, limit = 8) {
  return open()
    .prepare("SELECT id, kind, received_at FROM events WHERE source = ? ORDER BY received_at DESC LIMIT ?")
    .all(source, limit) as { id: string; kind: string; received_at: string }[];
}
