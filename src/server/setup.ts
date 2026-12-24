import "server-only";

// First-time setup: creates the first business, its login and its WhatsApp number. Works once, then closes for good.
// More businesses will join through Meta's own sign-up window, once Docket is an approved Tech Provider.

import { randomUUID } from "node:crypto";
import { hashPassword } from "./auth";
import { getDb } from "./sql";

const FLAG = "setup-done";

export async function setupOpen() {
  if ((process.env.DOCKET_SETUP_CODE?.trim().length ?? 0) < 16) return false;
  return !(await (await getDb()).query("SELECT name FROM flags WHERE name = ?", [FLAG])).length;
}

export async function createFirstBusiness(i: { business: string; email: string; password: string; phoneNumberId: string; wabaId: string; displayPhone: string | null }) {
  const db = await getDb();
  const password = await hashPassword(i.password);
  const now = new Date().toISOString();
  // Two people pressing the button at once: only one gets the flag.
  if (!(await db.query("INSERT INTO flags (name, at) VALUES (?, ?) ON CONFLICT DO NOTHING RETURNING name", [FLAG, now])).length) return null;
  const business = randomUUID(), user = randomUUID(), channel = randomUUID();
  try {
    await db.query("INSERT INTO businesses (id, name, created_at) VALUES (?, ?, ?)", [business, i.business, now]);
    await db.query("INSERT INTO users (id, business_id, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)", [user, business, i.email, password, now]);
    await db.query("INSERT INTO channels (id, business_id, phone_number_id, waba_id, display_phone, created_at) VALUES (?, ?, ?, ?, ?, ?)", [channel, business, i.phoneNumberId, i.wabaId, i.displayPhone, now]);
  } catch (e) {
    // Undo a half-finished setup so it can be tried again.
    await db.query("DELETE FROM users WHERE id = ?", [user]);
    await db.query("DELETE FROM businesses WHERE id = ?", [business]);
    await db.query("DELETE FROM flags WHERE name = ?", [FLAG]);
    throw e;
  }
  return user;
}
