# Connect a website to Docket

Build the shop's website any way you like and let the owner run its orders in Docket. An order placed on the website appears in Docket. When the owner moves it to "Shipped" in Docket, the website shows "Shipped" too.

- **Website to Docket:** new orders, cancellations and any other change.
- **Docket to website:** every new status and payment, usually within a second or two.
- **Older orders:** brought into Docket with one button.

You need a website with server code: a Next.js, Nuxt, SvelteKit, Express, Deno or Cloudflare app, or a server in any other language. The key must never reach the browser.

## Set up with AI

Open the website's project in Claude Code, or another coding assistant, and paste this:

```text
Connect this website to Docket. Read https://www.mydocket.store/developers.md first and follow it exactly.

1. Find where an order becomes final (paid, or placed for cash on delivery), every place its status changes, and what statuses it uses.
2. Download https://www.mydocket.store/docket.mjs into the server code. Read the key from DOCKET_KEY. If DOCKET_KEY isn't set, do nothing at all.
3. Send each final order with createOrder, and each later change with updateOrder. Do it after the response, and never let a Docket problem break checkout.
4. Add a POST route with docket.webhook that saves new statuses and lists older orders.
5. Don't change anything else: payments, emails, prices and pages stay as they are. Ask me before any change a customer would notice, and show me how the statuses match up.
```

Then do steps 1 and 4 below yourself, since they need the shop's Docket account.

## 1. Get the key

In Docket, open **Rules & automation**, find **Website orders** and press **Make a key**. It is shown once. Save it on the website's server as `DOCKET_KEY`. The same key signs Docket's messages to you, so it is the only secret there is.

