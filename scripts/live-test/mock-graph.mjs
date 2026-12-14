// Fake Meta Graph API: records every request and answers like WhatsApp / Instagram would.
import http from "node:http";
import fs from "node:fs";
const log = process.argv[2];
let n = 0;
http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    fs.appendFileSync(log, JSON.stringify({ method: req.method, url: req.url, auth: req.headers.authorization, body: body ? JSON.parse(body) : null }) + "\n");
    res.setHeader("content-type", "application/json");
    if (req.method === "POST" && /\/12345\/messages$/.test(req.url)) return res.end(JSON.stringify({ messaging_product: "whatsapp", messages: [{ id: `wamid.OUT${++n}` }] }));
    if (req.method === "POST" && /\/me\/messages$/.test(req.url)) return res.end(JSON.stringify({ recipient_id: "IGUSER1", message_id: `igmid.OUT${++n}` }));
    if (req.method === "GET" && /\/12345\?/.test(req.url)) return res.end(JSON.stringify({ verified_name: "Test Gifts", display_phone_number: "+91 90000 00000", quality_rating: "GREEN" }));
    if (req.method === "GET" && /\/me\?/.test(req.url)) return res.end(JSON.stringify({ username: "testgifts", name: "Test Gifts" }));
    if (req.method === "GET" && /\/IGUSER1\?/.test(req.url)) return res.end(JSON.stringify({ name: "Riya Shah", username: "riya.s" }));
    res.statusCode = 404;
    res.end(JSON.stringify({ error: { message: "Unknown mock path", code: 100 } }));
  });
}).listen(4010, "127.0.0.1", () => console.log("mock graph on 4010"));
