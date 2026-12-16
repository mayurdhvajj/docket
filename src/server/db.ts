import "server-only";

// The owner's workspace and the webhook log, stored in the main database (see sql.ts).
//  - workspace: the business's whole state as JSON, with a version number for safe concurrent writes
//  - events:    every webhook received, for debugging and to ignore duplicates Meta re-sends

import { getDb } from "./sql";
import { emptyState, STATE_VERSION } from "@/lib/empty";
import type { State } from "@/lib/types";

const WS = "main";

export async function loadWorkspace(): Promise<{ state: State; version: number }> {
  const db = await getDb();
  const rows = await db.query<{ state: string; version: number }>("SELECT state, version FROM workspace WHERE id = ?", [WS]);
  if (!rows[0]) {
    const state = emptyState();
    await db.query("INSERT INTO workspace (id, state, version, updated_at) VALUES (?, ?, 0, ?) ON CONFLICT (id) DO NOTHING", [WS, JSON.stringify(state), new Date().toISOString()]);
    return loadWorkspaceAgain(state);
  }
  const state = JSON.parse(rows[0].state) as State;
  if (state.version !== STATE_VERSION) state.version = STATE_VERSION;
  return { state, version: Number(rows[0].version) };
}

/** After creating the row (or losing the race to another request that did), read what is stored. */
async function loadWorkspaceAgain(fallback: State) {
  const db = await getDb();
  const rows = await db.query<{ state: string; version: number }>("SELECT state, version FROM workspace WHERE id = ?", [WS]);
  return rows[0] ? { state: JSON.parse(rows[0].state) as State, version: Number(rows[0].version) } : { state: fallback, version: 0 };
}

export async function workspaceVersion(): Promise<number> {
  const db = await getDb();
  const rows = await db.query<{ version: number }>("SELECT version FROM workspace WHERE id = ?", [WS]);
  return Number(rows[0]?.version ?? 0);
}

/** Save only if nobody else saved since we loaded. Returns the new version, or null on conflict. */
export async function saveWorkspace(state: State, expectedVersion: number): Promise<number | null> {
  const db = await getDb();
  const rows = await db.query<{ version: number }>(
    "UPDATE workspace SET state = ?, version = version + 1, updated_at = ? WHERE id = ? AND version = ? RETURNING version",
    [JSON.stringify(state), new Date().toISOString(), WS, expectedVersion],
  );
  return rows[0] ? Number(rows[0].version) : null;
}

/** Record a webhook event. Returns false if this id was already recorded (a duplicate delivery). */
export async function recordEvent(id: string, source: string, kind: string, payload: unknown): Promise<boolean> {
  const db = await getDb();
  const rows = await db.query("INSERT INTO events (id, source, kind, received_at, payload) VALUES (?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING RETURNING id", [
    id, source, kind, new Date().toISOString(), JSON.stringify(payload),
  ]);
  return rows.length === 1;
}

export async function recentEvents(source: string, limit = 8) {
  const db = await getDb();
  return db.query<{ id: string; kind: string; received_at: string }>("SELECT id, kind, received_at FROM events WHERE source = ? ORDER BY received_at DESC LIMIT ?", [source, limit]);
}
