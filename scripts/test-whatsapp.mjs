// End-to-end test of login, the WhatsApp webhook, the inbox, files, AI help and orders, against fake Meta and Sarvam servers on this computer.
// Never touches your real WhatsApp, tokens, Sarvam credits or database. Needs a build first:  npm run build && npm test
// Set TEST_DATABASE_URL to a throwaway LOCAL Postgres to run the same checks there.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";

/** A page without its styles, which are inside it and full of numbers. Data always has quotes in its braces and styles don't, so only styles go. */
const noStyles = (html) => html.replace(/unicode-range:[^;"}]*/g, "").replace(/[^"{}<>]*\{[^"{}<>]*\}/g, "");
const FIRST = Number(process.env.TEST_PORT) || 3221, PORT = FIRST, META = FIRST + 1, SARVAM = FIRST + 2, AI_KEY = "test-sarvam-key", VOICE_KEY = "test-voice-key", URL_ = `http://localhost:${PORT}`;
const SECRET = "test-app-secret", VERIFY = "test-verify-token", CODE = "test-setup-code-123456", TOKEN = "test-access-token", INSTA = "test-insta-token", INSTA_SECRET = "test-insta-secret", ACCOUNT = "17841400000000001";
const CONTACT = "hello.docket@example.com";
const PHONE_ID = "100000000000001", WABA = "200000000000001";
const PG = process.env.TEST_DATABASE_URL || "";
if (PG && !["localhost", "127.0.0.1"].includes(new URL(PG).hostname)) throw new Error("TEST_DATABASE_URL must be local");

/* ---------- fake Meta ---------- */
const calls = [];
let mode = "ok", insta = "ok", owns = "ok", igGone = false, n = 0;
const templates = [
  { name: "hello_world", language: "en_US", status: "APPROVED", components: [{ type: "HEADER", format: "TEXT", text: "Hi" }, { type: "BODY", text: "Welcome" }] },
  { name: "order_ready", language: "en", status: "APPROVED", components: [{ type: "BODY", text: "Hi {{1}}, order {{2}} is ready." }] },
  { name: "named", language: "en", status: "APPROVED", components: [{ type: "BODY", text: "Hi {{first_name}}" }] },
  { name: "with_photo", language: "en", status: "APPROVED", components: [{ type: "HEADER", format: "IMAGE" }, { type: "BODY", text: "Look" }] },
  { name: "pending", language: "en", status: "PENDING", components: [{ type: "BODY", text: "x" }] },
];
const meta = createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("latin1"), form = /multipart/.test(req.headers["content-type"] ?? "");
  const call = { method: req.method, url: req.url, auth: req.headers.authorization, form: form && raw, body: raw && !form ? (/urlencoded/.test(req.headers["content-type"] ?? "") ? Object.fromEntries(new URLSearchParams(raw)) : JSON.parse(Buffer.concat(chunks).toString("utf8"))) : null };
  calls.push(call);
  const out = (status, b) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(b)); };
  if (req.url.startsWith("/ig/")) {
    const f = { photo: ["image/jpeg", "insta photo"], voice: ["video/mp4", "insta voice"], reel: ["video/mp4", "insta reel"], story: ["image/jpeg", "insta story"], page: ["text/html", "<b>log in</b>"] }[req.url.slice(4)];
    if (req.url === "/ig/moved") return res.writeHead(302, { location: "/ig/photo" }).end();
    if (req.url === "/ig/away") return res.writeHead(302, { location: "https://evil.example/x" }).end();
    return f && !igGone ? res.writeHead(200, { "content-type": f[0], "content-length": f[1].length }).end(f[1]) : out(404, {});
  }
  if (req.headers.authorization === `Bearer ${INSTA}`) {
    if (req.url === "/v27.0/me/assigned_instagram_accounts?fields=id,username") return out(200, { data: { ok: [{ id: ACCOUNT, username: "test.shop24" }], none: [], two: [{ id: ACCOUNT }, { id: "17841400000000002" }], number: [{ id: 17841400000000001 }] }[owns] });
    if (req.url.includes("/subscribed_apps")) return out(200, { success: true });
    if (req.url.endsWith("/messages")) return insta === "expired" || (insta === "second" && /^b/.test(call.body.message.text)) ? out(400, { error: { code: 190, message: "secret detail" } }) : out(200, { recipient_id: "x", message_id: `mid.out${++n}` });
    return req.url.includes("/900001?") ? out(200, { name: "Insta Meera", username: "meera" }) : out(400, { error: { code: 100 } });
  }
  if (req.url.includes("/message_templates")) return out(200, { data: templates });
  if (req.url.endsWith("/subscribed_apps")) return out(200, { success: true });
  if (req.url.endsWith("/media")) return mode === "no-media" ? out(400, { error: { code: 131053 } }) : out(200, { id: "uploaded1" });
  if (req.url.endsWith("/messages")) {
    if (mode === "expired") return out(401, { error: { code: 190, message: "secret detail" } });
    if (mode === "drop") return req.socket.destroy();
    const id = `wamid.out${++n}`;
    if (mode === "status-first") await hook({ statuses: [{ id, status: "failed", timestamp: secs(), errors: [{ code: 131026, title: "x" }] }] });
    return out(200, { messages: [{ id }] });
  }
  if (req.url.startsWith("/download/")) {
    if (req.headers.authorization !== `Bearer ${TOKEN}`) return out(401, {});
    return res.end(files[req.url.split("/")[2]].data);
  }
  if (req.url.includes("?phone_number_id=")) {
    const id = req.url.split("/")[2].split("?")[0], f = files[id];
    if (!f || f.gone) return out(400, { error: { code: 100 } });
    return out(200, { id, mime_type: f.mime, url: f.url ?? `http://127.0.0.1:${META}/download/${id}` });
  }
  if (req.url.includes(PHONE_ID)) return out(200, { id: PHONE_ID, display_phone_number: "+1 555 000 1111" });
  out(400, { error: { code: 100 } });
});

const files = {
  photo: { mime: "image/jpeg", data: Buffer.from("0123456789") },
  page: { mime: "text/html", data: Buffer.from("<script>alert(1)</script>") },
  voice: { mime: "audio/ogg; codecs=opus", data: Buffer.from("not really audio") },
  elsewhere: { mime: "image/png", url: "https://evil.example/x.png" },
};

