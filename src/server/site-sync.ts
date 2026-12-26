import "server-only";

// Keeps a shop's website and Docket the same. Docket sends every change to the address the shop gave, signed with
// the fingerprint of the shop's key, which both sides can work out. A change that doesn't arrive is sent again later.

import { createHmac } from "node:crypto";
import { lookup } from "node:dns";
import { request as http } from "node:http";
import { request as https } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import type { SiteLink } from "@/lib/inbox";
import { isClosed, type Stage } from "@/lib/orders";
import { moveOrder } from "./orders";
import { findPlaced, place, readPlaced, siteKey, SITE_STAGES } from "./site-orders";
import { getDb } from "./sql";

/* ---------- sending ---------- */

const inside = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]] as const) inside.addSubnet(net, bits, "ipv4");
/** Whether anyone on the internet can reach this address. Keeps Docket from being used to reach private networks. */
function isPublic(ip: string): boolean {
  if (isIP(ip) === 4) return !inside.check(ip, "ipv4");
  // Only ordinary IPv6 addresses, without the ranges that carry an IPv4 address inside.
  return isIP(ip) === 6 && /^[23]/.test(ip) && !/^(2002|2001:0?:|2001::|2001:db8)/i.test(ip);
}
/** For trying it out on this computer. Never on a hosted server. */
const localOk = () => process.env.DOCKET_LOCAL_SITES === "1" && !process.env.VERCEL;

/** The address as we keep it, or null if Docket shouldn't send anything there. */
export function siteAddress(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 500) return null;
  let u: URL;
  try { u = new URL(v.trim()); } catch { return null; }
  if (u.username || u.password) return null;
  u.hash = "";
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (localOk() && ["localhost", "127.0.0.1"].includes(host)) return u.href;
  return u.protocol === "https:" && (!u.port || u.port === "443") && host.includes(".") && !(isIP(host) && !isPublic(host)) ? u.href : null;
}

// The address is checked at the moment of connecting, so a name can't point somewhere else a second later.
const guarded: LookupFunction = (host, options, done) => lookup(host, { ...options, all: true }, (e, found) => {
  if (e) return done(e, "", 4);
  const good = localOk() ? found : found.filter((f) => isPublic(f.address));
  if (!good.length) return done(Object.assign(new Error("not a public address"), { code: "EPRIVATE" }), "", 4);
  if (options.all) done(null, good); else done(null, good[0].address, good[0].family);
});

class SiteError extends Error {}
const MOST = 4 * 1024 * 1024;

/** Sends one signed event and returns the website's answer. Never follows a redirect. */
async function send(url: string, secret: string, event: object, timeout: number): Promise<Record<string, unknown>> {
  const body = JSON.stringify(event), t = Math.floor(Date.now() / 1000);
  const headers = { "content-type": "application/json", "content-length": Buffer.byteLength(body), "user-agent": "Docket", "docket-signature": `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}` };
  const { status, text } = await new Promise<{ status: number; text: string }>((ok, fail) => {
    const no = (why: string) => fail(new SiteError(why));
    const req = (url.startsWith("https:") ? https : http)(url, { method: "POST", headers, lookup: guarded, signal: AbortSignal.timeout(timeout) }, (res) => {
      const parts: Buffer[] = [];
      let size = 0;
      res.on("data", (d: Buffer) => { size += d.length; if (size > MOST) { no("Your website's answer was too long."); req.destroy(); } else parts.push(d); });
      res.on("end", () => ok({ status: res.statusCode ?? 0, text: Buffer.concat(parts).toString("utf8") }));
      res.on("error", () => no("Your website stopped answering."));
    });
    req.on("error", (e) => no(e.name === "AbortError" || e.name === "TimeoutError" ? "Your website took too long to answer." : "Docket couldn't reach your website."));
    req.end(body);
  });
  if (status < 200 || status > 299) throw new SiteError(`Your website answered with status ${status}.`);
  try { const d = JSON.parse(text); return d && typeof d === "object" ? d : {}; } catch { return {}; }
}

/* ---------- connecting ---------- */

type Site = { site_key: string | null; site_url: string | null };
const siteOf = async (business: string) => (await (await getDb()).query<Site>("SELECT site_key, site_url FROM businesses WHERE id = ?", [business]))[0];

export async function siteLink(business: string, demo: boolean): Promise<SiteLink> {
  const [b] = await (await getDb()).query<{ url: string | null; error: string | null }>("SELECT site_url AS url, site_error AS error FROM businesses WHERE id = ?", [business]);
  return { key: await siteKey(business), url: b?.url ?? null, error: b?.error ?? null, demo };
}

/** Checks that the website answers, then sends changes there. An empty address stops it. Returns what's wrong, or null. */
export async function connectSite(business: string, input: unknown): Promise<string | null> {
  const db = await getDb();
  if (input === "") { await db.query("UPDATE businesses SET site_url = NULL, site_error = NULL WHERE id = ?", [business]); return null; }
  const url = siteAddress(input), s = await siteOf(business);
  if (!url) return "Use the full address on your website, starting with https://";
  if (!s?.site_key) return "Make a key first.";
  try { await send(url, s.site_key, { type: "ping" }, 10_000); } catch (e) { if (e instanceof SiteError) return e.message; throw e; }
  await db.query("UPDATE businesses SET site_url = ?, site_error = NULL WHERE id = ?", [url, business]);
  // Changes Docket had given up on get another chance.
  await db.query("UPDATE orders SET hook_due = ?, hook_tries = 0 WHERE business_id = ? AND external_id IS NOT NULL AND hook_tries > 0", [new Date().toISOString(), business]);
  return null;
}

