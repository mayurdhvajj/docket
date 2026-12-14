// End-to-end test of the live workspace against the fake Graph API.
import crypto from "node:crypto";
import fs from "node:fs";
const B = "http://localhost:3100";
const SECRET = "app-secret-test";
const LOG = process.argv[2];
let cookie = "";
let pass = 0, fail = 0;
const ok = (cond, msg, extra) => { if (cond) { pass++; console.log("  ✓", msg); } else { fail++; console.log("  ✗", msg, extra ?? ""); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sign = (raw, secret = SECRET) => "sha256=" + crypto.createHmac("sha256", secret).update(raw).digest("hex");
async function hook(path, body, secret) {
  const raw = JSON.stringify(body);
  return fetch(B + path, { method: "POST", headers: { "content-type": "application/json", "x-hub-signature-256": sign(raw, secret) }, body: raw });
}
const api = (p, body) => fetch(B + p, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", cookie }, body: body ? JSON.stringify(body) : undefined });
const cmd = async (name, args) => { const r = await api("/api/app/command", { name, args }); return { status: r.status, body: await r.json() }; };
const state = async () => (await (await api("/api/app/state")).json()).state;
const graph = () => (fs.existsSync(LOG) ? fs.readFileSync(LOG, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);

const wa = (id, from, text, name = "Neha Patel") => ({ object: "whatsapp_business_account", entry: [{ id: "WABA", changes: [{ field: "messages", value: { messaging_product: "whatsapp", metadata: { phone_number_id: "12345" }, contacts: [{ wa_id: from, profile: { name } }], messages: [{ from, id, timestamp: "1", type: "text", text: { body: text } }] } }] }] });
const waStatus = (id, status) => ({ object: "whatsapp_business_account", entry: [{ id: "WABA", changes: [{ field: "messages", value: { metadata: { phone_number_id: "12345" }, statuses: [{ id, status, recipient_id: "919876543210" }] } }] }] });

console.log("Webhook handshake & security");
let r = await fetch(`${B}/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=vt-test&hub.challenge=CH123`);
ok(r.status === 200 && (await r.text()) === "CH123", "WhatsApp verify handshake returns the challenge");
r = await fetch(`${B}/api/webhooks/instagram?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=x`);
ok(r.status === 403, "Wrong verify token is refused");
r = await fetch(`${B}/api/webhooks/whatsapp`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(wa("wamid.X", "911", "hi")) });
ok(r.status === 401, "Unsigned webhook is refused");
r = await hook("/api/webhooks/whatsapp", wa("wamid.X", "911", "hi"), "wrong-secret");
ok(r.status === 401, "Webhook signed with the wrong secret is refused");

console.log("Login");
r = await api("/api/app/state");
ok(r.status === 401, "State API needs login");
r = await fetch(`${B}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: "nope" }) });
ok(r.status === 401, "Wrong password refused");
r = await fetch(`${B}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: "test-password-123" }) });
cookie = (r.headers.get("set-cookie") ?? "").split(";")[0];
ok(r.status === 200 && cookie.startsWith("docket_session="), "Correct password sets a session cookie");
let s = await state();
ok(s && s.products.length === 0 && s.rules.mode === "copilot", "New workspace is empty and in Copilot mode");
r = await api("/api/app/command", { name: "ingestInbound", args: [{}] });
ok(r.status === 400, "Dashboard cannot run server-only commands");

console.log("Set up the business");
await cmd("updateBusiness", [{ name: "Test Gifts", owner: "Mayur", city: "Surat", upiId: "testgifts@okicici" }]);
const csv = "name,cost,price,stock,tags,category\nPersonalised mug,180,399,40,personalised;mug,personalised\nScented candle,120,299,60,candle;romantic,gift\nChocolate box,150,349,50,chocolate;sweet,gift\nPhoto frame,160,399,30,photo;frame;personalised,personalised\nTeddy bear,140,349,25,teddy;romantic,gift\nKeychain,40,149,100,keychain;filler,filler";
let c = await cmd("importCsv", [csv]);
ok(c.status === 200 && c.body.result?.added === 6, "CSV import adds 6 products", c.body);