/* ---------- fake Sarvam ---------- */
const heard = [];
let order = {}, aiWorks = true, stuck = false, slow = 0;
let kind = { intent: "details", sure: 0.95, care: 0.1 }, match = { items: [], other: [], still_needed: [] }, answer = null, unanswered = [], toolCall = null, pieces = [], listed = null, lacks = [], opinion = null, busy = 0, muffled = false, mute = false, told = [], wish = null, agentGone = false, coworkSays = () => [], coworkDown = false, coworkStep = 0;
const sarvam = createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  heard.push({ url: req.url, key: req.headers["api-subscription-key"], voiceKey: req.headers["x-api-key"], raw: Buffer.concat(chunks).toString("utf8") });
  const out = (status, b) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(b)); };
  if (!aiWorks) return out(429, { error: { code: "insufficient_quota_error", message: "secret detail" } });
  if (req.url.startsWith("/api/app-runtime/")) return agentGone ? out(404, { detail: "secret detail" }) : out(200, { url: "ws://127.0.0.1:9/call?signature=abc", reference_id: "r" });
  if (/^\/(v2\/agents|v1\/conversations|v1\/responses)/.test(req.url)) {
    if (coworkDown) return out(500, { error: { message: "secret detail" } });
    const job = () => JSON.parse(heard.findLast((h) => h.url === "/v1/responses").raw).message.parts[0].text;
    if (req.url.startsWith("/v2/agents")) return out(200, req.method === "GET" ? { data: [] } : { id: "ag1" });
    if (req.url === "/v1/conversations") { coworkStep = 0; return out(200, { id: "s1" }); }
    if (req.url === "/v1/responses") return out(200, { responseId: "r1" });
    if (req.url.endsWith("/tool-results")) { coworkStep = 1; return out(200, { responseId: "r1" }); }
    if (req.url.endsWith("/status")) return out(200, coworkStep ? { status: "completed" } : { status: "requires_action", requiredActions: ["T1", "T99"].map((ref) => ({ type: "function_call", requestId: "q1", toolCallId: "c" + ref, name: "read_chat", arguments: { ref } })) });
    if (req.method === "DELETE") return res.writeHead(204).end();
    return out(200, { output: [{ role: "user", parts: [{ type: "text", text: "{}" }] }, { role: "assistant", parts: [{ type: "text", text: JSON.stringify({ steps: coworkSays(job()) }) }] }] });
  }
  if (req.url === "/speech-to-text") return out(200, { transcript: "अट्ठाईस टी-शर्ट चाहिए", language_code: "hi-IN" });
  if (req.url === "/voices") return out(200, { status: "success", data: { items: [{ id: "svc-studio", name: "nandita", status: "active" }, { id: "svc-other", name: "docket-someone-else", status: "active" }], total: 2 } });
  if (req.url === "/voices/create") return muffled ? out(422, { error: { code: "VALIDATION_FAILED", message: "secret detail", failed_checks: ["snr"] } }) : out(200, { status: "success", data: { voice_id: "svc-made", status: "saved" } });
  if (req.url === "/voices/clone") return mute ? out(500, { error: { code: "internal" } }) : out(200, { audio_b64: Buffer.from("OggS own voice").toString("base64") });
  if (req.url.startsWith("/voices/delete/")) return out(200, { status: "success" });
  if (req.url === "/text-to-speech") return out(200, { audios: [Buffer.from("OggS spoken reply").toString("base64")] });
  if (req.url === "/text-lid") return out(200, { language_code: "mr-IN", script_code: "Deva" });
  if (req.url === "/v2/dictate") return out(200, { text: "Ready by Friday.", transcript: "um ready by, by Friday", degraded: null });
  if (req.url === "/doc-ai/v1/job/extract") return out(202, { job_id: "job1", status: "pending" });
  if (req.url === "/doc-ai/v1/job/job1/status") return out(200, { status: heard.filter((h) => h.url === req.url).length % 2 ? "running" : listed ? "completed" : "failed" });
  if (req.url === "/doc-ai/v1/job/job1/results") return out(200, { result: { items: listed } });
  if (req.url === "/translate") return out(200, { translated_text: "नमस्ते" });
  if (slow) await pause(slow);
  if (req.url === "/v2/systemone" && heard.at(-1).raw.includes('"need_0"')) return out(200, { answers: Object.fromEntries(Object.entries(JSON.parse(Buffer.concat(chunks).toString("utf8")).questions).map(([k, q]) => [k, { noul: k === "any" || lacks.some((n) => q.instructions.includes(n)) ? 0.03 : 0.97 }])) });
  if (req.url === "/v2/systemone" && heard.at(-1).raw.includes('"true_0"')) return out(200, { answers: Object.fromEntries(Object.entries(JSON.parse(Buffer.concat(chunks).toString("utf8")).questions).map(([k, q]) => [k, { noul: q.instructions.includes("COD") ? 0.12 : 0.97 }])) });
  if (req.url === "/v2/systemone" && heard.at(-1).raw.includes('"ask_0"')) return out(200, { answers: Object.fromEntries(Object.entries(JSON.parse(Buffer.concat(chunks).toString("utf8")).questions).map(([k, q]) => [k, k.startsWith("about") ? { probabilities: { goods: q.instructions.includes("How much will it cost") ? 0.96 : 0.02 } } : { noul: told.some((n) => q.instructions.includes(n)) ? 0.04 : 0.96 }])) });
  if (req.url === "/v2/systemone" && heard.at(-1).raw.includes('"wish"')) return wish ? out(200, { answers: { wish } }) : out(500, { error: { message: "secret detail" } });
  if (req.url === "/v2/systemone") return out(200, { answers: { intent: { choice: kind.intent, confidence: kind.sure, probabilities: kind.p }, care: { noul: kind.care }, asks: { noul: kind.asks ?? 0.1 }, price: { noul: kind.price ?? 0.05 }, adds: { noul: kind.adds ?? 0.9 }, separate: { noul: kind.separate ?? 0 }, apart: { noul: kind.apart ?? 0 }, which: { choice: kind.which ?? "unclear", confidence: 0.9 }, language: { choice: "en-IN" } } });
  const asked = heard.at(-1) && Buffer.concat(chunks).toString("utf8"), say = (content, more) => out(200, { choices: [{ message: { role: "assistant", content, ...more } }] });
  if (busy && asked.includes('"sarvam-105b"')) { busy--; return out(429, { error: { code: "rate_limit_exceeded_error" } }); }
  if (asked.includes("You sort messages")) return say(JSON.stringify(opinion ?? { type: "other", clear: false }));
  if (asked.includes("Write one order for each date")) return say(JSON.stringify({ orders: pieces }));
  if (asked.includes("You match what a customer wants")) return say(JSON.stringify(match));
  if (asked.includes("You help a small shop answer")) return say(JSON.stringify({ questions: [...(answer ? [{ english: "q", fact: "f", answer }] : []), ...unanswered.map((english) => ({ english, fact: null, answer: null }))] }));
  if (asked.includes("You are Docket")) return JSON.parse(asked).messages.at(-1).role === "tool" ? say("Order #1001 is still to be paid.") : say("", { tool_calls: [{ id: "t1", type: "function", function: toolCall }] });
  if (stuck && req.url === "/v2/chat/completions") { stuck = false; return out(200, { choices: [{ finish_reason: "length", message: { content: null } }] }); }
  out(200, { choices: [{ message: { content: JSON.stringify({ is_order: true, product: "T-shirts", quantity: 28, details: null, due: null, budget: null, address: null, language: "hi-IN", ...order }) } }] });
});
const readings = () => heard.filter((h) => h.raw.includes("fill in an order form"));
const until = async (what, run) => { for (let i = 0; i < 60; i++) { const v = await run(); if (v) return v; await new Promise((r) => setTimeout(r, 100)); } assert.fail("never happened: " + what); };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- helpers ---------- */
const secs = (ago = 0) => String(Math.floor(Date.now() / 1000) - ago);
const hookRaw = (raw, sig) => fetch(`${URL_}/api/webhooks/whatsapp`, { method: "POST", body: raw, headers: { "content-type": "application/json", ...(sig ? { "x-hub-signature-256": sig } : {}) } });
const sign = (raw, key = SECRET) => "sha256=" + createHmac("sha256", key).update(raw).digest("hex");
const wrap = (value, phoneId = PHONE_ID) => JSON.stringify({ object: "whatsapp_business_account", entry: [{ id: WABA, changes: [{ field: "messages", value: { messaging_product: "whatsapp", metadata: { phone_number_id: phoneId }, ...value } }] }] });
const hook = async (value, phoneId) => { const raw = wrap(value, phoneId); const r = await hookRaw(raw, sign(raw)); assert.equal(r.status, 200); };
const text = (id, from, body, { user, name, ago = 0, type } = {}) => ({
  contacts: [{ profile: { name }, ...(from ? { wa_id: from } : {}), user_id: user }],
  messages: [{ id, ...(from ? { from } : {}), from_user_id: user, timestamp: secs(ago), type: "text", text: { body }, ...type }],
});
const instaRaw = (raw, sig) => fetch(`${URL_}/api/webhooks/instagram`, { method: "POST", body: raw, headers: { "content-type": "application/json", ...(sig ? { "x-hub-signature-256": sig } : {}) } });
const dm = async (mid, from, message, { ago = 0, account = ACCOUNT, key = INSTA_SECRET } = {}) => { const at = Date.now() - ago * 1000, raw = JSON.stringify({ object: "instagram", entry: [{ id: account, time: at, messaging: [{ sender: { id: from }, recipient: { id: account }, timestamp: at, message: { mid, ...message } }] }] }); const r = await instaRaw(raw, sign(raw, key)); assert.equal(r.status, 200); };
let cookie = "";
const call = async (p, method = "GET", body, headers = {}) => {
  const r = await fetch(URL_ + p, { method, redirect: "manual", headers: { cookie, ...(method !== "GET" ? { origin: URL_, "content-type": "application/json" } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  assert(!t.includes(INSTA) && !t.includes(TOKEN) && !t.includes(SECRET) && !t.includes(AI_KEY), "a secret reached the browser");
  let data = null;
  try { data = JSON.parse(t); } catch {}
  return { status: r.status, data, cookie: r.headers.getSetCookie?.()[0]?.split(";")[0], location: r.headers.get("location"), raw: r.headers.getSetCookie?.()[0] ?? "" };
};
const chats = async () => (await call("/api/inbox")).data.conversations;
const chat = async (name) => (await chats()).find((c) => c.name === name);
const thread = async (id) => (await call(`/api/inbox/${id}`)).data;
const setMode = (mode) => call("/api/shop", "PATCH", { mode });
const write = (id, name, body, type) => hook(text(id, "91970" + String(Math.abs([...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9999999, 7))).padStart(7, "0"), body, { user: "IN." + name, name, type }));
const day = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const sends = () => calls.filter((c) => c.url.endsWith("/messages"));

/* ---------- checks ---------- */
const checks = {
  async "webhook handshake"() {
    const q = (t) => fetch(`${URL_}/api/webhooks/whatsapp?hub.mode=subscribe&hub.challenge=4242&hub.verify_token=${t}`);
    const ok = await q(VERIFY);
    assert.equal(ok.status, 200); assert.equal(await ok.text(), "4242");
    assert.equal((await q("wrong")).status, 403);
  },
  async "forged, unsigned and broken webhooks are refused"() {
    const raw = wrap(text("wamid.x", "919000000000", "forged", { user: "IN.x", name: "X" }));
    assert.equal((await hookRaw(raw)).status, 403);
    assert.equal((await hookRaw(raw, sign(raw, "other"))).status, 403);
    assert.equal((await hookRaw(raw + " ", sign(raw))).status, 403);
    assert.equal((await hookRaw("{", sign("{"))).status, 400);
  },
  async "nothing opens without a login"() {
    assert.equal((await call("/api/inbox")).status, 401);
    assert.equal((await call(`/api/inbox/${randomUUID()}`)).status, 401);
    assert.equal((await call(`/api/inbox/${randomUUID()}/templates`)).status, 401);
    assert.equal((await call(`/api/inbox/${randomUUID()}`, "POST", { messageId: randomUUID(), text: "x" })).status, 401);
  },
  async "setup works once, with the right code"() {
    const good = { code: CODE, business: "Test Shop", email: "Owner@Example.com", password: "correct horse battery", phoneNumberId: PHONE_ID, wabaId: WABA };
    assert.equal((await call("/api/setup", "POST", { ...good, code: "nope" })).status, 403);
    assert.equal((await call("/api/setup", "POST", { ...good, password: "short" })).status, 400);
    assert.equal((await call("/api/setup", "POST", { ...good, phoneNumberId: "999999999" })).status, 502);
    assert.equal((await call("/api/setup", "POST", good, { origin: "https://evil.example" })).status, 403);
    const both = await Promise.all([call("/api/setup", "POST", good), call("/api/setup", "POST", good)]);
    assert.deepEqual(both.map((r) => r.status).sort(), [200, 404]);
    cookie = both.find((r) => r.status === 200).cookie;
    assert(calls.some((c) => c.method === "POST" && c.url.endsWith(`${WABA}/subscribed_apps`)));
  },
  async "login, logout and wrong passwords"() {
    assert.equal((await call("/api/auth/login", "POST", { email: "owner@example.com", password: "wrong password" })).status, 401);
    assert.equal((await call("/api/auth/login", "POST", { email: "nobody@example.com", password: "wrong password" })).status, 401);
    const r = await call("/api/auth/login", "POST", { email: "OWNER@example.com", password: "correct horse battery" });
    assert.equal(r.status, 200); assert.match(r.raw, /HttpOnly/i); assert.match(r.raw, /SameSite=lax/i);
    const old = cookie; cookie = r.cookie;
    assert.equal((await call("/api/auth/logout", "POST")).status, 200);
    assert.equal((await call("/api/inbox")).status, 401);
    cookie = old;
    assert.equal((await call("/api/inbox")).status, 200);
  },
  async "a message arrives once, however often Meta repeats it"() {
    const m = text("wamid.in1", "919811111111", "Need 28 T-shirts 🙏", { user: "IN.asha", name: "Asha" });
    await Promise.all([hook(m), hook(m), hook(m)]); await hook(m);
    const c = await chat("Asha");
    assert.equal(c.unread, 1); assert.equal(c.phone, "919811111111"); assert.equal(c.body, "Need 28 T-shirts 🙏");
    assert.equal((await thread(c.id)).messages.length, 1);
  },
  async "several first messages at once make one conversation"() {
    await Promise.all([1, 2, 3, 4, 5].map((i) => hook(text(`wamid.burst${i}`, "919822222222", `m${i}`, { user: "IN.burst", name: "Burst" }))));
    const all = (await chats()).filter((c) => c.name === "Burst");
    assert.equal(all.length, 1); assert.equal(all[0].unread, 5);
  },
  async "photos, voice notes and unknown kinds"() {
    const send = (id, type, part) => hook(text(id, "919833333333", "", { user: "IN.kinds", name: "Kinds", type: { type, text: undefined, [type]: part } }));
    await send("wamid.k1", "image", { id: "1", caption: "this logo" });
    await send("wamid.k2", "audio", { id: "2", voice: true });
    await send("wamid.k3", "brand_new", {});
    await send("wamid.k4", "interactive", { type: "button_reply", button_reply: { id: "a", title: "Yes" } });
    await send("wamid.k5", "image", null);
    const bodies = (await thread((await chat("Kinds")).id)).messages.map((m) => m.body);
    assert.deepEqual(bodies, ["Photo: this logo", "Voice note", "Sent something Docket can't show yet", "Yes", "Photo"]);
  },
  async "messages for an unknown number are ignored"() {
    await hook(text("wamid.other", "919844444444", "hi", { user: "IN.o", name: "Other" }), "123456123");
    assert.equal(await chat("Other"), undefined);
  },
  async "read marks only what was seen"() {
    const c = await chat("Asha"), t = await thread(c.id);
    await hook(text("wamid.in2", "919811111111", "second", { user: "IN.asha", name: "Asha" }));
    assert.equal((await call(`/api/inbox/${c.id}`, "PATCH", { upTo: t.messages.at(-1).received_at })).status, 200);
    assert.equal((await chat("Asha")).unread, 1);
  },
  async "a reply goes out once, with ticks that only move forward"() {
    const c = await chat("Asha"), messageId = randomUUID(), before = sends().length;
    const r = await Promise.all([1, 2, 3].map(() => call(`/api/inbox/${c.id}`, "POST", { messageId, text: " ₹4,999 all in " })));
    assert(r.every((x) => x.status === 200)); assert.equal(sends().length, before + 1);
    const s = sends().at(-1);
    assert.equal(s.url, `/v27.0/${PHONE_ID}/messages`); assert.equal(s.auth, `Bearer ${TOKEN}`);
    assert.equal(s.body.to, "+919811111111"); assert.equal(s.body.text.body, "₹4,999 all in");
    const id = `wamid.out${n}`, state = async () => (await thread(c.id)).messages.find((m) => m.id === messageId).status;
    assert.equal(await state(), "accepted");
    await hook({ statuses: [{ id, status: "read", timestamp: secs() }] }); await hook({ statuses: [{ id, status: "sent", timestamp: secs() }] });
    assert.equal(await state(), "read");
  },
  async "a customer without a phone number can be answered, and gains one later"() {
    await hook(text("wamid.h1", null, "hello", { user: "IN.hidden", name: "Hidden" }));
    const c = await chat("Hidden"); assert.equal(c.phone, null);
    assert.equal((await call(`/api/inbox/${c.id}`, "POST", { messageId: randomUUID(), text: "hi" })).status, 200);
    assert.equal(sends().at(-1).body.recipient, "IN.hidden"); assert.equal(sends().at(-1).body.to, undefined);
    await hook(text("wamid.h2", "919855555555", "my number", { user: "IN.hidden", name: "Hidden" }));
    const again = (await chats()).filter((x) => x.name === "Hidden");
    assert.equal(again.length, 1); assert.equal(again[0].phone, "919855555555");
  },
  async "a recycled phone number doesn't open the old owner's chat"() {
    await hook(text("wamid.r1", "919855555555", "new person", { user: "IN.newowner", name: "New owner" }));
    assert.equal((await thread((await chat("New owner")).id)).messages.length, 1);
    assert.equal((await chat("Hidden")).phone, null);
  },
  async "failures are shown plainly"() {
    const c = await chat("Asha"), last = async () => (await thread(c.id)).messages.at(-1);
    mode = "expired";
    const r = await call(`/api/inbox/${c.id}`, "POST", { messageId: randomUUID(), text: "a" });
    assert.equal(r.status, 502); assert.match(r.data.error, /expired/); assert(!r.data.error.includes("secret detail"));
    assert.equal((await last()).status, "failed");
    mode = "drop";
    assert.match((await call(`/api/inbox/${c.id}`, "POST", { messageId: randomUUID(), text: "b" })).data.error, /didn't confirm/);
    mode = "status-first";
    assert.equal((await call(`/api/inbox/${c.id}`, "POST", { messageId: randomUUID(), text: "c" })).status, 200);
    const m = await last(); assert.equal(m.status, "failed"); assert.match(m.error, /couldn't deliver/);
    mode = "ok";
  },
  async "after 24 hours only templates go out"() {
    await hook(text("wamid.old", "919866666666", "yesterday", { user: "IN.old", name: "Old", ago: 25 * 3600 }));
    const c = await chat("Old"), before = sends().length, post = (b) => call(`/api/inbox/${c.id}`, "POST", { messageId: randomUUID(), ...b });
    assert.equal((await post({ text: "hi" })).status, 409); assert.equal(sends().length, before);
    const { templates: t } = (await call(`/api/inbox/${c.id}/templates`)).data;
    assert.deepEqual(t.map((x) => x.name), ["hello_world", "order_ready", "named"]);
    assert.equal((await post({ template: "order_ready", language: "en", values: ["Old", " "] })).status, 400);
    assert.equal((await post({ template: "with_photo", language: "en", values: [] })).status, 404);
    assert.equal((await post({ template: "order_ready", language: "en", values: ["Old", "A\n1"] })).status, 200);
    assert.deepEqual(sends().at(-1).body.template, { name: "order_ready", language: { code: "en" }, components: [{ type: "body", parameters: [{ type: "text", text: "Old" }, { type: "text", text: "A 1" }] }] });
    assert.equal((await post({ template: "named", language: "en", values: ["Old"] })).status, 200);
    assert.equal(sends().at(-1).body.template.components[0].parameters[0].parameter_name, "first_name");
    assert((await thread(c.id)).messages.some((m) => m.body === "Hi Old, order A 1 is ready."));
  },
  async "photos open, in pieces too, and survive Meta deleting them"() {
    await hook(text("wamid.f1", "919877777777", "", { user: "IN.files", name: "Files", type: { type: "image", text: undefined, image: { id: "photo" } } }));
    const c = await chat("Files"), m = (await thread(c.id)).messages[0], url = `${URL_}/api/inbox/${c.id}/files/${m.id}`;
    assert.equal(m.media, true); assert.equal(m.media_id, undefined);
    const r = await fetch(url, { headers: { cookie } });
    assert.equal(r.status, 200); assert.equal(r.headers.get("content-type"), "image/jpeg"); assert.equal(await r.text(), "0123456789");
    const part = await fetch(url, { headers: { cookie, range: "bytes=2-4" } });
    assert.equal(part.status, 206); assert.equal(part.headers.get("content-range"), "bytes 2-4/10"); assert.equal(await part.text(), "234");
    assert.equal((await fetch(url, { headers: { cookie, range: "bytes=99-" } })).status, 416);
    files.photo.gone = true;
    assert.equal((await fetch(url, { headers: { cookie } })).status, 200);
    assert.equal((await fetch(url)).status, 401);
  },
  async "a web page sent as a file downloads and never runs"() {
    await hook(text("wamid.f2", "919877777777", "", { user: "IN.files", name: "Files", type: { type: "document", text: undefined, document: { id: "page", filename: "a.html" } } }));
    const c = await chat("Files"), m = (await thread(c.id)).messages.find((x) => x.type === "document");
    const r = await fetch(`${URL_}/api/inbox/${c.id}/files/${m.id}`, { headers: { cookie } });
    assert.equal(r.headers.get("content-type"), "application/octet-stream"); assert.match(r.headers.get("content-disposition"), /^attachment/);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff"); assert.match(r.headers.get("content-security-policy"), /sandbox/);
  },
  async "the access token is never sent to an unknown download address"() {
    await hook(text("wamid.f3", "919877777777", "", { user: "IN.files", name: "Files", type: { type: "sticker", text: undefined, sticker: { id: "elsewhere" } } }));
    const c = await chat("Files"), m = (await thread(c.id)).messages.find((x) => x.type === "sticker");
    const r = await call(`/api/inbox/${c.id}/files/${m.id}`);
    assert.equal(r.status, 502); assert.match(r.data.error, /unexpected download address/);
  },
  async "nothing goes to Sarvam until AI help is switched on"() {
    const c = await chat("Files");
    assert.equal((await call(`/api/inbox/${c.id}/order`, "POST")).status, 409);
    assert.equal((await call("/api/translate", "POST", { text: "hi", to: "hi-IN" })).status, 409);
    await pause(500); assert.equal(heard.length, 0);
    assert.equal((await call("/api/ask", "POST", { turns: [{ role: "user", content: "x" }] })).status, 409);
    assert.equal((await call("/api/shop", "PATCH", { mode: "toString" })).status, 400);
    assert.equal((await setMode("copilot")).status, 200);
  },
  async "a voice note is written out and becomes an enquiry, without names or numbers leaving"() {
    await hook(text("wamid.v1", "919888888888", "", { user: "IN.voice", name: "Vandana Secretname", type: { type: "audio", text: undefined, audio: { id: "voice", voice: true } } }));
    const c = await chat("Vandana Secretname");
    const t = await until("an order", async () => { const x = await thread(c.id); return x.order && x.draft && x; });
    assert.equal(t.messages[0].transcript, "अट्ठाईस टी-शर्ट चाहिए");
    assert.equal(t.order.product, "T-shirts"); assert.equal(t.order.quantity, 28); assert.equal(t.order.status, "new"); assert.equal(t.order.total, null);
    assert.equal(t.draft.text, "नमस्ते"); assert.equal(t.draft.action, "ask");
    assert.match(heard.find((h) => h.url === "/translate").raw, /On which date do you need it\? What is your delivery address\?/);
    assert(readings().at(-1).raw.includes("अट्ठाईस")); assert(heard.every((h) => h.key === AI_KEY));
    assert(!heard.some((h) => h.raw.includes("Secretname") || h.raw.includes("919888888888") || h.raw.includes("IN.voice")));
  },
  async "several quick messages cause one reading"() {
    const before = readings().length;
    for (const i of [1, 2, 3, 4]) await hook(text(`wamid.q${i}`, "919899999999", `line ${i}`, { user: "IN.quick", name: "Quick" }));
    const c = await chat("Quick");
    await until("an order", async () => (await thread(c.id)).order); await pause(600);
    assert.equal(readings().length, before + 1); assert(readings().at(-1).raw.includes("line 1"));
  },
  async "impossible answers from AI are dropped"() {
    order = { quantity: -4, due: "2026-02-31", budget: 1.5, product: "null", details: "x".repeat(9000) };
    const r = (await call(`/api/inbox/${(await chat("Quick")).id}/order`, "POST")).data;
    assert.deepEqual([r.quantity, r.due, r.budget, r.product, r.details.length], [null, null, null, null, 2000]);
    order = {}; stuck = true;
    assert.equal((await call(`/api/inbox/${(await chat("Quick")).id}/order`, "POST")).data.product, "T-shirts");
  },
  async "AI never changes an order the owner has saved"() {
    const c = await chat("Quick"), first = (await thread(c.id)).order, before = readings().length;
    assert.equal((await call(`/api/inbox/${c.id}/order`, "PUT", { product: "" })).status, 400);
    const r = await call(`/api/inbox/${c.id}/order`, "PUT", { product: "Caps", quantity: 5, due: "2027-01-05", address: "Pune", total: 1500 });
    assert.equal(r.status, 200); assert.equal(r.data.order.number, first.number);
    await hook(text("wamid.q9", "919899999999", "thanks", { user: "IN.quick", name: "Quick" })); await pause(700);
    assert.equal((await thread(c.id)).order.product, "Caps"); assert.equal(readings().length, before);
  },
  async "orders need a price to be confirmed, and count towards the month"() {
    const move = (o, status) => call(`/api/orders/${o.id}`, "PATCH", { status });
    const voice = (await thread((await chat("Vandana Secretname")).id)).order, caps = (await thread((await chat("Quick")).id)).order;
    assert.equal((await move(voice, "confirmed")).status, 409); assert.equal((await move(caps, "sold")).status, 400);
    assert.equal((await move(caps, "confirmed")).status, 200);
    const o = (await call("/api/overview")).data;
    assert.equal(o.monthTotal, 1500); assert.equal(o.active, 1); assert.equal(o.days.length, 14); assert.equal(o.days.at(-1).total, 1500);
    assert(o.waiting > 0); assert(o.attention.length > 0);
    await move(caps, "cancelled"); assert.equal((await call("/api/overview")).data.monthTotal, 0);
    assert.equal((await move(caps, "making")).status, 200);
    assert.equal((await move(caps, "delivered")).status, 200); assert.equal((await call("/api/overview")).data.monthTotal, 1500);
    assert.equal((await thread(caps.conversation_id)).order, null);
  },
  async "the next enquiry starts a new order and reads only new messages"() {
    await hook(text("wamid.q10", "919899999999", "now 10 mugs please", { user: "IN.quick", name: "Quick" }));
    const c = await chat("Quick"), o = await until("a second order", async () => (await thread(c.id)).order);
    assert(readings().at(-1).raw.includes("10 mugs")); assert(!readings().at(-1).raw.includes("line 1"));
    const old = (await call("/api/orders")).data.orders.find((x) => x.product === "Caps");
    assert.notEqual(o.number, old.number); for (const [status, want] of [["quoted", 200], ["making", 200], ["delivered", 200]]) assert.equal((await call(`/api/orders/${old.id}`, "PATCH", { status })).status, want, status);
    const numbers = (await call("/api/orders")).data.orders.map((x) => x.number); assert.equal(new Set(numbers).size, numbers.length);
  },
  async "replies translate, and AI failures are explained"() {
    assert.equal((await call("/api/translate", "POST", { text: "hello", to: "hi-IN" })).data.text, "नमस्ते");
    assert.equal((await call("/api/translate", "POST", { text: "hello", to: "toString" })).status, 400);
    aiWorks = false;
    const r = await call("/api/translate", "POST", { text: "hello", to: "hi-IN" });
    assert.equal(r.status, 502); assert.match(r.data.error, /credits have run out/);
    await hook(text("wamid.down", "919812121212", "need cups", { user: "IN.down", name: "Down" }));
    assert.equal((await chat("Down")).body, "need cups");
    const c = await chat("Down");
    assert.match((await until("a note for the owner", async () => (await thread(c.id)).draft)).reason, /couldn't read/); aiWorks = true;
  },
  async "the catalogue and rules only take sensible values"() {
    const save = (items) => call("/api/shop/items", "POST", { items });
    for (const bad of [[], [{ name: "", price: 5, cost: 1 }], [{ name: "a", price: 0, cost: 1 }], [{ name: "a", price: 5.5, cost: 1 }], [{ name: "a", price: 5, cost: -1 }], [{ name: "a", price: 5, cost: 1 }, { name: "A", price: 5, cost: 1 }]]) assert.equal((await save(bad)).status, 400);
    const r = await save([{ name: "T-shirt", price: 180, cost: 110, prep: 3 }, { name: "Mug", price: 150, cost: 90 }]);
    assert.equal(r.status, 200); assert.equal((await save([{ name: "Mug", price: 160, cost: 90 }])).data.items.length, 2);
    const rules = { minMargin: 25, maxDiscount: 10, advance: 50, approveAbove: 10000, prepDays: 3, delivery: 100, overhead: 200, upi: "shop@upi", voice: true };
    for (const bad of [{ minMargin: 100 }, { advance: "50" }, { upi: "nope" }]) assert.equal((await call("/api/shop", "PATCH", { rules: { ...rules, ...bad } })).status, 400);
    assert.deepEqual((await call("/api/shop", "PATCH", { rules })).data.settings.rules, rules);
    order = { due: day(20), address: "Pune" }; match = { items: [{ id: 2, quantity: 28 }], other: [], still_needed: [] }; // T-shirt sorts after Mug
  },
  async "Copilot prepares a quote but sends nothing until the owner taps"() {
    const before = sends().length;
    await write("wamid.c1", "Copi", "28 tshirts for Pune");
    const c = await chat("Copi"), t = await until("a draft quote", async () => { const x = await thread(c.id); return x.draft && x; });
    assert.equal(t.draft.action, "quote"); assert.equal(t.draft.reason, null); assert.match(t.draft.text, /28 × T-shirt: ₹5,040/); assert.match(t.draft.text, /Total: ₹5,140/);
    assert.equal(t.quote.cost, 3280); assert.equal(t.order.status, "new"); assert.equal(sends().length, before);
    assert.equal((await chat("Copi")).needs, "Reply ready to send");
    assert.equal((await call(`/api/inbox/${c.id}/draft`, "POST", { at: "old", text: "x" })).status, 409);
    const twice = await Promise.all([1, 2].map(() => call(`/api/inbox/${c.id}/draft`, "POST", { at: t.draft.at, text: t.draft.text })));
    assert(twice.some((x) => x.status === 200)); assert.equal(sends().length, before + 1);
    const after = await thread(c.id); assert.equal(after.order.status, "quoted"); assert.equal(after.order.total, 5140); assert.equal(after.draft, null); assert.equal(after.messages.at(-1).by_ai, 0);
  },
  async "Semi-auto asks for details by itself, but a quote waits"() {
    await setMode("semi"); order = { ...order, address: null };
    await write("wamid.s1", "Semi", "28 tshirts");
    const c = await chat("Semi"), t = await until("an automatic question", async () => { const x = await thread(c.id); return x.messages.at(-1).by_ai && x; });
    assert.equal(t.draft, null); assert.equal((await chat("Semi")).by_ai, 1);
    order = { ...order, address: "Pune" }; const before = sends().length;
    await write("wamid.s2", "Semi", "Pune");
    const q = await until("a waiting quote", async () => (await thread(c.id)).draft);
    assert.equal(q.action, "quote"); assert.equal(sends().length, before);
  },
  async "Autopilot quotes, confirms and plans the work inside the rules, once"() {
    await setMode("auto"); let before = sends().length;
    const id = "wamid.a1";
    await Promise.all([1, 2, 3].map(() => write(id, "Auto", "28 tshirts to Pune")));
    const c = await chat("Auto"), t = await until("an automatic quote", async () => { const x = await thread(c.id); return x.order?.status === "quoted" && x; });
    await pause(500); assert.equal(sends().length, before + 1); assert.match(sends().at(-1).body.text.body, /Total: ₹5,140/); assert.equal(t.quote.status, "sent");
    kind = { ...kind, intent: "accept" }; before = sends().length;
    await write("wamid.a2", "Auto", "haan final karo");
    const d = await until("a confirmed order", async () => { const x = await thread(c.id); return x.order.status === "confirmed" && x.messages.at(-1).by_ai && x.draft === null && x; });
    assert.equal(d.order.total, 5140); assert.equal(d.tasks.length, 4); assert.equal(d.tasks.at(-1).due, day(20)); assert.equal(sends().length, before + 1);
    assert.match(sends().at(-1).body.text.body, /Advance: ₹2,570\nUPI: shop@upi/); assert.equal(d.order.paid, 0);
  },
  async "saying 'payment done' never marks an order paid"() {
    const c = await chat("Auto"), before = sends().length;
    kind = { ...kind, intent: "payment" }; await write("wamid.a3", "Auto", "payment done ✅");
    const t = await until("a hold", async () => { const x = await thread(c.id); return x.draft && x; });
    assert.match(t.draft.reason, /Check your account/); assert.equal(t.order.paid, 0); assert.equal(sends().length, before);
    kind = { ...kind, intent: "question" }; answer = "Yes, T-shirt is 180 rupees."; await write("wamid.a4", "Auto", "price?"); await pause(900);
    assert.equal(sends().length, before, "stays quiet until the owner has dealt with the payment");
    assert.equal((await call(`/api/orders/${t.order.id}`, "PATCH", { paid: 2570 })).status, 200); assert.equal((await thread(c.id)).order.paid, 2570);
    assert.equal((await call(`/api/tasks/${t.tasks[0].id}`, "PATCH", { done: true })).status, 200); assert.equal((await thread(c.id)).tasks[0].done, true);
  },
  async "Autopilot stops for complaints, low budgets, unknown items and big orders"() {
    const cases = [["Angry", { intent: "complaint" }, {}, {}, /unhappy/], ["Refund", { intent: "cancel" }, {}, {}, /cancel/], ["Threat", { care: 0.9 }, {}, {}, /sensitive/], ["Vague", { sure: 0.4 }, {}, {}, /Not clear/],
      ["Cheap", {}, { budget: 3000 }, {}, /lowest/], ["Neon", {}, {}, { items: [], other: ["neon sign"] }, /neon sign/], ["Rush", {}, { due: day(1) }, {}, /takes 3/], ["Bulk", {}, { quantity: 280 }, { items: [{ id: 2, quantity: 280 }] }, /limit/], ["Doubt", {}, { quantity: 5 }, {}, /how many/]];
    const o = order, m = match, before = sends().length;
    for (const [name, k, od, mt, why] of cases) {
      kind = { intent: "details", sure: 0.95, care: 0.1, ...k }; order = { ...o, ...od }; match = { ...m, ...mt };
      await write("wamid.z" + name, name, "hello " + name);
      const c = await chat(name), d = await until(name + " to be held", async () => (await thread(c.id)).draft);
      assert.match(d.reason, why, name);
    }
    kind = { intent: "details", sure: 0.95, care: 0.1 }; order = o; match = m; assert.equal(sends().length, before);
    assert((await call("/api/overview")).data.attention.some((a) => /unhappy/.test(a.what)));
  },
  async "card numbers and one-time codes never reach AI"() {
    await write("wamid.sec", "Secret", "my card is 4111 1111 1111 1111 please charge");
    const c = await chat("Secret"), d = await until("a hold", async () => (await thread(c.id)).draft);
    assert.match(d.reason, /card, ID or one-time code/); assert.equal((await call(`/api/inbox/${c.id}/order`, "POST")).status, 502);
    assert(!heard.some((h) => h.raw.includes("4111")));
  },
  async "answers with numbers that aren't in the shop's notes wait for the owner"() {
    await call("/api/shop", "PATCH", { about: "We deliver in Pune. Open 10 am to 8 pm." }); kind = { ...kind, intent: "question" };
    answer = "Yes, we deliver in Pune, 10 to 8."; await write("wamid.w1", "Asker", "do you deliver in Pune?");
    const c = await chat("Asker"); await until("an answer", async () => (await thread(c.id)).messages.at(-1).body.startsWith(answer));
    const before = sends().length; answer = "Delivery takes 2 days."; await write("wamid.w2", "Asker", "how long?");
    assert.match((await until("a hold", async () => (await thread(c.id)).draft)).reason, /don't cover/); assert.equal(sends().length, before);
    assert(!heard.some((h) => h.raw.includes("110") && h.raw.includes("You help a small shop answer")), "costs were sent"); kind = { ...kind, intent: "details" };
  },
  async "a detail and a question sent together get one reply that does both"() {
    const o = order; order = { ...o, address: null };
    kind = { intent: "details", sure: 0.57, care: 0.1, asks: 0.9, p: { details: 0.61, question: 0.33 } }; answer = "It takes 3 days to make.";
    let before = sends().length;
    await write("wamid.m1", "Mixed", "28 tshirts, sorry not Pune"); await write("wamid.m2", "Mixed", "how long will it take?");
    const c = await chat("Mixed"), t = await until("one reply", async () => { const x = await thread(c.id); return x.messages.at(-1).by_ai && x; });
    await pause(600); assert.equal(sends().length, before + 1); assert.match(t.messages.at(-1).body, /^It takes 3 days to make\.\n\nनमस्ते$/); assert(heard.some((h) => h.url === "/translate" && /"What is your delivery address\?"/.test(h.raw)), "asked only for what is missing");
    const raw = heard.findLast((h) => h.raw.includes("You help a small shop answer")).raw; assert(raw.includes("takes 3 days to make")); assert(/<latest>.*sorry not Pune.*how long will it take/.test(raw));
    before = sends().length; unanswered = ["Can I get it gift wrapped?"];
    await write("wamid.m3", "Mixed", "how long, and gift wrap?");
    const d = await until("a hold", async () => (await thread(c.id)).draft); assert.match(d.reason, /don't cover: Can I get it gift wrapped$/); assert.match(d.text, /It takes 3 days/); assert.equal(sends().length, before);
    // What the customer told the shop isn't a question to the shop, even if the reader lists it as one. A real one still waits.
    answer = null; told = ["By when do you need it"]; unanswered = [...told, "How much will it cost", "Do you ship abroad"]; before = sends().length;
    await write("wamid.m4", "Teller", "28 tshirts by the 30th, how much? do you ship abroad"); const e = await until("chat", () => chat("Teller"));
    assert.match((await until("a hold", async () => (await thread(e.id)).draft)).reason, /don't cover: Do you ship abroad$/); assert.equal(sends().length, before);
    unanswered = [...told, "How much will it cost"]; await write("wamid.m5", "Told", "28 tshirts by the 30th, how much?"); const f = await until("chat", () => chat("Told"));
    const g = await until("a reply", async () => { const x = await thread(f.id); return x.messages.at(-1).by_ai && x; }); assert.equal(g.draft, null); assert.equal(sends().length, before + 1);
    if (g.order.status === "quoted" && g.order.due) assert.match(heard.findLast((h) => h.raw.includes("You help a small shop answer")).raw, /We can deliver this order by/);
    // An answer the shop's facts don't support never reaches the customer.
    told = []; unanswered = []; answer = "We don't offer COD."; before = sends().length; await write("wamid.m6", "Guess", "is cod there? 28 tshirts by the 30th"); const h = await until("chat", () => chat("Guess"));
    const held = await until("a hold", async () => (await thread(h.id)).draft); assert.match(held.reason, /don't cover/); assert(!held.text.includes("COD")); assert.equal(sends().length, before);
    kind = { intent: "details", sure: 0.95, care: 0.1 }; answer = null; unanswered = []; order = o;
  },
  async "an answer from the owner is saved once, when asked to, and used for the next customer"() {
    const keep = { kind, answer, unanswered }, notes = async () => (await call("/api/shop")).data.settings.about, was = await notes();
    const ask = async (id, name, body) => { await write(id, name, body); const c = await until("chat", () => chat(name)); return { id: c.id, d: await until("a question for the owner", async () => { const { draft } = await thread(c.id); return draft?.open && draft; }) }; };
    const send = (x, more) => call(`/api/inbox/${x.id}/draft`, "POST", { at: x.d.at, ...more });
    kind = { ...kind, intent: "question", sure: 0.95, p: undefined }; answer = null; unanswered = ["Do you gift wrap?", "Can I get a discount?"];
    let x = await ask("wamid.keep1", "Wrapper", "do you gift wrap? any discount?");
    assert.deepEqual(x.d.open, ["Do you gift wrap", "Can I get a discount"]);
    const before = sends().length;
    assert.equal((await send(x, { text: "4111 1111 1111 1111", answers: ["Pay to 4111 1111 1111 1111"] })).status, 400); assert.equal(sends().length, before, "sent although it couldn't be saved");
    const text = "Yes, for 45 rupees extra.\nYes, 5%", both = await Promise.all([1, 2].map(() => send(x, { text, answers: ["Yes, for 45 rupees\n extra.", "Yes, 5%"] })));
    assert(both.some((r) => r.status === 200)); assert.equal(sends().length, before + 1); assert.equal(sends().at(-1).body.text.body, text);
    assert.equal(await notes(), `${was}\nQ: Do you gift wrap? A: Yes, for 45 rupees extra.`, "saved twice, or a discount was saved for everyone");
    assert.equal((await thread(x.id)).draft, null); assert((await thread(x.id)).history.some((h) => h.what === "Saved an answer to the shop notes"));
    // The next customer gets it straight away: 45 is now a number the shop has given.
    unanswered = []; answer = "Yes, gift wrap is 45 rupees extra."; await write("wamid.keep2", "Nextone", "gift wrap?");
    const c = await until("chat", () => chat("Nextone")); await until("an answer", async () => { const m = (await thread(c.id)).messages.at(-1); return m.by_ai && m.body.startsWith(answer); });
    assert(heard.findLast((h) => h.raw.includes("You help a small shop answer")).raw.includes("Q: Do you gift wrap? A: Yes, for 45 rupees extra."));
    // Sent once: nothing is saved. Full notes: nothing is sent.
    answer = null; unanswered = ["Do you make badges?"]; x = await ask("wamid.keep3", "Badger", "badges?"); const now = await notes();
    await call("/api/shop", "PATCH", { about: "a".repeat(3990) }); const count = sends().length;
    assert.equal((await send(x, { text: "Yes, we do", answers: ["Yes, we do"] })).status, 409); assert.equal(sends().length, count);
    assert.equal((await send(x, { text: "Yes, we do" })).status, 200); assert.equal((await notes()).length, 3990);
    await call("/api/shop", "PATCH", { about: "" }); x = await ask("wamid.keep4", "Badger", "badges?"); assert.equal((await send(x, { text: "Yes", answers: ["Yes"] })).status, 200); assert.equal(await notes(), "Q: Do you make badges? A: Yes");
    assert(now.includes(was)); await call("/api/shop", "PATCH", { about: was }); ({ kind, answer, unanswered } = keep);
  },
  async "Docket stays quiet when paused, or when the owner answers first"() {
    await write("wamid.p0", "Paused", "hi"); const c = await chat("Paused"); await until("a first quote", async () => (await thread(c.id)).order?.status === "quoted");
    assert.equal((await call(`/api/inbox/${c.id}`, "PATCH", { paused: true })).status, 200);
    let before = sends().length, asked = heard.length; await write("wamid.p1", "Paused", "28 more"); await pause(900); assert.equal(sends().length, before); assert.equal(heard.length, asked);
    slow = 700; await write("wamid.f0", "First", "28 tshirts"); await pause(700); const f = await chat("First");
    assert.equal((await call(`/api/inbox/${f.id}`, "POST", { messageId: randomUUID(), text: "I'm on it" })).status, 200); before = sends().length;
    await pause(2600); slow = 0; assert.equal(sends().length, before); assert.equal((await thread(f.id)).draft, null);
  },
  async "the customer's link shows no costs and can be approved once"() {
    const c = await chat("Paused"), t = await thread(c.id), [{ token }] = await sql("SELECT token FROM quotes WHERE id = ?", [t.quote.id]);
    const page = noStyles(await (await fetch(`${URL_}/q/${token}`)).text()); assert(page.includes("5,140")); assert.equal(noStyles('.a_110{width:110px}{"cost":110}<p>110</p>'), '{"cost":110}<p>110</p>');
    for (const w of ["3280", "3,280", "110", "cost", "minMargin", "profit", "Paused"]) { const at = page.indexOf(w); assert(at < 0, `the page shows "${w}": ${page.slice(Math.max(0, at - 120), at + 60)}`); }
    const post = (tk, o = URL_) => fetch(`${URL_}/api/q/${tk}`, { method: "POST", headers: { origin: o } });
    assert.equal((await post(token, "https://evil.example")).status, 403); assert.equal((await post("x".repeat(24))).status, 404);
    const [draft] = await sql("SELECT token FROM quotes WHERE status = 'draft' AND business_id <> 'b2' LIMIT 1", []); assert.equal((await post(draft.token)).status, 404, "a quote that wasn't sent is private");
    const r = await Promise.all([post(token), post(token)]); assert(r.every((x) => x.status === 200));
    // The chat is paused, so the owner decides.
    const d = (await thread(c.id)).draft; assert.equal(d.action, "accept"); assert.match(d.reason, /Approved/); assert.equal((await thread(c.id)).order.status, "quoted");
    assert.equal((await call(`/api/inbox/${c.id}/draft`, "POST", { at: d.at, text: d.text })).status, 200); assert.equal((await thread(c.id)).order.status, "confirmed");
    assert.equal((await (await post(token)).json()).quote.status, "confirmed");
    await write("wamid.l1", "Linker", "28 tshirts"); const l = await chat("Linker"), q = await until("a quote", async () => { const x = await thread(l.id); return x.order?.status === "quoted" && x.quote; });
    const [k] = await sql("SELECT token FROM quotes WHERE id = ?", [q.id]); assert.equal((await (await post(k.token)).json()).quote.status, "confirmed"); assert.equal((await thread(l.id)).order.status, "confirmed");
  },
  async "the owner can build a quote, and editing the order withdraws it"() {
    const c = await chat("Copi"), post = (b) => call(`/api/inbox/${c.id}/quote`, "POST", b), { items } = (await call("/api/shop")).data, mug = items.find((i) => i.name === "Mug");
    assert.equal((await post({ lines: [{ name: "Neon sign", quantity: 1 }] })).status, 400);
    assert.equal((await post({ lines: [{ item: mug.id, quantity: 10, price: 1 }, { name: "Neon sign", quantity: 1, price: 900, cost: 500 }], discount: 50 })).status, 200);
    const t = await thread(c.id); assert.equal(t.quote.total, 1600 + 900 - 50 + 100); assert.equal(t.quote.revision, 2); assert.equal(t.order.total, 5140);
    assert.equal((await call(`/api/inbox/${c.id}/draft`, "POST", { at: t.draft.at, text: t.draft.text })).status, 200);
    assert.equal((await sql("SELECT status FROM quotes WHERE order_id = ? AND revision = 1", [t.order.id]))[0].status, "replaced");
    assert.equal((await call(`/api/inbox/${c.id}/order`, "PUT", { ...t.order, quantity: 11, total: 2550 })).status, 200);
    const after = await thread(c.id); assert.equal(after.order.status, "new"); assert.equal(after.quote, null);
  },
  async "Ask Docket looks things up without sending names"() {
    toolCall = { name: "find_orders", arguments: JSON.stringify({ unpaid: true }) };
    const r = await call("/api/ask", "POST", { turns: [{ role: "user", content: "who hasn't paid?" }] });
    assert.equal(r.status, 200); assert.equal(r.data.orders[0].number, 1001); assert(r.data.orders[0].customer);
    const found = JSON.parse(JSON.parse(heard.at(-1).raw).messages.at(-1).content); assert(found.count >= 3); assert.equal(found.orders.length, found.count); assert.equal(found.still_to_come, found.orders.reduce((a, o) => a + o.price - o.received, 0));
    assert(!/"Auto|"Linker|"Copi|91970/.test(heard.at(-1).raw));
    toolCall = { name: "drop_tables", arguments: "{" }; assert.equal((await call("/api/ask", "POST", { turns: [{ role: "user", content: "x" }] })).status, 200);
    assert.equal((await call("/api/ask", "POST", { turns: [{ role: "system", content: "x" }] })).status, 400); await setMode("copilot");
  },
  async "a call answers from its own shop only, and stops when it's over"() {
    const say = (code, question, b = { question }) => fetch(URL_ + "/api/voice/ask", { method: "POST", headers: { "content-type": "application/json", ...(code ? { "x-docket-call": code } : {}) }, body: JSON.stringify(b) }).then(async (r) => ({ status: r.status, data: await r.json() }));
    const now = new Date().toISOString(), far = new Date(Date.now() + 60_000).toISOString(), print = (c) => createHash("sha256").update(c).digest("hex");
    await setMode("copilot");
    assert.equal((await call("/api/voice/start", "POST", undefined, { origin: "https://evil.example" })).status, 403);
    { const mine = cookie; cookie = ""; assert.equal((await call("/api/voice/start", "POST")).status, 401); cookie = mine; }
    const a = await call("/api/voice/start", "POST"); assert.equal(a.status, 200); assert.equal(a.data.code.length, 43); assert.equal(a.data.seconds, 180);
    const asked = heard.findLast((h) => h.url.startsWith("/api/app-runtime/")); assert.equal(asked.voiceKey, VOICE_KEY); assert(asked.url.includes("/orgs/org1/workspaces/ws1/apps/agent1/url"));
    assert(a.data.facts.includes("Payments still to come")); assert(a.data.facts.includes("digits 0 to 9")); const ours = a.data.facts.replace(/"[^\n]*"/g, ""); for (const c of await chats()) if (c.name) assert(!ours.includes(c.name), `the name ${c.name} is in the facts: ${a.data.facts.split("\n").find((l) => l.includes(c.name))}`); assert(!a.data.facts.includes("91970"));
    assert(!JSON.stringify(a.data).includes(VOICE_KEY)); assert(a.data.url.includes("signature=abc") && a.data.url.includes("interaction_type=call"));
    assert.equal((await sql("SELECT id FROM voice_calls WHERE id = ?", [a.data.code])).length, 0, "the code itself was saved");

    toolCall = { name: "find_orders", arguments: "{}" };
    const r = await say(a.data.code, "how many orders?"); assert.equal(r.status, 200); assert(r.data.answer && !r.data.answer.includes("#")); assert.deepEqual(Object.keys(r.data), ["answer"]);
    const seen = JSON.parse(heard.at(-1).raw).messages; assert(seen.at(-1).content.includes("1001")); assert(!/"Auto|"Linker|"Copi|91970/.test(heard.at(-1).raw)); assert(seen[0].content.includes("read out loud"));
    await say(a.data.code, "and tomorrow?"); assert(heard.at(-1).raw.includes("how many orders?"), "it forgot the last question");

    // Sarvam can send the whole call instead of one question, and quotes in it can break the JSON.
    for (const body of ['{"transcript":"user: which are unpaid?"}', '{"transcript":[{"role":"user","content":"which are unpaid?"}]}', '{"transcript":"user: he said "which are unpaid?""}']) {
      const t = await fetch(URL_ + "/api/voice/ask", { method: "POST", headers: { "x-docket-call": a.data.code }, body }); assert.equal(t.status, 200);
      assert(JSON.parse(heard.at(-1).raw).messages[1].content.includes("which are unpaid?"), body);
    }
    // Another shop's call looks only at that shop. It has no orders here.
    const other = "r".repeat(43), over = "o".repeat(43);
    await sql("INSERT INTO businesses (id, name, created_at, ai_mode) VALUES ('b9', 'Quiet', ?, 'copilot')", [now]);
    await sql("INSERT INTO voice_calls (id, business_id, demo, day, ends_at, turns) VALUES (?, 'b9', 0, '2999-01-01', ?, '[]')", [print(other), far]);
    await sql("INSERT INTO voice_calls (id, business_id, demo, day, ends_at, turns) SELECT ?, business_id, 0, '2999-01-01', ?, '[]' FROM voice_calls WHERE id = ?", [print(over), now, print(a.data.code)]);
    assert.equal((await say(other, "how many orders?")).status, 200); assert.equal(JSON.parse(JSON.parse(heard.at(-1).raw).messages.at(-1).content).count, 0);
    const before = heard.length;
    for (const bad of ["", "x", over, "z".repeat(43), print(a.data.code), "%"]) assert.equal((await say(bad, "how many orders?")).status, 401);
    assert.equal((await say(a.data.code, "")).status, 200); assert.equal((await say(a.data.code, "", { question: { a: 1 } })).status, 200); assert.equal(heard.length, before);
    await setMode("off"); assert.equal((await call("/api/voice/start", "POST")).status, 409); assert.match((await say(a.data.code, "x")).data.answer, /switched off/); await setMode("copilot");

    // A call that couldn't open isn't counted. Then the day's limit holds, even all at once.
    const count = async () => Number((await sql("SELECT COUNT(*) AS n FROM voice_calls WHERE day < '2999'", []))[0].n), had = await count();
    agentGone = true; const gone = await call("/api/voice/start", "POST"); agentGone = false; assert.equal(gone.status, 502); assert(!gone.raw?.includes("secret detail")); assert.equal(await count(), had);
    const many = await Promise.all(Array.from({ length: 24 }, () => call("/api/voice/start", "POST"))); assert(many.some((x) => x.status === 429)); assert(many.every((x) => x.status === 200 || x.status === 429)); assert((await count()) <= 20);
    const demo = (await fetch(URL_ + "/api/demo", { method: "POST", headers: { origin: URL_, "x-forwarded-for": "10.9.9.7" } })).headers.getSetCookie()[0].split(";")[0], mine = cookie, got = [];
    cookie = demo; for (let i = 0; i < 3; i++) got.push(await call("/api/voice/start", "POST")); cookie = mine;
    assert.deepEqual(got.map((x) => x.status), [200, 200, 429]); assert.equal(got[0].data.seconds, 120);
    await sql("DELETE FROM voice_calls WHERE business_id = 'b9'", []); await sql("DELETE FROM businesses WHERE id = 'b9'", []);
  },
  async "asking for something on a call only shows a button, for this shop's orders that fit"() {
    const [own] = await sql("SELECT business_id AS id FROM users WHERE email = 'owner@example.com'", []), [{ id: ch }] = await sql("SELECT id FROM channels WHERE business_id = ?", [own.id]), at = new Date().toISOString();
    await change("INSERT INTO conversations (id, business_id, channel_id, wa_user_id, name, created_at) VALUES ('tapchat', ?, ?, 'IN.tap', 'Tapper', ?)", [own.id, ch, at]);
    const add = (n, status, total, paid = 0) => change("INSERT INTO orders (id, business_id, conversation_id, number, status, product, total, paid, part, edited, created_at, updated_at) VALUES (?, ?, 'tapchat', ?, ?, 'mugs', ?, ?, ?, 0, ?, ?)", ["tap" + n, own.id, n, status, total, paid, n, at, at]);
    await add(8001, "quoted", 500); await add(8002, "new", null); await add(8003, "confirmed", 900, 100); await add(8004, "delivered", 700, 700);
    const say = async (choice, said, confidence = 0.95) => { wish = { choice, confidence }; return (await call("/api/voice/ready", "POST", { said })).data; };
    const stages = async () => (await sql("SELECT number, status FROM orders WHERE conversation_id = 'tapchat' ORDER BY number", [])).map((o) => o.status).join(), before = await stages();
    const one = await say("confirm", "confirm order 8001"); assert.deepEqual(one, { none: false, orders: [{ id: "tap8001", number: 8001, chat: "tapchat", customer: "Tapper", what: "mugs", to: "confirmed" }] });
    assert(!heard.at(-1).raw.includes("Tapper")); assert.equal((await say("confirm", "ઓર્ડર ૮૦૦૧ પાકો કરો")).orders[0].number, 8001);
    assert.equal((await say("confirm", "confirm 8002")).orders[0].to, null, "an order without a price can't be confirmed with a tap");
    assert.deepEqual(await say("confirm", "confirm order 8003"), { orders: [], none: true }); assert.deepEqual(await say("confirm", "confirm order 9999"), { orders: [], none: true });
    assert.equal((await say("paid", "8003 has paid")).orders[0].to, null, "money is never entered from a call"); assert.equal((await say("paid", "8004 has paid")).none, true);
    { const all = (await say("confirm", "confirm my order")).orders; assert(all.length && all.length <= 3); assert.equal(all[0].to, "confirmed", "the ones a tap can finish come first"); } assert.deepEqual(await say("none", "who paid 8003?"), { orders: [], none: false }); assert.deepEqual(await say("confirm", "confirm 8001", 0.4), { orders: [], none: false }); assert.deepEqual(await say("question", "which orders are confirmed?"), { orders: [], none: false }); assert.deepEqual(await say("cancel", "cancel 8001"), { orders: [], none: false });
    assert.equal(await stages(), before, "asking changed an order");
    wish = null; const bad = await call("/api/voice/ready", "POST", { said: "confirm 8001" }); assert.equal(bad.status, 502); assert(!JSON.stringify(bad.data).includes("secret detail"));
    assert.equal((await call("/api/voice/ready", "POST", {})).status, 400); assert.equal((await call("/api/voice/ready", "POST", { said: "x" }, { origin: "https://evil.example" })).status, 403);
    { const mine = cookie; cookie = ""; assert.equal((await call("/api/voice/ready", "POST", { said: "confirm 8001" })).status, 401); cookie = mine; }
    await change("DELETE FROM orders WHERE conversation_id = 'tapchat'", []); await change("DELETE FROM conversations WHERE id = 'tapchat'", []);
  },
  async "Catch up picks from this shop only, and never sends or invents anything"() {
    const now = Date.now(), at = (h) => new Date(now - h * 3_600_000).toISOString(), [own] = await sql("SELECT business_id AS id, password_hash FROM users WHERE email = 'owner@example.com'", []), [{ id: ch }] = await sql("SELECT id FROM channels WHERE business_id = ?", [own.id]), owner = cookie;
    // An order confirmed yesterday with money still to come, and another shop's order that must never show up.
    const put = async (biz, chan, id, number, name, words) => {
      await sql("INSERT INTO conversations (id, business_id, channel_id, wa_user_id, name, created_at) VALUES (?, ?, ?, ?, ?, ?)", [id, biz, chan, id, name, at(30)]);
      for (const [d, body, h] of [["in", words, 23], ["out", "Confirmed!", 22]]) await sql("INSERT INTO messages (id, business_id, channel_id, conversation_id, wamid, direction, type, body, sent_at, received_at) VALUES (?, ?, ?, ?, ?, ?, 'text', ?, ?, ?)", [randomUUID(), biz, chan, id, "cu" + id + d, d, body, at(h), at(h)]);
      await sql("INSERT INTO orders (id, business_id, conversation_id, number, status, product, quantity, total, paid, edited, created_at, updated_at, confirmed_at) VALUES (?, ?, ?, ?, 'making', 'lamps', 7, 777, 77, 1, ?, ?, ?)", ["o" + id, biz, id, number, at(30), at(30), at(29)]);
    };
    await sql("INSERT INTO businesses (id, name, created_at, ai_mode) VALUES ('b8', 'Elsewhere', ?, 'copilot')", [at(0)]); await sql("INSERT INTO channels (id, business_id, phone_number_id, waba_id, created_at) VALUES ('c8', 'b8', '800000000000001', '8', ?)", [at(0)]);
    await sql("INSERT INTO users (id, business_id, email, password_hash, created_at) VALUES ('u8', 'b8', 'eight@example.com', ?, ?)", [own.password_hash, at(0)]);
    await put("b8", "c8", "cu1", 9001, "Zubin Lampwala", "7 lamps, call me on 9876543210 or zubin@example.com"); await put(own.id, ch, "cu2", 9002, "Otherperson", "their secret lamps");
    cookie = (await call("/api/auth/login", "POST", { email: "eight@example.com", password: "correct horse battery" })).cookie;
    { const mine = cookie; cookie = ""; assert.equal((await call("/api/catchup", "POST")).status, 401); cookie = mine; }
    assert.equal((await call("/api/catchup", "POST", undefined, { origin: "https://evil.example" })).status, 403);
    await setMode("off"); assert.equal((await call("/api/catchup", "POST")).status, 409); await setMode("copilot");

    const from = heard.length, sent = sends().length, ref = (job) => /(T\d+) \[payment\] Order #9001/.exec(job)[1];
    coworkSays = (job) => [{ ref: "T99", title: "x", why: "x", reply: "x" }, { ref: ref(job), title: "Ask for the money", why: "₹700 is still to come.", reply: "Hello! ₹700 is still to be paid for order #9001." }, { ref: ref(job), title: "again", why: "", reply: "" }];
    const good = await call("/api/catchup", "POST"); assert.equal(good.status, 200); assert.equal(good.data.by, "agent"); assert.equal(good.data.steps.length, 1);
    assert.equal(good.data.steps[0].message, "Hello! ₹700 is still to be paid for order #9001."); assert.equal(good.data.steps[0].who, "Zubin Lampwala"); assert.equal(good.data.steps[0].open, true);
    const all = heard.slice(from).map((h) => h.url + h.raw).join("\n");
    for (const no of ["Zubin", "9876543210", "zubin@", "Otherperson", "their secret", "9002"]) assert(!all.includes(no), no + " went to the agent");
    const read = JSON.parse(heard.slice(from).find((h) => h.url.endsWith("/tool-results")).raw); assert.equal(read.results.length, 2); assert(read.results[1].output.includes("no such ref"));
    assert.equal(sends().length, sent, "it sent something by itself");

    { const mine = cookie; cookie += "; docket-lang=gu"; await call("/api/catchup", "POST"); assert(heard.findLast((h) => h.url === "/v1/responses").raw.includes("The owner reads simple, everyday Gujarati")); assert.equal((await call("/api/frame")).data.lang, "gu"); cookie = mine; assert.equal((await call("/api/frame")).data.lang, "en"); }

    // Made-up figures, discounts and copies of the customer's words are swapped for Docket's own message.
    for (const bad of ["Hello! ₹650 is still to be paid.", "₹700 is due, with a discount if you pay today", "Hello! ₹७०१ is due", "Pay ₹700 at www.example.com", "नमस्कार! ₹700 अजून बाकी आहेत."]) {
      coworkSays = (job) => [{ ref: ref(job), title: "Collect ₹999", why: "It has been 45 days.", reply: bad }];
      await sql("DELETE FROM attempts WHERE name LIKE 'catchup:%'", []);
      const [s] = (await call("/api/catchup", "POST")).data.steps; assert(s.message.startsWith("Hello! A small reminder: ₹700"), bad); assert(!s.title.includes("999")); assert(!s.why.includes("45 days"));
    }
    coworkDown = true; const down = await call("/api/catchup", "POST"); coworkDown = false; assert.equal(down.status, 200); assert.equal(down.data.by, "docket"); assert(down.data.steps.length); assert(!down.raw?.includes("secret detail"));
    let last = 200; for (let i = 0; i < 8 && last === 200; i++) last = (await call("/api/catchup", "POST")).status; assert.equal(last, 429);
    for (const id of ["cu1", "cu2"]) { await sql("DELETE FROM orders WHERE conversation_id = ?", [id]); await sql("DELETE FROM messages WHERE conversation_id = ?", [id]); await sql("DELETE FROM conversations WHERE id = ?", [id]); }
    await sql("DELETE FROM channels WHERE id = 'c8'", []); await sql("DELETE FROM sessions WHERE user_id = 'u8'", []); await sql("DELETE FROM users WHERE id = 'u8'", []); await sql("DELETE FROM businesses WHERE id = 'b8'", []); cookie = owner;
  },
  async "one business can't see or answer another's chats"() {
    const now = new Date().toISOString();
    await sql("INSERT INTO businesses (id, name, created_at) VALUES ('b2', 'Rival', ?)", [now]);
    await sql("INSERT INTO channels (id, business_id, phone_number_id, waba_id, created_at) VALUES ('c2', 'b2', '300000000000001', '4', ?)", [now]);
    await hook(text("wamid.rival", "919811111111", "secret", { user: "IN.asha", name: "Rival customer" }), "300000000000001");
    const [{ id }] = await sql("SELECT id FROM conversations WHERE business_id = 'b2'", []);
    await sql("UPDATE messages SET media_id = 'photo', type = 'audio' WHERE conversation_id = ?", [id]);
    await sql("INSERT INTO orders (id, business_id, conversation_id, number, status, product, total, edited, created_at, updated_at) VALUES ('o2', 'b2', ?, 1001, 'new', 'Rival thing', 5, 1, ?, ?)", [id, now, now]);
    const [{ id: m }] = await sql("SELECT id FROM messages WHERE conversation_id = ?", [id]);
    await sql("INSERT INTO tasks (id, business_id, order_id, title, due) VALUES ('t2', 'b2', 'o2', 'Rival task', '2020-01-01')", []);
    await sql("INSERT INTO catalogue (id, business_id, name, price, cost, available, created_at) VALUES ('i2', 'b2', 'Rival item', 5, 1, 1, ?)", [now]);
    await sql("UPDATE conversations SET draft = ? WHERE id = ?", [JSON.stringify({ text: "x", action: "hold", reason: "Rival", at: "z" }), id]);
    assert.equal((await call(`/api/inbox/${id}/draft`, "POST", { at: "z", text: "x" })).status, 409); await call(`/api/inbox/${id}/draft`, "DELETE"); await call("/api/shop/items", "DELETE", { id: "i2" });
    assert.equal((await sql("SELECT draft FROM conversations WHERE id = ?", [id]))[0].draft !== null, true); assert.equal((await sql("SELECT id FROM catalogue WHERE id = 'i2'", [])).length, 1);
    for (const [p, method, b] of [[`/api/inbox/${id}/files/${m}`, "GET"], [`/api/inbox/${id}/files/${m}`, "POST"], [`/api/inbox/${id}/order`, "POST"], [`/api/inbox/${id}/order`, "PUT", { product: "x" }], ["/api/orders/o2", "PATCH", { status: "confirmed" }], ["/api/orders/o2", "PATCH", { paid: 5 }], [`/api/inbox/${id}`, "PATCH", { paused: true }], [`/api/inbox/${id}/quote`, "POST", { lines: [] }], ["/api/tasks/t2", "PATCH", { done: true }]])
      assert.equal((await call(p, method, b)).status, 404, method + p);
    assert(!JSON.stringify([(await call("/api/orders")).data, (await call("/api/overview")).data, (await call("/api/shop")).data, (await call("/api/quotes")).data]).includes("Rival"));
    assert.equal(await chat("Rival customer"), undefined);
    assert.equal((await call(`/api/inbox/${id}`)).status, 404);
    assert.equal((await call(`/api/inbox/${id}/templates`)).status, 404);
    const before = sends().length;
    assert.equal((await call(`/api/inbox/${id}`, "POST", { messageId: randomUUID(), text: "x" })).status, 404);
    await call(`/api/inbox/${id}`, "PATCH", { upTo: now });
    assert.equal((await sql("SELECT read_at FROM conversations WHERE id = ?", [id]))[0].read_at, null);
    assert.equal(sends().length, before);
  },
  async "other websites can't act for a logged-in person"() {
    const c = await chat("Asha"), evil = { origin: "https://evil.example" };
    assert.equal((await call(`/api/inbox/${c.id}`, "POST", { messageId: randomUUID(), text: "x" }, evil)).status, 403);
    assert.equal((await call("/api/shop", "PATCH", { mode: "auto" }, evil)).status, 403);
    assert.equal((await call(`/api/inbox/${c.id}/order`, "PUT", { product: "x" }, evil)).status, 403);
    assert.equal((await call("/api/auth/logout", "POST", undefined, evil)).status, 403);
  },
  async "pages: inbox opens, setup is closed, the waitlist still works"() {
    for (const p of ["/inbox", "/dashboard", "/orders", "/ask", "/shop"]) {
      const r = await fetch(URL_ + p, { headers: { cookie } });
      const html = await r.text();
      assert.equal(r.status, 200); assert(html.includes("Test Shop"), p);
      assert(!(await (await fetch(URL_ + p)).text()).includes("Test Shop"));
      if (p === "/orders") assert(html.includes("10 mugs") || html.includes("T-shirts"), "orders are missing from the page");
      assert(!html.includes("data-dgst"), p + " failed on the server");
    }
    const setup = await (await fetch(URL_ + "/setup")).text(); assert(!setup.includes('name="wabaId"'));
    assert.equal((await call("/api/leads", "POST", { business: "T", email: "t@example.com" })).status, 200);
  },
  async "a demo shop runs the real thing, on its own, and never reaches Meta"() {
    const owner = cookie, metaBefore = calls.length;
    const own = (await chats()).map((c) => c.id), had = await sql("SELECT COUNT(*) AS n FROM messages m JOIN businesses b ON b.id = m.business_id WHERE b.demo_until IS NULL", []);
    try {
      assert.equal((await call("/api/demo", "POST")).status, 409, "an owner would lose their login");
      assert.equal((await call("/api/demo/say", "POST", { text: "hi" })).status, 404, "an owner's shop is not a demo");
      cookie = "";
      assert.equal((await call("/api/demo/say", "POST", { text: "hi" })).status, 401);
      assert.equal((await call("/api/demo", "POST", undefined, { origin: "https://evil.example" })).status, 403);
      const a = await call("/api/demo", "POST"); assert.equal(a.status, 200); assert.match(a.raw, /HttpOnly/i);
      const b = await call("/api/demo", "POST"); assert.equal(b.status, 200);
      cookie = b.cookie; const others = (await chats()).map((c) => c.id);
      cookie = a.cookie; const mine = await chats();
      assert.equal(mine.length, 5); assert.equal(others.length, 5); // the visitor's own chat appears once they write
      const [me] = await sql("SELECT c.id FROM conversations c JOIN conversations d ON d.business_id = c.business_id WHERE d.id = ? AND c.wa_user_id = 'visitor'", [mine[0].id]);
      for (const id of [...own, ...others]) {
        assert.equal((await call(`/api/inbox/${id}`)).status, 404, "a demo can see another shop");
        assert.equal((await call(`/api/inbox/${id}`, "POST", { messageId: randomUUID(), text: "x" })).status, 404);
      }
      for (const p of ["/demo/play", "/dashboard", "/inbox", "/orders", "/ask", "/shop"]) {
        const html = await (await fetch(URL_ + p, { headers: { cookie } })).text();
        assert(html.includes("End demo"), p + " doesn't know it's a demo"); assert(!html.includes("data-dgst"), p + " failed on the server");
      }
      // A full sale: enquiry, automatic quote, yes, confirmed.
      const item = (await call("/api/shop")).data.items.findIndex((i) => i.name === "Printed mug") + 1; // AI sees a numbered list
      order = { product: "mugs", quantity: 20, due: day(12), address: "Pune", language: "en-IN" };
      kind = { intent: "details", sure: 0.95, care: 0.1 }; match = { items: [{ id: item, quantity: 20 }], other: [], still_needed: [] };
      assert.equal((await call("/api/demo/say", "POST", { text: "20 printed mugs to Pune" })).status, 200);
      const quoted = await until("demo quote", async () => { const t = await thread(me.id); return t.order?.status === "quoted" && t.messages.at(-1).direction === "out" && t; });
      assert.match(quoted.messages.at(-1).body, /Total: ₹4,900/);
      kind = { intent: "accept", sure: 0.97, care: 0.1 };
      assert.equal((await call("/api/demo/say", "POST", { text: "yes" })).status, 200);
      await until("demo order", async () => (await thread(me.id)).order?.status === "confirmed");
      // Demo quote pages are public, so they can never ask for money.
      const rules = (await call("/api/shop")).data.settings.rules;
      assert.equal((await call("/api/shop", "PATCH", { rules: { ...rules, upi: "someone@upi" } })).status, 200);
      assert.equal((await call("/api/shop")).data.settings.rules.upi, "");
      // Files: only small photos and voice notes, and only a few.
      const file = (type, size) => fetch(URL_ + "/api/demo/say", { method: "POST", headers: { cookie, origin: URL_, "content-type": type }, body: Buffer.alloc(size, 1) }).then((r) => r.status);
      assert.equal(await file("text/html", 10), 400); assert.equal(await file("image/svg+xml", 10), 400); assert.equal(await file("image/jpeg", 300_001), 413);
      assert.equal((await setMode("off")).status, 200);
      for (let i = 0; i < 4; i++) assert.equal(await file("image/jpeg", 100), 200);
      assert.equal(await file("image/jpeg", 100), 429);
      const pic = (await thread(me.id)).messages.at(-1);
      assert.equal((await call(`/api/inbox/${me.id}/files/${pic.id}`)).status, 200);
      let last = 200; for (let i = 0; i < 60 && last === 200; i++) last = (await call("/api/demo/say", "POST", { text: "again" })).status;
      assert.equal(last, 429, "one demo can send without end");
      assert.equal(calls.length, metaBefore, "a demo message reached Meta");
      // Over after its day, then removed with everything in it. Real shops are untouched.
      const [{ business_id }] = await sql("SELECT business_id FROM conversations WHERE id = ?", [me.id]);
      await change("UPDATE businesses SET demo_until = ? WHERE id = ?", ["2020-01-01T00:00:00.000Z", business_id]);
      assert.equal((await call("/api/demo/say", "POST", { text: "late" })).status, 404);
      cookie = ""; assert.equal((await call("/api/demo", "POST")).status, 200);
      await until("old demo removed", async () => !(await sql("SELECT id FROM businesses WHERE id = ?", [business_id])).length);
      for (const t of ["messages", "conversations", "orders", "quotes", "tasks", "chat_history", "catalogue", "channels", "users"]) assert.equal((await sql(`SELECT id FROM ${t} WHERE business_id = ?`, [business_id])).length, 0, t);
      cookie = a.cookie; assert.equal((await call("/api/inbox")).status, 401);
      cookie = ""; for (let i = 0; i < 8; i++) last = (await call("/api/demo", "POST")).status;
      assert.equal(last, 429, "one visitor can open demos without end");
    } finally { cookie = owner; order = {}; match = { items: [], other: [], still_needed: [] }; }
    assert.deepEqual((await chats()).map((c) => c.id).sort(), own.sort());
    const kept = await sql("SELECT COUNT(*) AS n FROM messages m JOIN businesses b ON b.id = m.business_id WHERE b.demo_until IS NULL", []);
    assert.equal(Number(kept[0].n), Number(had[0].n));
  },

  async "a demo visitor's price list becomes a shop that takes orders on it"() {
    const owner = cookie, had = (await call("/api/shop")).data.items.length, ip = { "x-forwarded-for": "10.9.9.31" };
    const stock = (name, items) => call("/api/demo/shop", "POST", { name, items });
    try {
      assert.equal((await stock("Mine", [{ name: "Cake", price: 100 }])).status, 404, "an owner's shop could be replaced"); assert.equal((await call("/api/shop")).data.items.length, had);
      cookie = ""; assert.equal((await stock("Mine", [{ name: "Cake", price: 100 }])).status, 401);
      const other = (await call("/api/demo", "POST", undefined, ip)).cookie, mine = (await call("/api/demo", "POST", undefined, ip)).cookie;
      cookie = mine; assert.equal((await stock("Mine", [])).status, 400); assert.equal((await stock("Mine", [{ name: "Cake", price: "free" }, null, { price: 4 }])).status, 400);
      assert.equal((await call("/api/shop")).data.items.length, 5, "a bad list emptied the shop");
      // the photo is read the same way as in a real shop, but only a few times
      listed = [{ name: "Chocolate cake, 1 kg", price: 650, days: null }, { name: "Banana bread", price: 220, days: null }];
      const read = () => fetch(URL_ + "/api/shop/read", { method: "POST", headers: { cookie, origin: URL_, "content-type": "image/png" }, body: Buffer.from("89504e470d0a1a0a00", "hex") });
      const first = await read(); assert.equal(first.status, 200); const { items } = await first.json(); assert.equal(items.length, 2);
      assert.equal((await stock("  Asha's   Bakery ", [...items, { name: "banana BREAD", price: 1 }])).status, 200);
      const shop = (await call("/api/shop")).data; assert.deepEqual(shop.items.map((i) => [i.name, i.price, i.cost]), [["Banana bread", 220, 132], ["Chocolate cake, 1 kg", 650, 390]]);
      const all = await chats(); assert.equal(all.length, 5); assert(!JSON.stringify(all).includes("mugs"), "the sample shop is still there");
      const page = await (await fetch(URL_ + "/demo/play", { headers: { cookie } })).text(); assert(page.includes("Asha") && !page.includes("Northside"));
      for (const p of ["/dashboard", "/orders", "/quotes"]) assert(!(await (await fetch(URL_ + p, { headers: { cookie } })).text()).includes("data-dgst"), p);
      // an order on it, priced from it
      const [me] = await sql("SELECT c.id FROM conversations c JOIN conversations d ON d.business_id = c.business_id WHERE d.id = ? AND c.wa_user_id = 'visitor'", [all[0].id]);
      order = { product: "cake", quantity: 3, due: day(12), address: "Pune", language: "en-IN" }; kind = { intent: "details", sure: 0.95, care: 0.1 }; match = { items: [{ id: 2, quantity: 3 }], other: [], still_needed: [] };
      assert.equal((await call("/api/demo/say", "POST", { text: "3 chocolate cakes to Pune" })).status, 200);
      const quoted = await until("own shop quote", async () => { const t = await thread(me.id); return t.order?.status === "quoted" && t.messages.at(-1).direction === "out" && t; });
      assert.match(quoted.messages.at(-1).body, /Total: ₹2,050/);
      cookie = other; assert.equal((await call("/api/shop")).data.items.length, 5, "another demo changed");
      cookie = mine; let last = 200; for (let i = 0; i < 4; i++) last = (await stock("Again", items)).status; assert.equal(last, 429);
      for (let i = 0; i < 4; i++) last = (await read()).status; assert.equal(last, 429, "one demo can read photos without end");
    } finally { cookie = owner; order = {}; match = { items: [], other: [], still_needed: [] }; listed = null; }
    assert.equal((await call("/api/shop")).data.items.length, had);
  },
  async "tables from the first version are left as they were"() {
    assert.deepEqual((await sql("SELECT id, payload FROM events", [])).map((r) => ({ ...r })), [{ id: "old", payload: "{}" }]);
  },
  async "no public page shows an email, phone or address, but the email button works"() {
    for (const p of ["/", "/contact", "/privacy", "/terms", "/refunds", "/data-deletion", "/features", "/faq", "/pricing", "/waitlist", "/demo", "/login"]) {
      const html = await (await fetch(URL_ + p)).text();
      assert(!html.includes(CONTACT), p + " shows the contact email"); assert(!/mailto:|wa\.me\/|\+?91\d{10}|\b380\d{3}\b/.test(html), p + " shows personal details");
    }
    const go = await call("/email"); assert.equal(go.status, 302); assert(go.location.startsWith(`mailto:${CONTACT}?subject=`));
  },
  async "the website is there in every language, and keeps you in the one you chose"() {
    const page = async (p) => { const r = await fetch(URL_ + p, { redirect: "manual" }); return [r.status, await r.text()]; };
    for (const [l, said] of Object.entries({ hi: "कीमत|दाम", bn: "দাম", mr: "किंमत", te: "ధర", ta: "விலை", gu: "ભાવ", kn: "ಬೆಲೆ", or: "ମୂଲ୍ୟ|ଦାମ", ml: "വില", pa: "ਕੀਮਤ|ਦਾਮ" })) {
      const [status, html] = await page(`/${l}/pricing`), words = html.replace(/<script[\s\S]*?<\/script>/g, "");
      assert.equal(status, 200, l); assert(new RegExp(said).test(words), l); assert(words.includes(`lang="${l}"`), l); assert(words.includes(`href="/${l}/demo"`) && !/href="\/(demo|waitlist|faq)"/.test(words), `${l}: a link leaves the language`);
      assert(!/Simple monthly prices|Coming soon/.test(words), `${l} is still in English`);
    }
    assert.equal((await page("/hi"))[0], 200); assert.equal((await page("/hi/demo"))[0], 200);
    for (const p of ["/xx", "/en", "/hi/nothing", "/hi/dashboard", "/nothing"]) { const [status, html] = await page(p); assert(status === 404 || html.includes('content="noindex"'), `${p} should not be a page, got ${status}`); }
    const map = await (await fetch(URL_ + "/sitemap.xml")).text(); assert(map.includes("/ta/pricing<") && !map.includes("/login"));
  },
  async "a customer with an agreed order can start another, and the two never mix"() {
    await setMode("auto"); const was = [order, match, kind, answer];
    const item = (await call("/api/shop")).data.items.findIndex((i) => i.name === "T-shirt") + 1, yes = async (n) => { kind = { intent: "accept", sure: 0.97, care: 0.1 }; await write(n, "Again", "yes"); };
    order = { product: "T-shirts", quantity: 28, due: day(20), address: "12 MG Road, Pune" }; match = { items: [{ id: item, quantity: 28 }], other: [], still_needed: [] }; kind = { intent: "details", sure: 0.95, care: 0.1 }; answer = null;
    await write("wamid.g1", "Again", "28 T-shirts to 12 MG Road, Pune"); const c = await until("chat", () => chat("Again"));
    await until("first quote", async () => (await thread(c.id)).order?.status === "quoted"); await yes("wamid.g2");
    const one = (await until("first order", async () => { const t = await thread(c.id); return t.order?.status === "confirmed" && t; })).order;
    // A change to the agreed order is still the owner's.
    kind = { intent: "change", sure: 0.95, care: 0.1, separate: 0.2 }; await write("wamid.g3", "Again", "make it 30");
    await until("change held", async () => /agreed order/.test((await thread(c.id)).draft?.reason)); assert.equal((await thread(c.id)).orders.length, 1);
    assert.equal((await call(`/api/inbox/${c.id}`, "POST", { messageId: randomUUID(), text: "ok" })).status, 200);
    // Something else becomes order two: read from the new message only, at the same address.
    kind = { intent: "details", sure: 0.9, care: 0.72, separate: 0.97 }; order = { product: "T-shirts", quantity: 5, due: day(25), address: null }; match = { ...match, items: [{ id: item, quantity: 5 }] };
    await write("wamid.g4", "Again", "I also want 5 plain ones");
    const t = await until("second quote", async () => { const x = await thread(c.id); return x.orders.length === 2 && x.order.status === "quoted" && x; });
    assert.equal(t.order.number > one.number, true); assert.equal(t.order.address, one.address); assert.match(t.messages.at(-1).body, /Deliver to: 12 MG Road, Pune/); assert.equal(t.draft, null);
    const read = JSON.parse(readings().at(-1).raw).messages.at(-1).content; assert(read.includes("5 plain ones") && !read.includes("28 T-shirts") && !read.includes("make it 30"), "the first order leaked into the second");
    assert.deepEqual([t.orders[1].order.id, t.orders[1].order.quantity, t.orders[1].tasks.length, t.orders[1].quote.status], [one.id, 28, 4, "accepted"]);
    // Talking about order one leaves order two alone. A photo could be for either.
    kind = { intent: "change", sure: 0.95, care: 0.1, separate: 0.03 }; order = { product: "wrong", quantity: 99 }; await write("wamid.g5", "Again", "make the first ones blue");
    await until("older order held", async () => new RegExp("#" + one.number).test((await thread(c.id)).draft?.reason)); assert.equal((await thread(c.id)).order.quantity, 5);
    assert.equal((await call(`/api/inbox/${c.id}`, "POST", { messageId: randomUUID(), text: "ok, blue" })).status, 200);
    // The owner edits either one by itself.
    assert.equal((await call(`/api/inbox/${c.id}/order`, "PUT", { ...one, order: one.id, details: "blue" })).status, 200);
    let two = await thread(c.id); assert.equal(two.orders[1].order.details, "blue"); assert.notEqual(two.order.details, "blue"); assert.equal(two.order.status, "quoted");
    assert.equal((await call(`/api/inbox/${c.id}/order`, "PUT", { order: "o2", product: "x" })).status, 409, "another shop's order");
    // Delivering the first doesn't lose the second one's messages, and yes confirms only the second.
    assert.equal((await call(`/api/orders/${one.id}`, "PATCH", { status: "delivered" })).status, 200); await call("/api/orders/" + one.id, "PATCH", { status: "making" });
    await yes("wamid.g6"); two = await until("second order", async () => { const x = await thread(c.id); return x.orders.every((f) => f.order.status !== "quoted") && x; });
    assert.deepEqual(two.orders.map((f) => f.order.status), ["confirmed", "making"]); assert.equal(two.orders[0].tasks.length, 4);
    assert.equal((await call(`/api/inbox/${c.id}/order`, "PUT", { order: null, product: "mug" })).status, 200); assert.equal((await thread(c.id)).orders.length, 3);
    [order, match, kind, answer] = was;
  },
  async "different dates or addresses become separate orders, quoted and confirmed together"() {
    await setMode("auto"); const was = [order, match, kind, answer], items = (await call("/api/shop")).data.items, item = items.findIndex((i) => i.name === "T-shirt") + 1;
    const P = (quantity, due, address) => ({ items: [{ id: item, quantity }], other: [], still_needed: [], details: null, due, address }), details = { intent: "details", sure: 0.95, care: 0.1, apart: 0.9 };
    const total = (n) => { match = { items: [{ id: item, quantity: n }], other: [], still_needed: [] }; order = { product: "T-shirts", quantity: n, due: day(20), address: "Pune", language: "en-IN" }; }; answer = null;
    const say = (n, body) => write("wamid.split" + n, "Split", body), open = async () => (await thread(c.id)).orders.filter((f) => ["new", "quoted"].includes(f.order.status));
    // One date is missing: it asks only about that order, and quotes nothing yet.
    total(15); pieces = [P(5, day(20), "Pune"), P(10, null, "Surat")]; kind = details; await say(1, "5 shirts to Pune by the 20th and 10 to Surat"); const c = await until("chat", () => chat("Split"));
    let t = await until("question", async () => { const x = await thread(c.id); return x.messages.at(-1).direction === "out" && x; });
    assert.match(t.messages.at(-1).body, /Surat/); assert.doesNotMatch(t.messages.at(-1).body, /Pune|Total/); assert.match(t.messages.at(-1).body, /which date/); assert.equal(t.orders.length, 2);
    // Both ready: one message, two quotes. The same two orders, not four.
    pieces = [P(5, day(20), "Pune"), P(10, day(25), "Surat")]; await say(2, "25th");
    t = await until("two quotes", async () => { const x = await thread(c.id); return x.orders.every((f) => f.order.status === "quoted") && x; });
    assert.equal(t.orders.length, 2); assert.deepEqual(t.orders.map((f) => [f.order.quantity, f.order.address, f.order.due]), [[5, "Pune", day(20)], [10, "Surat", day(25)]]);
    const sum = t.orders.reduce((a, f) => a + f.quote.total, 0), sent = t.messages.at(-1).body; assert.match(sent, /Pune[^]*Surat/); assert(sent.includes(`Total for all: ₹${sum.toLocaleString("en-IN")}`)); assert.equal(sends().filter((s) => s.body?.text?.body === sent).length, 1);
    // A change re-prices both in one message, however the AI orders the pieces.
    total(17); pieces = [P(10, day(25), "Surat"), P(7, day(20), "Pune")]; kind = { ...details, intent: "change", which: "order_1" }; await say(3, "make Pune 7");
    t = await until("new quotes", async () => { const x = await thread(c.id); return x.orders[0].order.quantity === 7 && x.messages.at(-1).direction === "out" && x.orders.every((f) => f.quote?.status === "sent") && x; });
    assert.deepEqual(t.orders.map((f) => f.order.quantity), [7, 10]); assert.match(t.messages.at(-1).body, /Order #\d+[^]*Order #\d+/);
    // Unclear or mismatched messages wait and change nothing.
    for (const [n, body, k, ps, why] of [[4, "yes, that one", { intent: "accept", which: "unclear" }, null, /which order/], [5, "cheaper?", { intent: "discount" }, null, /lower price/], [6, "make it 9", { intent: "change" }, [P(9, day(20), "Pune"), P(1, day(25), "Surat")], /not clear how to divide/], [7, "make Surat 12", { intent: "change" }, [P(7, day(20), "Pune"), P(12, day(25), "Surat")], /not clear how to divide/]]) {
      const keep = pieces; if (ps) pieces = ps; kind = { ...details, ...k }; const before = sends().length; await say(n, body);
      await until(body, async () => why.test((await thread(c.id)).draft?.reason)); assert.equal(sends().length, before, body); assert.deepEqual((await open()).map((f) => f.order.quantity), [7, 10], body);
      pieces = keep; assert.equal((await call(`/api/inbox/${c.id}`, "POST", { messageId: randomUUID(), text: "ok" })).status, 200);
    }
    // "Only the second" is prepared for the owner. One tap confirms that one alone.
    total(10); pieces = [P(10, day(25), "Surat")]; kind = { ...details, intent: "change", which: "order_1" }; await say(8, "ok only Surat"); // the quotes decide, not the AI's guess
    t = await until("one chosen", async () => { const x = await thread(c.id); return /only order/.test(x.draft?.reason) && x; }); assert.equal(t.draft.action, "accept"); assert.match(t.draft.text, new RegExp("#" + t.orders[1].order.number));
    assert.equal((await call(`/api/inbox/${c.id}/draft`, "POST", { at: t.draft.at, text: t.draft.text })).status, 200);
    t = await thread(c.id); assert.deepEqual(t.orders.map((f) => [f.order.address, f.order.status]), [["Pune", "quoted"], ["Surat", "confirmed"]]);
    // The agreed one stays as it is while the other is still changing, although both came from the same messages.
    total(18); pieces = [P(8, day(20), "Pune"), P(10, day(25), "Surat")]; kind = { ...details, intent: "change", separate: 0.97 }; await say(9, "Pune 8 please");
    t = await until("other changed", async () => { const x = await thread(c.id); return x.orders[0].order.quantity === 8 && x.messages.at(-1).direction === "out" && x; }); assert.equal(t.orders.length, 2); assert.deepEqual([t.orders[1].order.quantity, t.orders[1].order.status], [10, "confirmed"]);
    kind = { ...details, intent: "accept", separate: 0.97 }; await say(10, "yes"); await until("both agreed", async () => (await thread(c.id)).orders.every((f) => f.order.status === "confirmed"));
    assert.equal((await thread(c.id)).orders.every((f) => f.tasks.length === 4), true);

    // Another customer: a plain yes confirms both, and big totals wait even if each part is small.
    const two = (n, body) => write("wamid.both" + n, "Both", body); total(15); pieces = [P(5, day(20), "Pune"), P(10, day(25), "Surat")]; kind = details; await two(1, "5 to Pune, 10 to Surat");
    const b = await until("chat", () => chat("Both")); await until("quotes", async () => { const o = (await thread(b.id)).orders; return o.length === 2 && o.every((f) => f.order.status === "quoted"); });
    kind = { ...details, intent: "accept", which: "all" }; await two(2, "yes"); t = await until("both", async () => { const x = await thread(b.id); return x.orders.every((f) => f.order.status === "confirmed") && x.messages.at(-1).direction === "out" && x; }); assert.match(t.messages.at(-1).body, /orders are confirmed|नमस्ते/); assert.equal((t.messages.at(-1).body.match(/Order #/g) ?? []).length, 2);
    const three = (n, body) => write("wamid.large" + n, "Large", body), n = Math.ceil(6000 / items[item - 1].price); total(n * 2); pieces = [P(n, day(20), "Pune"), P(n, day(25), "Surat")]; kind = details; await three(1, "lots");
    const l = await until("chat", () => chat("Large")); t = await until("held", async () => { const x = await thread(l.id); return x.draft?.reason && x; }); assert.match(t.draft.reason, /together/); assert.equal(t.draft.also.length, 1);
    // The owner changes one quote: the waiting message keeps both, and one tap sends both.
    assert.equal((await call(`/api/inbox/${l.id}/quote`, "POST", { order: t.orders[1].order.id, lines: [{ item: items[item - 1].id, quantity: 1 }], discount: 0 })).status, 200);
    t = await thread(l.id); assert.equal(t.draft.also.length, 1); assert.equal((await call(`/api/inbox/${l.id}/draft`, "POST", { at: t.draft.at, text: t.draft.text })).status, 200);
    assert((await thread(l.id)).orders.every((f) => f.order.status === "quoted"));
    [order, match, kind, answer] = was; pieces = [];
  },
  async "a voice note is answered in writing and then with a voice note"() {
    await setMode("auto"); const was = [order, match, kind, answer], voices = () => sends().filter((s) => s.body?.type === "audio"), speech = () => heard.filter((h) => h.url === "/text-to-speech");
    const speak = (n) => hook(text("wamid.voice" + n, "919812312312", "", { user: "IN.speaker", name: "Speaker", type: { type: "audio", text: undefined, audio: { id: "voice", voice: true } } }));
    order = { product: null, quantity: null, is_order: false }; match = { items: [], other: [], still_needed: [] }; kind = { intent: "chat", sure: 0.95, care: 0.1 }; answer = null;
    const before = voices().length; await speak(1); const c = await until("chat", () => chat("Speaker"));
    let t = await until("a voice reply", async () => { const x = await thread(c.id); return x.messages.at(-1).voice && x; });
    const mine = t.messages.at(-1), all = sends(); assert.equal(mine.direction, "out"); assert.equal(mine.type, "text"); assert.equal(mine.media, false); assert.equal(voices().length, before + 1);
    assert.deepEqual(voices().at(-1).body.audio, { id: "uploaded1", voice: true }); assert.equal(all.at(-2).body.text.body, mine.body); // writing first
    const up = calls.findLast((x) => x.url.endsWith("/media")).form; for (const part of ['name="messaging_product"', "audio/ogg", "OggS spoken reply"]) assert(up.includes(part), part);
    const asked = JSON.parse(speech().at(-1).raw); assert.deepEqual([asked.output_audio_codec, asked.language_code, asked.model], ["opus", "mr-IN", "bulbul:v4-flash"]);
    const f = await fetch(`${URL_}/api/inbox/${c.id}/files/${mine.id}`, { headers: { cookie } }); assert.equal(f.headers.get("content-type"), "audio/ogg"); assert.equal(await f.text(), "OggS spoken reply");
    // Writing gets writing. A failed recording doesn't fail the reply, and isn't shown as sent.
    kind = { intent: "question", sure: 0.95, care: 0.1, asks: 0.95 }; answer = "Yes, we do.";
    const quiet = async (n, run) => { const v = speech().length, s = sends().length; await run(); await until("a reply " + n, () => sends().length > s); await pause(400); return speech().length - v; };
    assert.equal(await quiet(2, () => hook(text("wamid.voice2", "919812312312", "hello", { user: "IN.speaker", name: "Speaker" }))), 0);
    mode = "no-media"; assert.equal(await quiet(3, () => speak(3)), 1); mode = "ok"; t = await thread(c.id); assert.equal(t.messages.at(-1).voice, false); assert.equal(t.messages.at(-1).error, null); assert.equal(voices().length, before + 1);
    // The owner can turn it off. An approved draft follows the same rule, once per message.
    const { rules } = (await call("/api/shop")).data.settings; assert.equal(rules.voice, true); assert.equal((await call("/api/shop", "PATCH", { rules: { ...rules, voice: false } })).status, 200);
    assert.equal(await quiet(4, () => speak(4)), 0); assert.equal((await call("/api/shop", "PATCH", { rules })).status, 200);
    await setMode("copilot"); await speak(5); t = await until("a draft", async () => { const x = await thread(c.id); return x.draft && x; });
    const send = () => call(`/api/inbox/${c.id}/draft`, "POST", { at: t.draft.at, text: "ઓર્ડર #1001 તૈયાર છે\nUPI: shop@bank" }); const s = speech().length; await Promise.all([send(), send()]);
    await until("its recording", () => voices().length === before + 2); await pause(300); assert.equal(speech().length, s + 1); const last = JSON.parse(speech().at(-1).raw); assert.equal(last.text, "ઓર્ડર 1001 તૈયાર છે."); assert.equal(last.language_code, "gu-IN");
    [order, match, kind, answer] = was;
  },
  async "what an item needs is asked once, and an answer is never asked for again"() {
    await setMode("auto"); const was = [order, match, kind, answer];
    assert.equal((await call("/api/shop/items", "POST", { items: [{ name: "Aaa box", price: 500, cost: 200, needs: "occasion, interests of the person, photo" }] })).status, 200);
    // The reading of the whole order insists nothing was given, as it did for a real customer.
    order = { product: "Aaa box", quantity: 1, due: day(20), address: "Rajkot", language: "en-IN" }; match = { items: [{ id: 1, quantity: 1 }], other: [], still_needed: ["occasion", "interests of the person", "photo"] }; kind = { intent: "details", sure: 0.95, care: 0.1 }; answer = null;
    const c = async () => chat("Gift"), said = async (n) => { const x = await thread((await until("chat", c)).id); return x.messages.filter((m) => m.direction === "out").length === n && x.messages.at(-1).body; };
    lacks = ["occasion", "interests", "photo"]; await write("wamid.gift1", "Gift", "a box please");
    assert.equal(await until("questions", () => said(1)), "Thank you for your message! Could you tell us the occasion and the interests of the person? Please send us the photo.");
    lacks = ["interests", "photo"]; kind = { intent: "other", sure: 0.3, care: 0.1 }; await write("wamid.gift2", "Gift", "wife's birthday"); assert.equal(await until("the rest", () => said(2)), "Thank you! Could you tell us the interests of the person? Please send us the photo.");
    lacks = ["photo"]; await write("wamid.gift3", "Gift", "cute things"); assert.equal(await until("only the photo", () => said(3)), "Thank you! Please send us the photo.");
    await write("wamid.gift4", "Gift", "", { type: "image", text: undefined, image: { id: "photo" } }); assert.match(await until("the quote", () => said(4)), /Total: ₹/);
    lacks = []; const item = (await call("/api/shop")).data.items.find((i) => i.name === "Aaa box"); assert.equal((await call("/api/shop/items", "DELETE", { id: item.id })).status, 200); [order, match, kind, answer] = was;
  },
  async "a customer who changes the order instead of answering is understood, and nothing already said is lost"() {
    await setMode("auto"); const was = [order, match, kind, answer];
    assert.equal((await call("/api/shop/items", "POST", { items: [{ name: "Aab box", price: 500, cost: 200, needs: "interests of the person" }] })).status, 200);
    order = { product: "Aab box", quantity: 1, details: "for wife's birthday", due: day(20), address: "Rajkot", language: "en-IN" }; match = { items: [{ id: 1, quantity: 1 }], other: [], still_needed: ["interests of the person"] }; kind = { intent: "details", sure: 0.95, care: 0.1 }; answer = null; lacks = ["interests"];
    const look = async () => thread((await until("chat", () => chat("Mover"))).id), said = async (n) => { const x = await look(); return x.messages.filter((m) => m.direction === "out").length === n && x; };
    await write("wamid.move1", "Mover", "a box for my wife's birthday"); await until("the question", () => said(1));
    // Not an answer, and Prism isn't sure what it is. The order still moves on and the question stays open.
    order = { ...order, quantity: 3, details: null, due: day(25) }; match = { ...match, items: [{ id: 1, quantity: 3 }] }; kind = { intent: "other", sure: 0.3, care: 0.1 };
    await write("wamid.move2", "Mover", "make it 3, five days later"); let x = await until("the question again", () => said(2));
    assert.equal(x.messages.at(-1).body, "Thank you! Could you tell us the interests of the person?"); assert.equal(x.order.quantity, 3); assert.equal(x.order.due, day(25)); assert.equal(x.order.details, "for wife's birthday");
    order = { product: null, quantity: null, details: null, due: null, address: null, is_order: false }; match = { items: [], other: [], still_needed: [] }; kind = { intent: "cancel", sure: 0.95, care: 0.3 };
    await write("wamid.move3", "Mover", "leave it, cancel please"); x = await until("the owner", async () => { const t = await look(); return /cancel/.test(t.draft?.reason ?? "") && t; });
    assert.equal(x.order.quantity, 3); assert.equal(x.order.product, "Aab box"); assert.equal(x.order.details, "for wife's birthday");
    lacks = []; const item = (await call("/api/shop")).data.items.find((i) => i.name === "Aab box"); assert.equal((await call("/api/shop/items", "DELETE", { id: item.id })).status, 200); [order, match, kind, answer] = was;
  },
  async "a price is answered from the shop details, even when the order waits for the owner"() {
    await setMode("auto"); const was = [order, match, kind, answer];
    order = { product: "T-shirts", quantity: 2, due: null, address: "Rajkot", language: "en-IN" }; match = { items: [], other: [], still_needed: [] }; kind = { intent: "details", sure: 0.95, care: 0.1 }; answer = null;
    const look = async () => thread((await until("chat", () => chat("Pricer"))).id), said = async (n) => { const x = await look(); return x.messages.filter((m) => m.direction === "out").length === n && x; };
    await write("wamid.price1", "Pricer", "2 t-shirts"); let x = await until("the first question", () => said(1));
    assert.equal((await call(`/api/inbox/${x.id}/order`, "PUT", { product: "T-shirts", quantity: 3, details: null, due: null, budget: null, address: "Rajkot" })).status, 200);
    // One more item and a price in the same breath: the price goes out now, the change stays for the owner.
    kind = { intent: "details", sure: 0.9, care: 0.3, price: 0.94, adds: 0.92 }; answer = `It costs ${(await call("/api/shop")).data.items[0].price} rupees.`;
    await write("wamid.price2", "Pricer", "add one more item. what does it cost?"); x = await until("the price and the reminder", async () => { const t = await said(2); return t?.draft && t; });
    assert.equal(x.messages.findLast((m) => m.direction === "out").body, answer); assert.match(x.draft.reason, /^You edited this order/);
    // Only a price: answered, and the reminder is still there.
    kind = { intent: "details", sure: 0.9, care: 0.4, price: 0.95, adds: 0.2 }; await write("wamid.price3", "Pricer", "what are the prices?"); x = await until("the second price", () => said(3)); await pause(600); x = await look(); assert.match(x.draft?.reason ?? "", /^You edited this order/);
    // Until the owner has dealt with it.
    assert.equal((await call(`/api/inbox/${x.id}/draft`, "DELETE")).status, 200); await write("wamid.price4", "Pricer", "and the prices again?"); await until("the third price", () => said(4)); await pause(600); assert.equal((await look()).draft, null);
    [order, match, kind, answer] = was;
  },
  async "a second model helps when the first is unsure or busy, and a strange date waits for the owner"() {
    await setMode("auto"); const was = [order, match, kind, answer], item = (await call("/api/shop")).data.items[0];
    const look = async () => thread((await until("chat", () => chat("Second"))).id), said = async (n) => { const x = await look(); return x.messages.filter((m) => m.direction === "out").length === n && x; };
    const due = (async (reason) => until(`the owner: ${reason}`, async () => { const t = await look(); return reason.test(t.draft?.reason ?? "") && t; }));
    order = { product: item.name, quantity: 2, due: null, address: "Rajkot", language: "en-IN" }; match = { items: [{ id: 1, quantity: 2 }], other: [], still_needed: [] }; answer = null;
    // Unsure, and the second opinion doesn't know either: the owner is asked.
    kind = { intent: "other", sure: 0.4, care: 0.1 }; opinion = { type: "details", clear: false }; await write("wamid.second1", "Second", "asdf"); await due(/^Not clear/);
    // It knows: Docket goes on by itself. Sarvam 105B is busy all along, so the second model also reads the order.
    opinion = { type: "details", clear: true }; busy = 50; const from = heard.length; await write("wamid.second2", "Second", "2 nang"); await until("the question", () => said(1));
    assert(heard.slice(from).some((h) => h.raw.includes("deepseek") && h.raw.includes("You match what a customer wants"))); busy = 0;
    // 2 years from now is more likely a mistake.
    order = { ...order, due: day(700) }; kind = { intent: "details", sure: 0.95, care: 0.1 }; await write("wamid.second3", "Second", "by 20 January"); const x = await due(/over a year away/); assert.equal(x.messages.filter((m) => m.direction === "out").length, 1);
    opinion = null; [order, match, kind, answer] = was;
  },
  async "a shop can answer in its own voice, only with permission, and only its own"() {
    const wav = (s) => { const b = Buffer.alloc(44 + 48000 * s); b.write("RIFF", 0); b.write("WAVEfmt ", 8); b.writeUInt16LE(1, 22); b.writeUInt32LE(24000, 24); b.writeUInt16LE(16, 34); return b; };
    const add = async (s, more = {}, as = cookie) => { const f = new FormData(); f.append("clip", new Blob([wav(s)], { type: "audio/wav" }), "v.wav"); for (const [k, v] of Object.entries({ name: "Asha", language: "gu-IN", agreed: "yes", ...more })) f.append(k, v); const r = await fetch(URL_ + "/api/shop/voice", { method: "POST", headers: { cookie: as, origin: URL_ }, body: f }); return { status: r.status, data: await r.json() }; };
    const sent = (url) => heard.filter((h) => h.url === url);
    await setMode("auto");
    // The shop that runs the server sees voices from its own Sarvam account, but none made for other shops.
    assert.deepEqual((await call("/api/shop/voice")).data, { demo: false, voice: null, saved: [{ id: "svc-studio", name: "nandita" }] });
    assert.equal((await call("/api/shop/voice", "PUT", { id: "svc-studio" })).status, 400); assert.equal((await call("/api/shop/voice", "PUT", { id: "svc-other", agreed: true })).status, 502);
    assert.equal((await call("/api/shop/voice", "PUT", { id: "svc-studio", agreed: true })).data.voice, "nandita");
    for (const [s, more] of [[4, {}], [20, {}], [12, { agreed: "" }], [12, { name: " " }], [12, { language: "fr-FR" }]]) assert.equal((await add(s, more)).status, 400);
    assert.equal(sent("/voices/create").length, 0);
    muffled = true; const bad = await add(12); muffled = false; assert.equal(bad.status, 502); assert.match(bad.data.error, /quiet room/); assert.equal((await call("/api/shop/voice")).data.voice, "nandita");
    assert.equal((await add(12)).data.voice, "Asha"); assert.equal(heard.filter((h) => h.url.startsWith("/voices/delete/")).length, 0); // the one saved at Sarvam stays there
    // A voice note is answered in that voice. If it fails, in the standard one.
    const was = [order, match, kind, answer]; order = {}; match = { items: [], other: [], still_needed: [] }; kind = { intent: "question", sure: 0.95, care: 0.1, asks: 0.95 }; answer = "Yes, we do.";
    const note = (n) => hook(text("wamid.own" + n, "919812121212", "", { user: "IN.voicer", name: "Voicer", type: { type: "audio", text: undefined, audio: { id: "voice", voice: true } } })), plain = sent("/text-to-speech").length;
    await note(1); const c = await until("chat", () => chat("Voicer")); await until("the voice reply", async () => (await thread(c.id)).messages.at(-1).voice);
    assert(sent("/voices/clone").at(-1).raw.includes("svc-made")); assert.equal(sent("/text-to-speech").length, plain);
    mute = true; await note(2); await until("the standard voice", () => sent("/text-to-speech").length > plain); mute = false;
    // Removing deletes the copy at Sarvam. A demo can't copy voices.
    assert.equal((await call("/api/shop/voice", "DELETE")).data.voice, null); assert.deepEqual(heard.filter((h) => h.url.startsWith("/voices/delete/")).map((h) => h.url), ["/voices/delete/svc-made"]);
    assert.equal((await call("/api/shop/voice/hear", "POST", { language: "gu-IN" })).status, 400);
    const demo = (await fetch(URL_ + "/api/demo", { method: "POST", headers: { origin: URL_, "x-forwarded-for": "10.9.9.9" } })).headers.getSetCookie()[0].split(";")[0]; assert.equal((await add(12, {}, demo)).status, 403);
    [order, match, kind, answer] = was;
  },
  async "a price list photo becomes items to check, and speech becomes text"() {
    const put = (path, type, body, headers = {}) => fetch(URL_ + path, { method: "POST", headers: { cookie, origin: URL_, "content-type": type, ...headers }, body }), png = Buffer.concat([Buffer.from([0x89]), Buffer.from("PNG...")]);
    const count = (await call("/api/shop")).data.items.length; listed = [{ name: " Magic  mug ", price: 399, days: 3 }, { name: "magic mug", price: 1 }, { name: "Album", price: null, days: 400 }, { name: "", price: 5 }, { name: "Odd", price: -2.5 }];
    let r = await put("/api/shop/read", "image/png", png); assert.equal(r.status, 200);
    assert.deepEqual((await r.json()).items, [{ name: "Magic mug", price: 399, days: 3 }, { name: "Album", price: null, days: null }, { name: "Odd", price: null, days: null }]); assert.equal((await call("/api/shop")).data.items.length, count);
    assert.equal((await put("/api/shop/read", "image/png", "<script>")).status, 400); assert.equal((await put("/api/shop/read", "image/png", Buffer.alloc(4_000_001))).status, 400); assert.equal((await put("/api/shop/read", "image/png", png, { origin: "https://evil.example" })).status, 403); assert.equal((await put("/api/shop/read", "image/png", png, { cookie: "" })).status, 401);
    listed = null; assert.equal((await put("/api/shop/read", "image/png", png)).status, 502); listed = []; assert.equal((await put("/api/shop/read", "image/png", png)).status, 422);
    r = await put("/api/dictate", "audio/webm;codecs=opus", "clip"); assert.deepEqual(await r.json(), { text: "Ready by Friday." }); assert(heard.at(-1).raw.includes("T-shirt")); // the shop's own names
    assert.equal((await put("/api/dictate", "text/html", "clip")).status, 400); assert.equal((await put("/api/dictate", "audio/webm", "")).status, 400);
    await setMode("off"); assert.equal((await put("/api/dictate", "audio/webm", "clip")).status, 409); assert.equal((await put("/api/shop/read", "image/png", png)).status, 409); await setMode("auto");
  },
  async "the new screens' figures match the orders and messages behind them"() {
    const orders = (await call("/api/orders")).data.orders, o = (await call("/api/overview")).data, f = (await call("/api/frame")).data, quotes = (await call("/api/quotes")).data.quotes;
    const sold = orders.filter((x) => !["new", "quoted", "cancelled", "returned"].includes(x.status));
    assert.equal(o.owed.amount, sold.reduce((a, x) => a + Math.max(0, (x.total ?? 0) - x.paid), 0)); assert.equal(o.open.count, orders.filter((x) => x.status === "quoted").length);
    assert(o.replies.docket > 0 && o.replies.docket <= o.replies.all && o.enquiries.length === 7 && o.enquiries.reduce((a, n) => a + n) > 0);
    assert(o.profit.total > 0 && o.profit.margin > 0); assert(sold.some((x) => x.tasks === 4 && x.tasks_done >= 1), "task counts");
    assert(quotes.length && quotes.every((q) => !["delivered", "cancelled"].includes(q.order.status))); assert(!JSON.stringify(quotes).includes("token"));
    const chats = (await call("/api/inbox")).data.conversations; assert.equal(f.needs, chats.filter((x) => x.needs).length); assert(f.byDocket <= f.replies && f.byDocket > 0);
    for (const p of ["/quotes", "/rules", "/orders", "/shop"]) assert.equal((await call(p)).status, 200, p);
    for (const p of ["/api/quotes", "/api/frame"]) assert.equal((await fetch(URL_ + p)).status, 401, p);
  },
  async "a shop's website sends orders, once each, and can only see its own"() {
    const owner = cookie, { Docket } = await import("../public/docket.mjs"), was = sends().length, before = (await chats()).length;
    const raw = async (key, body, id) => { const r = await fetch(`${URL_}/api/v1/orders${id ? "/" + id : ""}`, { method: body ? "POST" : "GET", headers: { ...(key ? { authorization: "Bearer " + key } : {}), "content-type": "application/json" }, body: body && (typeof body === "string" ? body : JSON.stringify(body)) }); return { status: r.status, data: await r.json() }; };
    assert.equal((await call("/api/shop/key")).data.key, null);
    assert.equal((await call("/api/shop/key", "POST", undefined, { origin: "https://evil.example" })).status, 403);
    cookie = ""; assert.equal((await call("/api/shop/key", "POST")).status, 401); cookie = owner;
    const { secret, key } = (await call("/api/shop/key", "POST")).data;
    assert.match(secret, /^dk_[\w-]{43}$/); assert.equal(key.end, secret.slice(-4)); assert(!JSON.stringify((await call("/api/shop/key")).data).includes(secret), "the key is shown again");
    assert(!JSON.stringify(await sql("SELECT * FROM businesses", [])).includes(secret), "the key itself is saved");
    const good = { id: "WEB 10/42%", customer: { name: "Site Asha", phone: "098765 43210", email: "Asha@Example.com" }, items: [{ name: "Photo mug", quantity: 3, options: "Blue" }], total: 899.6, paid: true, due: day(9), address: "Pune" };
    for (const k of ["", "dk_" + "x".repeat(43), secret + "x"]) assert.equal((await raw(k, good)).status, 401);
    for (const [bad, why] of [[{ id: "" }, /^id/], [{ customer: {} }, /name/], [{ customer: { name: "A", phone: "12" } }, /phone/], [{ customer: { name: "A", email: "x" } }, /email/], [{ items: [] }, /items/], [{ items: [null] }, /items\[0\]/], [{ items: [{ name: "x", quantity: 1.5 }] }, /quantity/], [{ total: "899" }, /total/], [{ total: 0 }, /total/], [{ paid: -1 }, /paid/], [{ due: "2027-02-31" }, /due/]]) {
      const r = await raw(secret, { ...good, ...bad }); assert.equal(r.status, 400, JSON.stringify(bad)); assert.match(r.data.error, why);
    }
    for (const junk of ["{", "null", "[]", "5"]) assert.equal((await raw(secret, junk)).status, 400, junk);
    // the same order sent many times at once is one order
    const all = await Promise.all(Array.from({ length: 6 }, () => raw(secret, good)));
    assert.deepEqual(all.map((r) => r.status).sort(), [200, 200, 200, 200, 200, 201]); assert.equal(new Set(all.map((r) => r.data.order.number)).size, 1);
    const several = await Promise.all(["a", "b", "c", "d"].map((id) => raw(secret, { id, customer: { name: "Site " + id }, items: [{ name: "Cake" }, { name: "Candle", quantity: 2 }], total: 500 })));
    assert(several.every((r) => r.status === 201)); assert.equal(new Set(several.map((r) => r.data.order.number)).size, 4);
    // the helper, and what the owner sees
    const shop = new Docket(secret, { url: URL_ + "/" }), made = await shop.getOrder(good.id);
    assert.deepEqual({ ...made, number: 0 }, { id: good.id, number: 0, status: "confirmed", total: 900, paid: 900, due: day(9) });
    assert.equal((await shop.createOrder({ ...good, total: 5 })).total, 900, "sending it again changed it");
    await assert.rejects(shop.getOrder("nope"), (e) => e.status === 404); await assert.rejects(shop.createOrder({ id: 1 }), (e) => e.status === 400 && /name/.test(e.message)); assert.throws(() => new Docket(""));
    const cards = (await call("/api/orders")).data.orders, card = cards.find((o) => o.external_id === good.id);
    assert.equal(card.customer, "Site Asha"); assert(card.tasks > 0, "no tasks were planned"); assert.equal(cards.find((o) => o.external_id === "a").product, "1 × Cake, 2 × Candle");
    assert.equal((await chats()).length, before, "a website order is in the inbox");
    const t = await thread(card.conversation_id); assert.equal(t.phone, "919876543210"); assert.deepEqual(t.site, { email: "asha@example.com" }); assert.equal(t.ai, false); assert.equal(t.order.details, "Blue"); assert.match(t.history.at(-1).what, /on your website/);
    // nobody can be messaged from it
    assert.equal((await call(`/api/inbox/${card.conversation_id}`, "POST", { messageId: randomUUID(), text: "hi" })).status, 409);
    assert.equal((await call(`/api/inbox/${card.conversation_id}`, "POST", { messageId: randomUUID(), template: "hello_world", language: "en_US", values: [] })).status, 409); assert.equal(sends().length, was);
    // the website follows it, and it can still be opened once delivered
    for (const status of ["making", "delivered"]) { assert.equal((await call(`/api/orders/${card.id}`, "PATCH", { status })).status, 200); assert.equal((await shop.getOrder(good.id)).status, status); }
    assert.equal((await thread(card.conversation_id)).order.number, card.number);
    // the same customer again joins their other orders
    await shop.createOrder({ ...good, id: 77, customer: { name: "Site Asha", phone: "+91 98765 43210" }, paid: 200 });
    const again = (await call("/api/orders")).data.orders.find((o) => o.external_id === "77"); assert.equal(again.conversation_id, card.conversation_id); assert.equal(again.paid, 200); assert.equal((await thread(card.conversation_id)).site.email, "asha@example.com");
    // another shop's key sees none of this, and can use the same order number
    cookie = ""; const r = await call("/api/demo", "POST", undefined, { "x-forwarded-for": "10.9.9.42" }); assert.equal(r.status, 200); cookie = r.cookie;
    const other = new Docket((await call("/api/shop/key", "POST")).data.secret, { url: URL_ }); await assert.rejects(other.getOrder(good.id), (e) => e.status === 404); assert.equal((await other.createOrder({ ...good, total: 70 })).total, 70);
    cookie = owner; assert.equal((await shop.getOrder(good.id)).total, 900);
    // a new key replaces the old one, and turning it off closes the door
    const next = (await call("/api/shop/key", "POST")).data.secret; assert.equal((await raw(secret, good)).status, 401); assert.equal((await raw(next, good)).status, 200);
    assert.equal((await call("/api/shop/key", "DELETE")).data.key, null); assert.equal((await raw(next, good)).status, 401);
  },
  async "a change in Docket reaches the shop's website, and one there reaches Docket"() {
    const { Docket } = await import("../public/docket.mjs"), { secret } = (await call("/api/shop/key", "POST")).data, shop = new Docket(secret, { url: URL_ });
    // the shop's website: its own orders and statuses, and the helper's webhook
    const mine = new Map(), got = []; let down = false, older = [];
    const route = shop.webhook({
      async order(o, was) { got.push({ ...o, was }); if (down) throw new Error("the website is down"); if (mine.get(o.id) === "cancelled" && was !== "cancelled") return { status: "cancelled" }; mine.set(o.id, o.status); },
      async orders(cursor) { const from = Number(cursor ?? 0); return { orders: older.slice(from, from + 2), next: from + 2 < older.length ? String(from + 2) : null }; },
    });
    const site = createServer(async (req, res) => { let raw = ""; for await (const c of req) raw += c; const r = await route(new Request("http://x" + req.url, { method: "POST", body: raw, headers: { "docket-signature": req.headers["docket-signature"] ?? "" } })); res.writeHead(req.url === "/gone" ? 404 : r.status).end(await r.text()); });
    await new Promise((r) => site.listen(FIRST + 3, "127.0.0.1", r)); const at = `http://127.0.0.1:${FIRST + 3}/api/docket`, link = (url) => call("/api/shop/site", "PUT", { url }), quiet = console.error;
    try {
      // only a public https address, or this computer while testing
      for (const url of ["", null].slice(1).concat(["http://example.com/x", "https://10.0.0.1/x", "https://169.254.169.254/latest", "https://[::1]/x", "https://user:pw@example.com/", "https://example.com:8443/", "ftp://example.com", "nonsense"])) assert.equal((await link(url)).status, 400, String(url));
      assert.match((await link(at.replace("/api/docket", "/gone"))).data.error, /404/); assert.equal((await call("/api/shop/site")).data.url, null);
      assert.equal((await call("/api/shop/site", "PUT", { url: at }, { origin: "https://evil.example" })).status, 403); assert.equal((await call("/api/shop/site", "POST", {})).status, 502);
      assert.equal((await link(at)).data.url, at); console.error = () => {};
      assert.equal((await fetch(at, { method: "POST", body: '{"type":"order.updated"}' })).status, 401); // not signed by Docket
      // older orders: their own dates and stages, and none counted as this month's sales
      const before = (await call("/api/overview")).data, who = { name: "Old Ravi", email: "ravi@example.com" }, old = (id, status, extra) => ({ id, status, customer: who, items: [{ name: "Old box" }], total: 700, paid: true, placed_at: "2025-03-04T05:06:07Z", ...extra });
      older = [old("o1", "delivered"), old("o2", "returned"), old("o3", "nonsense"), old("o4", "shipped"), old("o5", "confirmed")];
      const bring = async () => { const all = { added: 0, updated: 0, skipped: [] }; for (let cursor = null; ;) { const r = (await call("/api/shop/site", "POST", { cursor })).data; all.added += r.added; all.updated += r.updated; all.skipped.push(...r.skipped); if (!(cursor = r.next)) return all; } };
      const first = await bring(); assert.equal(first.added, 4); assert.equal(first.skipped.length, 1); assert.match(first.skipped[0], /^o3: status/); assert.equal((await bring()).added, 0, "added twice");
      const cards = (await call("/api/orders")).data.orders, card = (id) => cards.find((o) => o.external_id === id); assert.deepEqual(["o1", "o2", "o4", "o5"].map((id) => card(id).status), ["delivered", "returned", "shipped", "confirmed"]);
      assert.equal(card("o1").tasks, 0); const after = (await call("/api/overview")).data; assert.equal(after.monthTotal, before.monthTotal); assert.equal(got.length, 0, "the website was told what it had just said");
      older[3].status = "cancelled"; assert.equal((await bring()).updated, 1); assert.equal((await shop.getOrder("o4")).status, "cancelled"); // a message that got lost
      // a new order, moved in Docket
      const place = async (id) => { mine.set(id, "confirmed"); await shop.createOrder({ id, customer: { name: "Site Meera", email: "meera@example.com" }, items: [{ name: "Gift box", personal: { "Who's it for": "Maa", "Empty": "" } }], total: 999.5, paid: true }); return (await call("/api/orders")).data.orders.find((o) => o.external_id === id).id; };
      const move = async (id, status) => assert.equal((await call(`/api/orders/${id}`, "PATCH", { status })).status, 200), a = await place("W1");
      for (const status of ["making", "shipped", "out_for_delivery", "delivered", "returned"]) { await move(a, status); await until(status, () => mine.get("W1") === status); }
      assert.equal(got.at(-1).was, "delivered"); assert.equal((await call(`/api/orders/${a}`, "PATCH", { paid: 500 })).status, 200); await until("the payment", () => got.at(-1).paid === 500);
      // a move from the board waits a moment, so Undo can stop it before the website hears
      const u = await place("W8"), step = async (body, want = 200) => assert.equal((await call(`/api/orders/${u}`, "PATCH", body)).status, want), seen = got.length, was = async () => { const o = (await call("/api/orders")).data.orders.find((x) => x.id === u); return o.status; };
      await step({ undo: true }, 409); await step({ status: "shipped", pause: true }); await call("/api/frame"); await step({ undo: true }); assert.equal(await was(), "confirmed"); await step({ undo: true }, 409);
      await new Promise((r) => setTimeout(r, 7600)); await call("/api/frame"); await new Promise((r) => setTimeout(r, 300)); assert.equal(got.length, seen, "the website heard of a move that was undone");
      const [dates] = await change("SELECT confirmed_at, closed_at FROM orders WHERE id = ?", [u]) ?? []; await step({ status: "cancelled", pause: true }); assert.equal(got.length, seen); await until("after the pause", async () => { await new Promise((r) => setTimeout(r, 100)); return mine.get("W8") === "cancelled"; });
      await step({ undo: true }); await until("undone late", () => mine.get("W8") === "confirmed"); if (dates) assert.deepEqual((await change("SELECT confirmed_at, closed_at FROM orders WHERE id = ?", [u]))[0], dates);
      // a chat order has none of the website's stages
      const chatty = (await call("/api/orders")).data.orders.find((o) => !o.external_id && o.total); assert.equal((await call(`/api/orders/${chatty.id}`, "PATCH", { status: "shipped" })).status, 409);
      // cancelled by the customer: Docket follows, and doesn't send it back
      const b = await place("W2"), n = got.length; mine.set("W2", "cancelled"); assert.equal((await shop.updateOrder("W2", { status: "cancelled" })).status, "cancelled"); await call("/api/frame"); await new Promise((r) => setTimeout(r, 400)); assert.equal(got.length, n);
      await assert.rejects(shop.updateOrder("W2", { status: "new" }), (e) => e.status === 400); await assert.rejects(shop.updateOrder("W2", {}), (e) => e.status === 400); await assert.rejects(shop.updateOrder("W9", { status: "ready" }), (e) => e.status === 404);
      // the owner may take it back up, and that is not mistaken for a new cancellation
      await move(b, "confirmed"); await until("taken back up", () => mine.get("W2") === "confirmed"); assert.equal((await shop.getOrder("W2")).status, "confirmed");
      // the customer cancelled but Docket never heard: the website's answer wins
      mine.set("W2", "cancelled"); await move(b, "ready"); await until("cancelled here too", async () => (await shop.getOrder("W2")).status === "cancelled");
      // the website is down: Docket says so, and tries again
      const c = await place("W3"); down = true; await move(c, "shipped"); await until("the note", async () => /500/.test((await call("/api/shop/site")).data.error ?? "")); assert.equal(mine.get("W3"), "confirmed");
      down = false; await change("UPDATE orders SET hook_due = ? WHERE id = ?", [new Date().toISOString(), c]); await call("/api/frame"); await until("the second try", () => mine.get("W3") === "shipped"); await until("the note goes", async () => (await call("/api/shop/site")).data.error === null);
      // products without what they cost the shop
      const products = await shop.getProducts(); assert(products.length && products.every((p) => Object.keys(p).sort().join() === "days,id,name,needs,price"));
      // turned off
      assert.equal((await link("")).data.url, null); const m = got.length; await move(c, "delivered"); await new Promise((r) => setTimeout(r, 400)); assert.equal(got.length, m);
    } finally { console.error = quiet; site.close(); }
  },
  async "someone on WhatsApp only hears about a website order that is theirs"() {
    const { Docket } = await import("../public/docket.mjs"), shop = new Docket((await call("/api/shop/key", "POST")).data.secret, { url: URL_ }), uuid = randomUUID(), was = [order, match, kind, answer];
    const add = (id, customer, secret) => shop.createOrder({ id, customer: { name: "Buyer", ...customer }, items: [{ name: "Secret box", personal: { "Message on the card": secret } }], total: 800, paid: true, address: "1 " + secret + " Lane" });
    await add("PV-1", { phone: "9811100001", email: "one@example.com" }, "zebra"); await add("PV-2", { phone: "9811100002", email: "two@example.com" }, "walrus"); await add(uuid, { email: "three@example.com" }, "ostrich");
    await setMode("auto"); order = {}; match = { items: [], other: [], still_needed: [] }; kind = { intent: "question", sure: 0.95, care: 0.1, asks: 0.95 }; answer = "Yes, we do.";
    let n = 0;
    /** Which of the three orders AI was given to answer this person with. */
    const given = async (from, body) => {
      const start = heard.length, id = ++n; await hook(text("wamid.pv" + id, from, body + " q" + id, { user: "IN.pv" + id, name: "Asker " + id }));
      const facts = await until("the answer for " + body, () => heard.slice(start).find((h) => h.raw.includes("<facts>") && h.raw.includes("q" + id)));
      // Let everything about this person finish, so nothing of theirs is counted for the next one.
      for (let seen = -1, still = 0; still < 8; ) { still = heard.length === seen ? still + 1 : 0; seen = heard.length; await new Promise((r) => setTimeout(r, 100)); }
      return ["zebra", "walrus", "ostrich"].filter((w) => heard.slice(start).some((h) => h.raw.includes(w))).join() + (facts.raw.includes("must send us its order number") ? "?" : "");
    };
    try {
      assert.equal(await given("919811100001", "Where is my order?"), "zebra"); // their own number
      assert.equal(await given("919877700001", "Where is order PV-1?"), "?"); // a number that can be guessed
      assert.equal(await given("919877700002", "Order for two@example.com or 98111 00002?"), "?"); // details anyone may know
      assert.equal(await given("919877700003", "Where is PV-2? I used two@example.com"), "walrus");
      assert.equal(await given("919877700004", "Where is pv-2? phone +91 98111 00002"), "walrus");
      assert.equal(await given("919877700005", "PV-2, one@example.com"), "?"); // someone else's email
      assert.equal(await given("919877700006", `Where is #${uuid.slice(0, 8).toUpperCase()}?`), "ostrich");
      assert.equal(await given("919877700007", "PV-22 or XPV-1, one@example.com"), "?");
    } finally { [order, match, kind, answer] = was; await call("/api/shop/key", "DELETE"); }
  },
  async "an Instagram message becomes a chat, once, and only from a signed webhook"() {
    const forged = JSON.stringify({ object: "instagram", entry: [] });
    assert.equal((await instaRaw(forged)).status, 403); assert.equal((await instaRaw(forged, sign(forged, "other"))).status, 403);
    assert.equal(await (await fetch(`${URL_}/api/webhooks/instagram?hub.mode=subscribe&hub.challenge=77&hub.verify_token=${VERIFY}`)).text(), "77");
    await setMode("off");
    await dm("mid.early", "900001", { text: "too early" }); assert.equal((await chats()).some((c) => c.via === "instagram"), false);
    { const mine = cookie; cookie = ""; assert.equal((await call("/api/shop/instagram")).status, 401); assert.equal((await call("/api/shop/instagram", "POST")).status, 401); cookie = mine; }
    assert.equal((await call("/api/shop/instagram", "POST", {}, { origin: "https://evil.example" })).status, 403);
    assert.deepEqual((await call("/api/shop/instagram")).data, { can: true, account: null });
    for (owns of ["none", "two", "number"]) assert.equal((await call("/api/shop/instagram", "POST")).status, 409); owns = "ok"; assert.equal((await call("/api/shop/instagram")).data.account, null);
    for (let i = 0; i < 2; i++) assert.deepEqual((await call("/api/shop/instagram", "POST")).data, { can: true, account: "test.shop24" });
    assert(calls.some((c) => c.method === "POST" && c.url === `/v27.0/${ACCOUNT}/subscribed_apps` && c.body.subscribed_fields === "messages"));
    await Promise.all([1, 2, 3].map(() => dm("mid.1", "900001", { text: "28 T-shirts please" })));
    const c = await until("a named chat", () => chat("Insta Meera"));
    assert.equal(c.via, "instagram"); assert.equal(c.phone, null); assert.equal(c.unread, 1); assert.equal((await chat("Asha")).via, "whatsapp");
    await dm("mid.2", "900001", { attachments: [{ type: "image", payload: { url: "https://evil.example/x" } }] }, { key: SECRET });
    await dm("mid.3", "900001", { attachments: [{ type: "ig_reel", payload: { url: "https://x" } }] }); await dm("mid.else", "900009", { text: "hi" }, { account: "17841499999999999" });
    const t = await thread(c.id); assert.equal(t.via, "instagram");
    assert.deepEqual(t.messages.map((m) => [m.type, m.body, m.media]), [["text", "28 T-shirts please", false], ["image", "Photo", false], ["reel", "Shared a reel", false]]);
    await dm("mid.1", "900001", { is_deleted: true }); assert.equal((await thread(c.id)).messages[0].body, "Deleted this message");
    const other = JSON.stringify({ object: "instagram", entry: [{ id: ACCOUNT, time: 1, changes: [{ field: "messages", value: { sender: { id: "900004" }, recipient: { id: ACCOUNT }, timestamp: secs(60), message: { mid: "mid.changes", text: "the other shape" } } }, { field: "comments", value: { id: "1", text: "a comment" } }] }] });
    assert.equal((await instaRaw(other, sign(other))).status, 200); const o = (await chats()).find((x) => x.body === "the other shape"); assert(Math.abs(Date.now() - 60_000 - Date.parse(o.at)) < 10_000);
    await dm("mid.n1", "900002", { text: "no name" }); await until("a nameless chat", async () => (await chats()).find((x) => x.body === "no name" && x.name === "Instagram customer"));
  },
  async "Instagram photos, voice notes, posts and reels open, and nothing is fetched from elsewhere"() {
    const at = `http://127.0.0.1:${META}/ig/`, a = (type, url, more) => ({ type, payload: { ...(url && { url }), ...more } }); await setMode("off");
    await dm("m.album", "900020", { attachments: [a("image", at + "photo"), a("image", at + "moved"), a("audio", at + "voice")] }); await dm("m.reel", "900020", { attachments: [a("ig_reel", at + "reel", { title: "Pink tote" })] });
    await dm("m.post", "900020", { attachments: [a("ig_post", "https://www.instagram.com/p/abc/")] }); await dm("m.story", "900020", { text: "how much?", reply_to: { story: { url: at + "story", id: "1" } } });
    await dm("m.once", "900020", { attachments: [{ type: "ephemeral" }] }); await dm("m.away", "900020", { attachments: [a("image", at + "away")] }); await dm("m.page", "900020", { attachments: [a("share", at + "page")] });
    const c = await until("a chat", async () => (await chats()).find((x) => x.body === "Shared a post")), all = async () => (await thread(c.id)).messages, ms = await all();
    assert.deepEqual(ms.map((m) => [m.type, m.body, m.media]), [["image", "Photo", true], ["image", "Photo", true], ["audio", "Voice note", true], ["reel", "Shared a reel: Pink tote", true], ["share", "Shared a post: https://www.instagram.com/p/abc/", false], ["story", "Replied to your story: how much?", true], ["other", "View-once photo or video. Open Instagram to see it", false], ["image", "Photo", true], ["share", "Shared a post", true]]);
    const open = async (m) => { const r = await fetch(`${URL_}/api/inbox/${c.id}/files/${m.id}`, { headers: { cookie } }); return [r.status, await r.text()]; };
    await pause(500); assert.deepEqual(await open(ms[0]), [200, "insta photo"]); assert.deepEqual(await open(ms[1]), [200, "insta photo"]); assert.deepEqual(await open(ms[3]), [200, "insta reel"]); assert.deepEqual(await open(ms[5]), [200, "insta story"]);
    assert.equal((await open(ms[7]))[0], 502); assert.equal((await open(ms[8]))[0], 502); assert(calls.filter((x) => x.url.startsWith("/ig/")).every((x) => !x.auth), "a token was sent for a file");
    igGone = true; assert.equal((await open(ms[0]))[0], 200); assert.equal((await open(ms[3]))[0], 200); assert.equal((await open(ms[5]))[0], 502, "a story was kept"); igGone = false;
    await dm("m.album", "900020", { is_deleted: true }); assert.deepEqual((await all()).slice(0, 3).map((m) => [m.body, m.media]), Array(3).fill(["Deleted this message", false])); assert.equal((await open(ms[0]))[0], 404);
    assert.equal((await sql("SELECT COUNT(*) AS n FROM files WHERE message_id = ?", [ms[0].id]))[0].n * 1, 0);
  },
  async "replies typed in the Instagram app show up once, and Docket's own don't show twice"() {
    const echo = (mid, to, message) => { const now = Date.now(), raw = JSON.stringify({ object: "instagram", entry: [{ id: ACCOUNT, time: now, messaging: [{ sender: { id: ACCOUNT }, recipient: { id: to }, timestamp: now, message: { mid, is_echo: true, ...message } }] }] }); return instaRaw(raw, sign(raw)); };
    await dm("p.1", "900030", { text: "is it ready" }); const c = await until("a chat", async () => (await chats()).find((x) => x.body === "is it ready")), mine = async () => (await thread(c.id)).messages.filter((m) => m.direction === "out").map((m) => m.body); assert.equal(c.unread, 1);
    await echo("p.2", "900030", { text: "Yes, today" }); await echo("p.2", "900030", { text: "Yes, today" }); assert.deepEqual(await mine(), ["Yes, today"]); assert.equal((await chats()).find((x) => x.id === c.id).unread, 0);
    await echo("p.3", "900030", { text: "Yes, today" }); assert.deepEqual(await mine(), ["Yes, today", "Yes, today"], "the same words sent twice from a phone are two messages");
    const say = (text) => call(`/api/inbox/${c.id}`, "POST", { messageId: randomUUID(), text }); await say("From Docket"); await echo(`mid.out${n}`, "900030", { text: "From Docket" }); await echo("early.id", "900030", { text: "From  Docket" });
    const long = "word ".repeat(300).trim(); await say(long); for (const [i, s] of sends().slice(-2).entries()) await echo("part" + i, "900030", s.body.message); assert.deepEqual((await mine()).slice(2), ["From Docket", long]);
    await echo("p.4", "900031", { text: "Hello from us" }); assert((await chats()).some((x) => x.body === "Hello from us" && x.direction === "out")); await echo("p.5", "900030", { attachments: [{ type: "image", payload: { url: `http://127.0.0.1:${META}/ig/photo` } }] });
    const last = (await thread(c.id)).messages.at(-1); assert.deepEqual([last.direction, last.body, last.media, last.by_ai], ["out", "Photo", true, 0]);
  },
  async "WhatsApp's rarer messages say what they are, and edits and deletions are followed"() {
    const send = (id, type, part, more) => hook(text(id, "919822200001", "", { user: "IN.rare", name: "Rare", type: { type, text: undefined, [type]: part, ...more } }));
    await send("r.1", "order", { catalog_id: "1", text: "gift wrap please", product_items: [{ product_retailer_id: "MUG-1", quantity: 2, item_price: 240, currency: "INR" }] });
    await send("r.2", "contacts", [{ name: { formatted_name: "Kiran" }, phones: [{ phone: "+91 98000 00000" }] }]); await send("r.3", "unsupported", { type: "poll_creation" }); await send("r.4", "unsupported", {}, { errors: [{ code: 131051 }] });
    await send("r.5", "interactive", { type: "product", product: { title: "Blue mug" } }); await hook(text("r.6", "919822200001", "20 mugs", { user: "IN.rare", name: "Rare" })); await hook(text("r.7", "919822200001", "my secret", { user: "IN.rare", name: "Rare" }));
    await send("r.8", "edit", { original_message_id: "r.6", message: { type: "text", text: { body: "30 mugs" } } }); await send("r.9", "revoke", { original_message_id: "r.7" });
    assert.deepEqual((await thread((await chat("Rare")).id)).messages.map((m) => m.body), ["Order from your WhatsApp catalogue: 2 × MUG-1 at INR 240, gift wrap please", "Shared a contact: Kiran, +91 98000 00000", "Sent a poll. Open WhatsApp to see it", "Sent something only WhatsApp can show, such as a view-once photo. Open WhatsApp to see it", "Asked about Blue mug", "30 mugs", "Deleted this message"]);
  },
  async "replies typed in the WhatsApp Business app show up once, and Docket leaves that message to the owner"() {
    const who = { user: "IN.app", name: "App user" }, from = "919822200002", echo = async (id, part, ago = 0, to = { to: from, to_user_id: "IN.app" }) => {
      const raw = JSON.stringify({ object: "whatsapp_business_account", entry: [{ id: WABA, changes: [{ field: "smb_message_echoes", value: { messaging_product: "whatsapp", metadata: { phone_number_id: PHONE_ID }, contacts: [{ wa_id: from, user_id: "IN.app" }], message_echoes: [{ from: "15550001111", ...to, id, timestamp: secs(ago), ...part }] } }] }] });
      assert.equal((await hookRaw(raw, sign(raw))).status, 200);
    }, says = (body) => ({ type: "text", text: { body } });
    await setMode("off"); await hook(text("a.1", from, "is it ready?", { ...who, ago: 60 })); const c = await chat("App user"), mine = async () => (await thread(c.id)).messages.filter((m) => m.direction === "out"); assert.equal(c.unread, 1);
    await Promise.all([1, 2, 3].map(() => echo("a.2", says("Yes, come by 5"), 30))); let ms = await mine(); assert.deepEqual(ms.map((m) => [m.body, m.by_ai]), [["Yes, come by 5", 0]]);
    const now = await chat("App user"); assert.deepEqual([now.id, now.unread], [c.id, 0], "the phone reply went to another chat, or left it unread");
    await hook(text("a.3", from, "and the bill?", { ...who, ago: 10 })); await echo("a.4", says("late echo"), 20); assert.equal((await chat("App user")).unread, 1, "an old reply hid a newer question");
    await echo("a.5", { type: "edit", edit: { original_message_id: "a.2", message: { type: "text", text: { body: "Yes, come by 6" } } } }); await echo("a.6", { type: "edit", edit: { original_message_id: "a.1", message: { type: "text", text: { body: "changed" } } } }); await echo("a.7", { type: "revoke", revoke: { original_message_id: "a.4" } });
    ms = (await thread(c.id)).messages; assert(ms.some((m) => m.body === "is it ready?")); assert.deepEqual((await mine()).map((m) => m.body), ["Yes, come by 6", "Deleted this message"]);
    // Docket's own message, sent back to us, isn't shown twice.
    const count = (await mine()).length; await call(`/api/inbox/${c.id}`, "POST", { messageId: randomUUID(), text: "From Docket" }); const [row] = await sql("SELECT wamid FROM messages WHERE conversation_id = ? AND body = 'From Docket'", [c.id]); await echo(row.wamid, says("From Docket")); assert.equal((await mine()).length, count + 1);
    // No phone number, only the user id: still the same chat.
    await echo("a.8", says("by id"), 0, { to_user_id: "IN.app" }); assert((await mine()).some((m) => m.body === "by id"));
    // With Docket answering, a reply from the phone stops Docket's.
    await setMode("auto"); const before = sends().length; await hook(text("a.9", from, "28 T-shirts please", who)); await echo("a.10", says("I'll handle this one")); await pause(9000);
    assert.equal(sends().length, before, "Docket answered after the owner did"); assert.equal((await thread(c.id)).draft, null); await setMode("off");
  },
  async "replies on Instagram fit its limits, and Docket answers there too"() {
    const c = await chat("Insta Meera"), say = (text, id = randomUUID()) => call(`/api/inbox/${c.id}`, "POST", { messageId: id, text }), out = (from) => sends().slice(from).map((s) => s.body);
    let before = sends().length; const id = randomUUID(); await Promise.all([say("hello", id), say("hello", id)]);
    assert.deepEqual(out(before), [{ recipient: { id: "900001" }, message: { text: "hello" } }]); assert.equal(sends().at(-1).url, `/v27.0/${ACCOUNT}/messages`); assert.equal(sends().at(-1).auth, `Bearer ${INSTA}`);
    const link = "https://example.com/q/abcdefghijklmnopqrstuvwx", long = Array.from({ length: 30 }, () => "મારે ટી-શર્ટ જોઈએ છે").join("\n") + ` 🙏 ${link}`; before = sends().length;
    assert.equal((await say(long)).status, 200); const parts = out(before).map((b) => b.message.text);
    assert(parts.length > 1 && parts.every((p) => Buffer.byteLength(p) <= 1000)); assert(parts.at(-1).endsWith(link)); assert.equal(parts.join(" ").replace(/\s+/g, " "), long.replace(/\s+/g, " "));
    assert((await say("🙏".repeat(600))).status === 200 && !sends().at(-1).body.message.text.includes("\ufffd"));
    insta = "expired"; let r = await say("x"); assert.equal(r.status, 502); assert.match(r.data.error, /Instagram access token/); assert(!r.data.error.includes("secret detail"));
    insta = "second"; r = await say("a".repeat(990) + " " + "b".repeat(50)); assert.match(r.data.error, /Only part/); insta = "ok";
    await dm("mid.old", "900003", { text: "yesterday" }, { ago: 25 * 3600 }); const old = await until("an old chat", async () => (await chats()).find((x) => x.body === "yesterday")); before = sends().length;
    r = await call(`/api/inbox/${old.id}`, "POST", { messageId: randomUUID(), text: "hi" }); assert.equal(r.status, 409); assert.match(r.data.error, /until they write again/);
    assert.deepEqual((await call(`/api/inbox/${old.id}/templates`)).data.templates, []); assert.equal((await call(`/api/inbox/${old.id}`, "POST", { messageId: randomUUID(), template: "hello_world", language: "en_US", values: [] })).status, 409); assert.equal(sends().length, before);
    const was = [order, kind, match, answer]; order = { address: null, due: null }; kind = { intent: "details", sure: 0.95, care: 0.1 }; match = { items: [], other: [], still_needed: [] }; answer = null;
    try {
      await setMode("auto"); before = sends().length; const start = heard.length;
      await dm("mid.auto", "900001", { text: "28 T-shirts for my team" });
      const t = await until("Docket's answer", async () => { const x = await thread(c.id); return x.messages.at(-1).by_ai && x; });
      assert.equal(sends().at(-1).body.recipient.id, "900001"); assert.equal(sends().length, before + 1); assert.equal(t.order.quantity, 28);
      assert(!heard.slice(start).some((h) => h.raw.includes("Insta Meera") || h.raw.includes("900001")), "a name or id reached the AI");
    } finally { [order, kind, match, answer] = was; }
  },
  async "password guessing is slowed down"() {
    let last;
    for (let i = 0; i < 11; i++) last = await call("/api/auth/login", "POST", { email: "owner@example.com", password: "guess" });
    assert.equal(last.status, 429);
  },
};

/* ---------- run ---------- */
const dir = mkdtempSync(path.join(tmpdir(), "docket-test-"));
async function sql(q, params) {
  if (!PG) { const db = new DatabaseSync(path.join(dir, "docket.db")); try { return db.prepare(q).all(...params); } finally { db.close(); } }
  let i = 0; const c = new pg.Client({ connectionString: PG }); await c.connect();
  try { return (await c.query(q.replace(/\?/g, () => `$${++i}`), params)).rows; } finally { await c.end(); }
}
async function change(q, params) {
  if (PG) return sql(q, params);
  const db = new DatabaseSync(path.join(dir, "docket.db")); try { db.exec("PRAGMA busy_timeout = 3000"); db.prepare(q).run(...params); } finally { db.close(); }
}
// The live database still has tables from the first version of Docket. Start from the same place, and leave them alone.
const OLD = ["CREATE TABLE IF NOT EXISTS workspace (id TEXT PRIMARY KEY, state TEXT NOT NULL, version INTEGER NOT NULL, updated_at TEXT NOT NULL)", "CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, source TEXT NOT NULL, kind TEXT NOT NULL, received_at TEXT NOT NULL, payload TEXT NOT NULL)"];
for (const q of OLD) await change(q, []);
await change("INSERT INTO events (id, source, kind, received_at, payload) VALUES (?, ?, ?, ?, ?)", ["old", "meta", "x", "2026-12-16", "{}"]);
let log = "";
await new Promise((r) => meta.listen(META, "127.0.0.1", r));
await new Promise((r) => sarvam.listen(SARVAM, "127.0.0.1", r));
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
  env: { ...process.env, DATABASE_URL: PG, VERCEL: "", DOCKET_DATA_DIR: dir, META_GRAPH_URL: `http://127.0.0.1:${META}`, META_ACCESS_TOKEN: TOKEN, META_APP_SECRET: SECRET, INSTAGRAM_ACCESS_TOKEN: INSTA, INSTAGRAM_APP_SECRET: INSTA_SECRET, META_VERIFY_TOKEN: VERIFY, DOCKET_SETUP_CODE: CODE, SARVAM_URL: `http://127.0.0.1:${SARVAM}`, SARVAM_API_KEY: AI_KEY, SARVAM_VOICE_KEY: VOICE_KEY, SARVAM_ORG_ID: "org1", SARVAM_WORKSPACE_ID: "ws1", SARVAM_AGENT_ID: "agent1", DOCKET_LOCAL_SITES: "1", DOCKET_READ_WAIT_MS: "300", CONTACT_EMAIL: CONTACT },
});
for (const s of [app.stdout, app.stderr]) s.on("data", (d) => (log += d));
let failed = 0;
try {
  for (let i = 0; ; i++) {
    if (await fetch(`${URL_}/robots.txt`).then(() => true, () => false)) break;
    if (i > 100 || app.exitCode !== null) throw new Error("the app didn't start\n" + log);
    await new Promise((r) => setTimeout(r, 200));
  }
  for (const [name, run] of Object.entries(checks)) {
    try { await run(); console.log("ok    " + name); } catch (e) { failed++; console.log("FAIL  " + name + "\n      " + (e.stack ?? e).split("\n").slice(0, 12).join("\n      ")); }
  }
  assert(!log.includes(INSTA) && !log.includes(INSTA_SECRET) && !log.includes(TOKEN) && !log.includes(SECRET) && !log.includes(AI_KEY) && !log.includes(VOICE_KEY), "a secret reached the logs");
} finally {
  app.kill(); meta.close(); meta.closeAllConnections(); sarvam.close(); sarvam.closeAllConnections();
  await new Promise((r) => (app.exitCode !== null || app.signalCode ? r() : app.once("exit", r)));
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log(failed ? `\n${failed} failed\n${log.slice(-3000)}` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
