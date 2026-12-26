// Connects your website to Docket: sends your orders there, and hears about every change made in Docket.
// Guide: https://www.mydocket.store/developers
// One file, nothing to install. Works on Node 20 or newer, Deno, Bun, and server functions on Vercel, Netlify or Cloudflare.
// Use it on your server only: anyone who can read your key can add orders to your shop.

/** @typedef {"new" | "quoted" | "confirmed" | "making" | "ready" | "shipped" | "out_for_delivery" | "delivered" | "cancelled" | "returned"} Status */
/** @typedef {{ id: string, number: number, status: Status, total: number, paid: number, due: string | null }} DocketOrder */
/**
 * @typedef {object} NewOrder
 * @property {string | number} id Your own order number. Sending the same one again never makes a second order.
 * @property {{ name: string, phone?: string, email?: string }} customer
 * @property {{ name: string, quantity?: number, options?: string, personal?: Record<string, string> }[]} items `personal` is what the customer filled in, such as a gift message. Docket only tells it to that customer.
 * @property {number} total The full price in rupees. Paise are rounded.
 * @property {boolean | number} [paid] true, or the rupees received so far. Leave it out for cash on delivery.
 * @property {string | null} [due] The delivery date, like "2027-01-20".
 * @property {string} [address]
 * @property {string} [note]
 * @property {Exclude<Status, "new" | "quoted">} [status] Only for older orders. A new one starts as "confirmed".
 * @property {string} [placed_at] When it was ordered, for older orders, like "2026-12-20T10:30:00Z".
 */
/** @typedef {{ id: string, name: string, price: number, days: number, needs: string | null }} Product `days` is how long it takes to make. */
/**
 * @typedef {object} Handlers
 * @property {(order: DocketOrder, was: Status | null) => Promise<{ status?: Status } | void> | { status?: Status } | void} order Runs when an order changes in Docket. Save the new status. `was` is the status Docket thinks your website has. If the customer cancelled and Docket doesn't know yet, return { status: "cancelled" }.
 * @property {(cursor: string | null) => Promise<{ orders: NewOrder[], next?: string | null }>} [orders] Gives Docket your older orders, up to 100 at a time, oldest first. `next` is handed back to you as `cursor` for the following page.
 */

export class DocketError extends Error {
  /** @param {string} message @param {number} status 0 when Docket couldn't be reached */
  constructor(message, status) {
    super(message);
    this.name = "DocketError";
    this.status = status;
  }
}

export class Docket {
  #key;
  #url;

  /** @param {string | undefined} key The key from Rules & automation in Docket @param {{ url?: string }} [options] */
  constructor(key, { url = "https://www.mydocket.store" } = {}) {
    if (typeof document !== "undefined") throw new DocketError("Use Docket on your server, not in a web page: visitors would see your key.", 0);
    if (!key) throw new DocketError("Your Docket key is missing.", 0);
    this.#key = key;
    this.#url = url.replace(/\/+$/, "");
  }

  /** Adds an order to Docket. Safe to call again with the same id. @param {NewOrder} order @returns {Promise<DocketOrder>} */
  async createOrder(order) {
    return (await this.#send("/api/v1/orders", { method: "POST", body: JSON.stringify(order) })).order;
  }

  /** Where an order is now, by your own order number. @param {string | number} id @returns {Promise<DocketOrder>} */
  async getOrder(id) {
    return (await this.#send(`/api/v1/orders/${encodeURIComponent(id)}`, { method: "GET" })).order;
  }

  /** Tells Docket about a change made on your website. @param {string | number} id @param {{ status?: Status, paid?: boolean | number }} change @returns {Promise<DocketOrder>} */
  async updateOrder(id, change) {
    return (await this.#send(`/api/v1/orders/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(change) })).order;
  }

  /** What the shop sells now, from its catalogue in Docket. @returns {Promise<Product[]>} */
  async getProducts() {
    return (await this.#send("/api/v1/products", { method: "GET" })).products;
  }

  /**
   * Answers Docket's messages. Use what it returns as the POST route of the address you give Docket.
   * @param {Handlers} handlers @returns {(request: Request) => Promise<Response>}
   */
  webhook(handlers) {
    return async (request) => {
      let event;
      try {
        event = await this.readEvent(await request.text(), request.headers.get("docket-signature"));
      } catch {
        return Response.json({ error: "Not from Docket" }, { status: 401 });
      }
      try {
        if (event.type === "order.updated") return Response.json((await handlers.order(event.order, event.was ?? null)) ?? {});
        if (event.type === "orders.list") return handlers.orders ? Response.json(await handlers.orders(event.cursor ?? null)) : Response.json({ error: "Not set up" }, { status: 501 });
        return Response.json({ ok: true });
      } catch (e) {
        // Docket sends it again later.
        console.error("[docket] couldn't handle a message from Docket", e);
        return Response.json({ error: "Try again" }, { status: 500 });
      }
    };
  }

  /**
   * Checks that a message came from Docket and returns it. Only needed when `webhook` doesn't fit your framework.
   * @param {string} body The body exactly as it arrived @param {string | null | undefined} signature The docket-signature header
   * @returns {Promise<{ type: string, order?: any, was?: Status | null, cursor?: string | null }>}
   */
  async readEvent(body, signature) {
    const [, t, given] = /^t=(\d{1,12}),v1=([0-9a-f]{64})$/.exec(signature ?? "") ?? [];
    if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300) throw new DocketError("This message isn't from Docket, or it is too old.", 401);
    const bytes = new TextEncoder(), hex = (/** @type {ArrayBuffer} */ b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
    const secret = hex(await crypto.subtle.digest("SHA-256", bytes.encode(this.#key)));
    const key = await crypto.subtle.importKey("raw", bytes.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const sent = new Uint8Array(given.match(/../g).map((x) => parseInt(x, 16)));
    if (!(await crypto.subtle.verify("HMAC", key, sent, bytes.encode(`${t}.${body}`)))) throw new DocketError("This message isn't from Docket.", 401);
    return JSON.parse(body);
  }

  // Tries three times when the network or Docket is having trouble. That can't add an order twice.
  async #send(path, init) {
    for (let attempt = 1; ; attempt++) {
      let status = 0, message = "Couldn't reach Docket.";
      try {
        const res = await fetch(this.#url + path, { ...init, headers: { authorization: `Bearer ${this.#key}`, "content-type": "application/json" }, signal: AbortSignal.timeout(15_000) });
        const data = await res.json().catch(() => null);
        if (res.ok && data) return data;
        status = res.status;
        message = data?.error ?? `Docket answered with status ${status}.`;
      } catch {
        // no answer: try again
      }
      if (attempt === 3 || (status && status < 500)) throw new DocketError(message, status);
      await new Promise((r) => setTimeout(r, attempt * 500));
    }
  }
}