console.log("Inbound WhatsApp message (Copilot: reply waits for approval)");
r = await hook("/api/webhooks/whatsapp", wa("wamid.IN1", "919876543210", "Hi, 15 gifts for my boyfriend, budget 3000, deliver by 28 December to 395007"));
ok(r.status === 200, "Signed webhook accepted");
await sleep(400);
s = await state();
const cust = s.customers.find((x) => x.phone === "919876543210");
ok(cust?.name === "Neha Patel", "Customer created from the WhatsApp profile name");
const conv = s.conversations.find((x) => x.customerId === cust?.id);
ok(conv?.channel === "whatsapp" && conv.lastInboundAt, "WhatsApp conversation created with last-inbound time");
const enq = s.enquiries.find((e) => e.convId === conv?.id);
ok(enq && enq.req.quantity === 15 && enq.req.budget === 3000, "Enquiry extracted: 15 gifts, ₹3,000", enq?.req);
const draft = s.messages.find((m) => m.convId === conv?.id && m.status === "draft");
ok(!!draft, "AI reply drafted, waiting for approval");
ok(graph().filter((g) => g.method === "POST").length === 0, "Nothing sent to WhatsApp before approval");

r = await hook("/api/webhooks/whatsapp", wa("wamid.IN1", "919876543210", "Hi, 15 gifts for my boyfriend, budget 3000, deliver by 28 December to 395007"));
s = await state();
ok(s.messages.filter((m) => m.externalId === "wa:wamid.IN1").length === 1, "Duplicate webhook delivery is ignored");

console.log("Owner approves → sent through the WhatsApp API");
await cmd("approveDraft", [draft.id]);
await sleep(800);
const sent = graph().filter((g) => g.method === "POST" && g.url.endsWith("/12345/messages"));
ok(sent.length === 1 && sent[0].body.to === "919876543210" && sent[0].body.type === "text" && sent[0].auth === "Bearer test-wa-token", "WhatsApp Cloud API called with the right number, body and token", sent);
s = await state();
let m = s.messages.find((x) => x.id === draft.id);
ok(m.delivery?.status === "sent" && m.externalId === "wa:wamid.OUT1", "Message marked sent with WhatsApp's message id", m.delivery);
const quote = s.quotes.find((q) => q.enquiryId === enq.id && q.status === "sent");
ok(quote && sent[0].body.text.body.includes(`http://localhost:3100/quote/${quote.token}`), "Reply carries the live quote link", sent[0]?.body?.text?.body);
ok(quote && quote.token.length >= 12, "Quote token is long and random");

console.log("Delivery receipts");
await hook("/api/webhooks/whatsapp", waStatus("wamid.OUT1", "read"));
await hook("/api/webhooks/whatsapp", waStatus("wamid.OUT1", "delivered"));
s = await state();
m = s.messages.find((x) => x.id === draft.id);
ok(m.delivery?.status === "read", "Read receipt applied; a late 'delivered' does not move it backwards", m.delivery);

console.log("Customer quote page (public)");
r = await fetch(`${B}/api/public/quote/${quote.token}/state`);
let pv = (await r.json()).state;
ok(r.status === 200 && pv.products.every((p) => p.cost === 0) && pv.rules.minMargin === 0 && pv.customers.length === 1 && pv.messages.length === 0, "Public view hides costs, margins, chats and other customers");
r = await fetch(`${B}/api/public/quote/nottherealtoken1/state`);
ok(r.status === 404, "Unknown token is 404");
const price0 = quote.price;
r = await fetch(`${B}/api/public/quote/${quote.token}/command`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "customerUpdateQuote", args: [quote.token, { price: 1, discountPct: 90, status: "accepted" }] }) });
s = await state();
let q2 = s.quotes.find((q) => q.id === quote.id);
ok(q2.price === price0 && q2.discountPct === 0 && q2.status === "sent", "Customer cannot change price, discount or status");
r = await fetch(`${B}/api/public/quote/${quote.token}/command`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "setStage", args: [enq.id, "lost"] }) });
ok(r.status === 403, "Customer cannot run owner commands");
r = await fetch(`${B}/api/public/quote/${quote.token}/command`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "customerUpdateQuote", args: [quote.token, { packaging: "premium" }] }) });
s = await state();
q2 = s.quotes.find((q) => q.id === quote.id);
ok(q2.packaging === "premium" && q2.price === price0 + s.rules.premiumPackagingCharge, "Premium packaging priced on the server", { price: q2.price, price0 });
r = await fetch(`${B}/api/public/quote/${quote.token}/command`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "acceptQuoteByToken", args: [quote.token] }) });
s = await state();
const order = s.orders.find((o) => o.quoteId === quote.id);
ok(r.status === 200 && order?.status === "awaiting_advance", "Customer approves → order created", order?.id);
const payDraft = s.messages.filter((x) => x.convId === conv.id).at(-1);
ok(payDraft.status === "draft" && payDraft.text.includes(`/quote/${quote.token}#pay`), "Payment request drafted with the quote page link (Copilot)");
r = await fetch(`${B}/api/public/quote/${quote.token}/command`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "customerClaimPayment", args: [quote.token, "412345678901"] }) });
s = await state();
const claim = s.payments.find((p) => p.orderId === order.id && p.status === "claimed");
ok(claim && claim.ref === "412345678901", "Customer 'I've paid' records a claim with UTR, order still unpaid");
ok(s.orders.find((o) => o.id === order.id).status === "awaiting_advance", "Claim alone does not mark the order paid");
await cmd("verifyPayment", [claim.id, "received"]);
await sleep(800);
s = await state();
ok(s.orders.find((o) => o.id === order.id).status === "in_production", "Owner confirms receipt → order in production");
const conf = s.messages.filter((x) => x.convId === conv.id).at(-1);
ok(conf.status === "sent" && conf.delivery?.status === "sent", "Payment confirmation auto-sent on WhatsApp", conf.delivery);