/* ---------- telling the website about changes ---------- */

const MINUTE = 60_000, WAITS = [1, 5, 30, 120, 360, 720, 1440, 1440].map((m) => m * MINUTE);
const later = (ms: number) => new Date(Date.now() + ms).toISOString();
const finished = (v: unknown): v is Stage => v === "cancelled" || v === "returned" || v === "delivered";

/** Sends the changes that are due. Always sends how the order is now, so late or repeated messages do no harm. */
export async function tellWebsite(business: string): Promise<void> {
  const db = await getDb();
  const due = await db.query<{ id: string; external_id: string; hook_due: string; hook_tries: number | null; site_status: Stage | null }>("SELECT id, external_id, hook_due, hook_tries, site_status FROM orders WHERE business_id = ? AND hook_due IS NOT NULL AND hook_due <= ? ORDER BY hook_due LIMIT 10", [business, new Date().toISOString()]);
  if (!due.length) return;
  const s = await siteOf(business);
  if (!s?.site_url || !s.site_key) { await db.query("UPDATE orders SET hook_due = NULL WHERE business_id = ? AND hook_due IS NOT NULL", [business]); return; }
  await Promise.all(due.map(async (o) => {
    // Taken for a minute, so two servers don't send the same one.
    const mine = later(MINUTE), [got] = await db.query("UPDATE orders SET hook_due = ? WHERE id = ? AND hook_due = ? RETURNING id", [mine, o.id, o.hook_due]);
    if (!got) return;
    try {
      const order = await findPlaced(business, o.external_id), r = await send(s.site_url!, s.site_key!, { type: "order.updated", order, was: o.site_status }, 10_000);
      await db.query("UPDATE orders SET site_status = ? WHERE id = ?", [order?.status ?? null, o.id]);
      // Still waiting if the owner changed it again meanwhile.
      const [done] = await db.query("UPDATE orders SET hook_due = NULL, hook_tries = 0 WHERE id = ? AND hook_due = ? RETURNING id", [o.id, mine]);
      await db.query("UPDATE businesses SET site_error = NULL WHERE id = ? AND site_error IS NOT NULL", [business]);
      // The website may know better: the customer cancelled a moment ago.
      if (done && finished(r.status) && r.status !== order?.status) await changedOnSite(business, o.external_id, r.status, null);
    } catch (e) {
      const why = e instanceof SiteError ? e.message : "Something went wrong.", tries = (o.hook_tries ?? 0) + 1;
      if (!(e instanceof SiteError)) console.error("[docket] couldn't tell a website about an order", e);
      await db.query("UPDATE orders SET hook_due = ?, hook_tries = ? WHERE id = ? AND hook_due = ?", [tries > WAITS.length ? null : later(WAITS[tries - 1]), tries, o.id, mine]);
      await db.query("UPDATE businesses SET site_error = ? WHERE id = ?", [why, business]);
    }
  }));
}

/* ---------- the website tells us ---------- */

/** A change made on the website. Returns false if there is no such order. */
export async function changedOnSite(business: string, id: string, to: Stage | null, paid: number | null): Promise<boolean> {
  const db = await getDb();
  const [o] = await db.query<{ id: string; status: Stage }>("SELECT id, status FROM orders WHERE business_id = ? AND external_id = ?", [business, id]);
  if (!o) return false;
  if (paid !== null) await db.query("UPDATE orders SET paid = ?, updated_at = ? WHERE id = ?", [paid, new Date().toISOString(), o.id]);
  if (to) await db.query("UPDATE orders SET site_status = ? WHERE id = ?", [to, o.id]);
  if (to && to !== o.status) {
    await db.query("UPDATE orders SET hook_due = NULL WHERE id = ?", [o.id]); // the website's change is the newer one
    await moveOrder(business, o.id, to, true);
  }
  return true;
}

export type Fetched = { added: number; updated: number; skipped: string[]; next: string | null };
/** Asks the website for a page of its orders, oldest first, and adds the ones Docket doesn't have. */
export async function fetchOrders(business: string, cursor: string | null): Promise<Fetched | string> {
  const s = await siteOf(business);
  if (!s?.site_url || !s.site_key) return "Connect your website first.";
  let r: Record<string, unknown>;
  try { r = await send(s.site_url, s.site_key, { type: "orders.list", cursor }, 25_000); } catch (e) { if (e instanceof SiteError) return e.message; throw e; }
  if (!Array.isArray(r.orders) || r.orders.length > 100) return "Your website didn't send a list of up to 100 orders.";
  const out: Fetched = { added: 0, updated: 0, skipped: [], next: typeof r.next === "string" && r.next && r.next !== cursor ? r.next.slice(0, 500) : null };
  for (const raw of r.orders as Record<string, unknown>[]) {
    const o = readPlaced(raw);
    if (typeof o === "string") { if (out.skipped.length < 5) out.skipped.push(`${String(raw?.id ?? "?").slice(0, 100)}: ${o}`); continue; }
    const { order, created } = await place(business, o);
    if (created) out.added++;
    // Already here. Only an ending is taken over, in case that message got lost. Anything else may be newer in Docket.
    else if (finished(o.status) && !isClosed(order.status) && SITE_STAGES.includes(o.status)) { await changedOnSite(business, o.id, o.status, null); out.updated++; }
  }
  return out;
}
