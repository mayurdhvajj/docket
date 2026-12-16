import "server-only";

// Waitlist and sign-up requests from the website, including "Continue with Google" sign-ins.
// Stored in the main database (Neon Postgres in production, a local file in development).

import { randomUUID } from "node:crypto";
import { dbLabel, getDb } from "./sql";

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

const COLS = ["name", "email", "phone", "business", "category", "city", "channels", "volume", "message", "source", "google_id", "verified"] as const;

export const leadStore = dbLabel;

/** Save a lead. The same phone or email for the same kind updates the earlier entry instead of duplicating it. */
export async function saveLead(input: LeadInput): Promise<"created" | "updated"> {
  const db = await getDb();
  const now = new Date().toISOString();
  const existing = await db.query<{ id: string }>(
    "SELECT id FROM leads WHERE kind = ? AND ((phone IS NOT NULL AND phone = ?) OR (email IS NOT NULL AND email = ?)) LIMIT 1",
    [input.kind, input.phone ?? null, input.email ?? null],
  );
  const vals = COLS.map((c) => input[c] ?? null);
  if (existing[0]) {
    await db.query(`UPDATE leads SET ${COLS.map((c) => `${c} = COALESCE(?, ${c})`).join(", ")}, updated_at = ? WHERE id = ?`, [...vals, now, existing[0].id]);
    return "updated";
  }
  await db.query(`INSERT INTO leads (id, kind, created_at, updated_at, ${COLS.join(", ")}) VALUES (?, ?, ?, ?, ${COLS.map(() => "?").join(", ")})`, [randomUUID(), input.kind, now, now, ...vals]);
  return "created";
}

export async function listLeads(): Promise<Lead[]> {
  const db = await getDb();
  return db.query<Lead>("SELECT * FROM leads ORDER BY created_at DESC LIMIT 2000");
}

export async function deleteLead(id: string) {
  const db = await getDb();
  await db.query("DELETE FROM leads WHERE id = ?", [id]);
}