Save the helper, [docket.mjs](https://www.mydocket.store/docket.mjs), in your server code. It is one file with nothing to install, and needs Node 20 or newer.

## 2. Send orders to Docket

```js
import { Docket } from "./docket.mjs";

const docket = new Docket(process.env.DOCKET_KEY);

await docket.createOrder({
  id: "WEB-1042", // your own order number
  customer: { name: "Asha Patel", phone: "+91 98765 43210", email: "asha@example.com" },
  items: [
    {
      name: "Gift box",
      quantity: 1,
      options: "Large, blue ribbon",
      personal: { "Who's it for": "Maa", "Message on the card": "Happy birthday!" },
    },
  ],
  total: 1499,
  paid: true,
  address: "12 MG Road, Pune 411001",
});
```

Call it when the order is final, not when checkout starts. Save the order on your side first, and run this after you have answered the customer, so a problem at Docket can't break a sale. In Next.js that is `after(() => ...)`.

When something changes on the website, such as a customer cancelling:

```js
await docket.updateOrder("WEB-1042", { status: "cancelled" });
```

## 3. Hear about changes from Docket

Add one POST route. This is `app/api/docket/route.ts` in Next.js:

```js
export const POST = docket.webhook({
  // The owner changed this order in Docket.
  async order(order, was) {
    const mine = await db.orders.find(order.id);
    // The customer cancelled, and Docket hasn't heard yet.
    if (mine.status === "cancelled" && was !== "cancelled") return { status: "cancelled" };
    await db.orders.update(order.id, { status: order.status });
  },
  // Docket asks for older orders, oldest first, up to 100 at a time.
  async orders(cursor) {
    const page = Number(cursor ?? 0);
    const rows = await db.orders.list({ from: page * 100, limit: 100 });
    return { orders: rows.map(toDocket), next: rows.length === 100 ? String(page + 1) : null };
  },
});
```

`webhook` takes a standard `Request` and returns a `Response`. It checks the signature for you. In Express, read the raw body and use `readEvent`:

```js
app.post("/api/docket", express.text({ type: "*/*" }), async (req, res) => {
  const event = await docket.readEvent(req.body, req.get("docket-signature"));
  if (event.type === "order.updated") await saveStatus(event.order);
  res.json({});
});
```

Things to know:

- **Don't call `updateOrder` from inside `order`.** Docket already knows about that change.
- **The same change can arrive twice.** Save the status it gives you and nothing goes wrong.
- **`was` is the status Docket thinks your website has.** If the customer has cancelled and `was` says something else, return `{ status: "cancelled" }`, and Docket cancels the order on its side too. This works for `returned` and `delivered` as well.
- **If your website is down,** Docket tries again after a minute, then less and less often. It does this while the owner has Docket open or your website is calling Docket. After 8 more tries it stops. The owner sees a note under **Website orders**, and pressing **Connect** again sends everything that was missed.

## 4. Turn it on

1. Put the website online with `DOCKET_KEY` set.
2. In Docket, under **Website orders**, enter the route's address, such as `https://example.com/api/docket`, and press **Connect**. Docket checks that it answers.
3. Press **Bring in older orders**. You can press it again at any time: orders Docket already has are never added twice. For those, it only takes over a cancelled, returned or delivered status that Docket missed.

## Statuses

| Status | Meaning |
| --- | --- |
| `confirmed` | Agreed and paid for, or cash on delivery. New orders start here |
| `making` | Being made |
| `ready` | Made and packed |
| `shipped` | With the courier |
| `out_for_delivery` | Arriving today |
| `delivered` | Done |
| `cancelled` | Called off |
| `returned` | Sent back |

If the website uses other names, match them in both directions and keep it simple: `packed` is `ready`. The owner can also move an order back to `new` or `quoted`. A website can ignore those two.

## All order fields

| Field | |
| --- | --- |
| `id` | **Needed.** Your order number, up to 100 characters. Sending it again never makes a second order |
| `customer.name` | **Needed** |
| `customer.phone`, `customer.email` | How the shop can reach the buyer. A 10-digit number is taken as Indian |
| `items` | **Needed.** 1 to 100, each with a `name` |
| `items[].quantity` | 1 if left out |
| `items[].options` | Size, colour and so on, as text |
| `items[].personal` | What the customer filled in, as `{ question: answer }` |
| `total` | **Needed.** The full price in rupees. Paise are rounded |
| `paid` | `true`, or the rupees received so far. Left out means nothing yet |
| `due` | Delivery date, `yyyy-mm-dd`. Docket plans tasks back from it |
| `address`, `note` | Text |
| `status`, `placed_at` | For older orders: where it is now, and when it was placed |

## What Docket does with personal answers

The owner sees `personal` and the address on the order. Docket's AI can use them to answer the owner's questions. If a customer asks about an order on WhatsApp, Docket tells them only after matching the order to them:

- they write from the phone number on the order, or
- they give the order number together with its phone or email.

A random order number, such as a UUID, or its first 8 characters, is enough alone, because nobody can guess it. A phone number or email alone is not.

**If the buyer and the person who receives the gift are different,** send the buyer's phone in `customer.phone` and put the receiver's in `address`. Otherwise the receiver could ask Docket about their own surprise.

## Show products from Docket

If the shop keeps its catalogue in Docket, the website can use it, so a price only has to be changed once:

```js
const products = await docket.getProducts();
// [{ id, name, price, days, needs }]
```

`price` is in rupees and `days` is how long it takes to make. Costs and profit are never sent.

## Without the helper

Any language can do this. Send the key as `Authorization: Bearer dk_...` to `https://www.mydocket.store`.

| Call | What it does |
| --- | --- |
| `POST /api/v1/orders` | Adds an order. `201` if it's new, `200` if that `id` was sent before |
| `GET /api/v1/orders/{id}` | Where an order is now |
| `PATCH /api/v1/orders/{id}` | Changes `status`, `paid` or both |
| `GET /api/v1/products` | What the shop sells |

Order calls answer with `{ "order": { "id", "number", "status", "total", "paid", "due" } }`, where `number` is Docket's own. Errors come as `{ "error": "what is wrong" }`: `400` for a mistake, `401` for a wrong key, `404` for an unknown order, `429` for more than 1,000 requests in 15 minutes.

Docket sends you a `POST` with one of these bodies. Answer with status 200 and JSON:

| Body | Your answer |
| --- | --- |
| `{ "type": "ping" }` | `{}` |
| `{ "type": "order.updated", "order": { ... }, "was": "confirmed" }` | `{}`, or `{ "status": "cancelled" }` |
| `{ "type": "orders.list", "cursor": null }` | `{ "orders": [ ... ], "next": null }` |

To check that it came from Docket, take the header `docket-signature: t=1767000000,v1=5f2b...`. First make the secret: the SHA-256 of your key, as lowercase hex text. Then `v1` must equal the HMAC-SHA256, in hex, of the time, a dot and the raw body (`1767000000.{"type":...}`), made with that secret. Refuse anything older than 5 minutes.

## Try it on your computer

Run Docket locally with `DOCKET_LOCAL_SITES=1`, so it may send to `http://localhost`. Point the helper at it with `new Docket(key, { url: "http://localhost:3000" })`. A demo shop can make a key and receive orders, but it can't send changes to a website.