console.log("Instagram (Semi-auto: simple replies go out on their own)");
await cmd("updateRules", [{ mode: "semi" }]);
const ig = { object: "instagram", entry: [{ id: "IGBIZ", time: 1, messaging: [{ sender: { id: "IGUSER1" }, recipient: { id: "IGBIZ" }, timestamp: 1, message: { mid: "aWdfZAG1", text: "hi do you make gift hampers?" } }] }] };
r = await hook("/api/webhooks/instagram", ig);
ok(r.status === 200, "Instagram webhook accepted (falls back to META_APP_SECRET)");
await sleep(900);
s = await state();
const ic = s.customers.find((x) => x.igId === "IGUSER1");
ok(ic?.name === "Riya Shah" && ic.handle === "riya.s", "Instagram profile name and username looked up", ic);
const igConv = s.conversations.find((x) => x.customerId === ic?.id);
const igReply = s.messages.filter((x) => x.convId === igConv?.id && x.from === "ai").at(-1);
const igSent = graph().filter((g) => g.method === "POST" && g.url.endsWith("/me/messages"));
ok(igReply?.status === "sent" && igSent.length === 1 && igSent[0].body.recipient.id === "IGUSER1" && igSent[0].auth === "Bearer test-ig-token", "Reply auto-sent through the Instagram API", { igReply, igSent });
ok(igReply?.delivery?.status === "sent" && igReply.externalId?.startsWith("ig:igmid."), "Instagram message id recorded", igReply?.delivery);
// echo of our own reply, and a reply the owner typed in the Instagram app
const echo = (mid, text) => ({ object: "instagram", entry: [{ id: "IGBIZ", time: 2, messaging: [{ sender: { id: "IGBIZ" }, recipient: { id: "IGUSER1" }, timestamp: 2, message: { mid, text, is_echo: true } }] }] });
await hook("/api/webhooks/instagram", echo(igReply.externalId.slice(3), igReply.text));
await hook("/api/webhooks/instagram", echo("ownerTyped1", "Yes! Sharing our catalogue now"));
s = await state();
const igMsgs = s.messages.filter((x) => x.convId === igConv.id);
ok(igMsgs.filter((x) => x.text === igReply.text).length === 1, "Echo of Docket's own reply is not duplicated");
ok(igMsgs.some((x) => x.from === "owner" && x.text === "Yes! Sharing our catalogue now"), "Reply typed in the Instagram app shows in the chat as yours");

console.log("Status page & test message");
r = await api("/api/app/status?check=1");
const st = await r.json();
ok(st.whatsapp.check?.ok && st.instagram.check?.ok && !JSON.stringify(st).includes("test-wa-token"), "Connection check works and never returns tokens", st.whatsapp.check);
r = await api("/api/app/test-message", { channel: "whatsapp", to: "91 98765 43210", text: "ping" });
ok(r.status === 200, "Test message endpoint sends");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
