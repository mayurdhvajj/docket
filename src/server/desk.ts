import "server-only";

// The shop's own settings: how much Docket may do, its rules, notes about the shop, and the catalogue.

import { randomUUID } from "node:crypto";
import { DEFAULT_RULES, MAX_NOTES, MODES, RULE_LIMITS, validUpi, type Item, type Mode, type Rules, type Settings } from "@/lib/desk";
import { hasAi } from "./sarvam";
import { getDb } from "./sql";

export async function getSettings(business: string): Promise<Settings> {
  const [b] = await (await getDb()).query<{ ai_on: number | null; ai_mode: string | null; rules: string | null; about: string | null }>("SELECT ai_on, ai_mode, rules, about FROM businesses WHERE id = ?", [business]);
  const chosen: Mode = b?.ai_mode && Object.hasOwn(MODES, b.ai_mode) ? (b.ai_mode as Mode) : !b?.ai_mode && b?.ai_on === 1 ? "copilot" : "off";
  return { mode: hasAi() ? chosen : "off", rules: { ...DEFAULT_RULES, ...(b?.rules ? JSON.parse(b.rules) : {}) }, about: b?.about ?? "", canAi: hasAi() };
}

export const setMode = async (business: string, mode: Mode) => { await (await getDb()).query("UPDATE businesses SET ai_mode = ? WHERE id = ?", [mode, business]); };
export const setAbout = async (business: string, about: string) => { await (await getDb()).query("UPDATE businesses SET about = ? WHERE id = ?", [about, business]); };

/** Adds lines to the shop's notes in one step, so nothing typed elsewhere is lost. The same lines are never added twice. */
export async function addAbout(business: string, lines: string) {
  const r = await (await getDb()).query(
    `UPDATE businesses SET about = COALESCE(NULLIF(about, '') || CAST(? AS TEXT), CAST(? AS TEXT))
     WHERE id = ? AND LENGTH(COALESCE(about, '')) + CAST(? AS INTEGER) <= ${MAX_NOTES} AND REPLACE(COALESCE(about, ''), CAST(? AS TEXT), '') = COALESCE(about, '') RETURNING id`,
    ["\n" + lines, lines, business, lines.length + 1, lines],
  );
  return r.length > 0;
}

/** Returns what's wrong, or null once saved. */
export async function setRules(business: string, input: Record<string, unknown>): Promise<string | null> {
  const rules = { ...DEFAULT_RULES } as Rules;
  for (const [k, [min, max]] of Object.entries(RULE_LIMITS) as [keyof typeof RULE_LIMITS, [number, number]][]) {
    const v = input[k];
    if (!Number.isInteger(v) || (v as number) < min || (v as number) > max) return `Use whole numbers in every rule, up to ${max.toLocaleString("en-IN")}.`;
    rules[k] = v as number;
  }
  rules.upi = typeof input.upi === "string" ? input.upi.trim() : "";
  rules.voice = input.voice !== false;
  if (rules.upi && !validUpi(rules.upi)) return "That UPI ID doesn't look right. It should be like name@bank.";
  await (await getDb()).query("UPDATE businesses SET rules = ? WHERE id = ?", [JSON.stringify(rules), business]);
  return null;
}

export const listItems = async (business: string) => (await getDb()).query<Item>("SELECT id, name, price, cost, prep, needs, available FROM catalogue WHERE business_id = ? ORDER BY name", [business]);

const whole = (v: unknown, min: number, max: number) => (Number.isInteger(v) && (v as number) >= min && (v as number) <= max ? (v as number) : null);

/** Adds items, or updates the ones with the same id or name. All or nothing is checked before anything is saved. */
export async function saveItems(business: string, input: unknown): Promise<string | null> {
  if (!Array.isArray(input) || !input.length || input.length > 500) return "Add between 1 and 500 items at a time.";
  const clean: (Omit<Item, "id"> & { id: string | null })[] = [];
  for (const [i, raw] of input.entries()) {
    const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const name = typeof o.name === "string" ? o.name.replace(/\s+/g, " ").trim().slice(0, 120) : "";
    const price = whole(o.price, 1, 10_000_000), cost = whole(o.cost, 0, 10_000_000), prep = o.prep == null ? null : whole(o.prep, 0, 90);
    const at = name || `Item ${i + 1}`;
    if (!name) return `${at} has no name.`;
    if (price === null) return `${at} needs a selling price in whole rupees.`;
    if (cost === null) return `${at} needs your cost in whole rupees.`;
    if (o.prep != null && prep === null) return `${at}: days to make should be 0 to 90.`;
    clean.push({ id: typeof o.id === "string" ? o.id : null, name, price, cost, prep, needs: typeof o.needs === "string" ? o.needs.replace(/\s+/g, " ").trim().slice(0, 300) || null : null, available: o.available === 0 || o.available === false ? 0 : 1 });
  }
  const db = await getDb();
  if (new Set(clean.map((c) => c.name.toLowerCase())).size !== clean.length) return "Two items have the same name.";
  for (const c of clean) {
    const at = [c.name, c.price, c.cost, c.prep, c.needs, c.available];
    if (c.id) {
      const [taken] = await db.query("SELECT id FROM catalogue WHERE business_id = ? AND name = ? AND id <> ?", [business, c.name, c.id]);
      if (taken) return `You already have an item called ${c.name}.`;
      const done = await db.query("UPDATE catalogue SET name = ?, price = ?, cost = ?, prep = ?, needs = ?, available = ? WHERE id = ? AND business_id = ? RETURNING id", [...at, c.id, business]);
      if (!done.length) return "That item wasn't found.";
    } else {
      await db.query(
        `INSERT INTO catalogue (id, business_id, name, price, cost, prep, needs, available, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (business_id, name) DO UPDATE SET price = excluded.price, cost = excluded.cost, prep = excluded.prep, needs = excluded.needs, available = excluded.available`,
        [randomUUID(), business, ...at, new Date().toISOString()],
      );
    }
  }
  return null;
}
export const removeItem = async (business: string, id: string) => { await (await getDb()).query("DELETE FROM catalogue WHERE id = ? AND business_id = ?", [id, business]); };
export const aiOn = async (business: string) => (await getSettings(business)).mode !== "off";
