# Receive changes

When the owner changes an order in Docket, Docket sends it to one address on your website. You save the new status, and your customer sees it.

## Add the route

`webhook` takes a standard `Request` and returns a `Response`, so it fits most frameworks as it is. In Express, read the raw body and use `readEvent`.

```js tab=Next.js title=app/api/docket/route.js
export const POST = docket.webhook({
  async order(order, was) {
    const mine = await db.orders.find(order.id);
    // The customer cancelled, and Docket hasn't heard yet.
    if (mine.status === "cancelled" && was !== "cancelled") return { status: "cancelled" };
    await db.orders.update(order.id, { status: order.status });
  },
});
```

```js tab=SvelteKit title=src/routes/api/docket/+server.js
const handle = docket.webhook({
  async order(order) {
    await db.orders.update(order.id, { status: order.status });
  },
});

export const POST = ({ request }) => handle(request);
```

```js tab=Express title=server.js
app.post("/api/docket", express.text({ type: "*/*" }), async (req, res) => {
  let event;
  try {
    event = await docket.readEvent(req.body, req.get("docket-signature"));
  } catch {
    return res.status(401).json({ error: "Not from Docket" });
  }
  if (event.type === "order.updated") {
    await db.orders.update(event.order.id, { status: event.order.status });
  }
  res.json({});
});
```

In Express, add this route before `app.use(express.json())`. The signature is made from the body exactly as it was sent, so it must not be parsed first.

## What you get

`order` is the order as it is now in Docket:

```json
{
  "id": "WEB-1042",
  "number": 1187,
  "status": "shipped",
  "total": 3297,
  "paid": 1000,
  "due": "2027-01-20"
}
```

`id` is your own order number, and `number` is Docket's. See [statuses](https://www.mydocket.store/developers/statuses) for every value `status` can have.

## Rules to follow

- **Expect the same change twice.** Save the status you're given, and a repeat does no harm.
- **Moves on the Orders screen arrive about 7 seconds later.** The shop can press Undo during that time, and then your website hears nothing.
- **Answer within 10 seconds.** Do slow work, such as sending an email, after you answer.
- **Throw if you couldn't save it.** `webhook` then answers with status 500, and Docket sends the change again later.
- **Don't call `updateOrder` inside `order`.** Docket already knows.

## When the customer has already cancelled

A customer may cancel on your website just as the owner moves the order in Docket. `was` tells you which status Docket thinks you have. If your order is cancelled and `was` says something else, Docket hasn't heard about it, so say so:

```js
if (mine.status === "cancelled" && was !== "cancelled") return { status: "cancelled" };
```

Docket then cancels the order on its side too. You can answer with `delivered` or `returned` in the same way.

If `was` is `"cancelled"`, the owner has chosen to take the order up again, so save the new status as usual.

## If your website is down

Docket tries again after 1 minute, 5 minutes, 30 minutes, 2 hours, 6 hours, 12 hours, and then twice more a day apart. It always sends the order as it is at that moment, so your website ends up with the newest status.

> [!NOTE]
> These tries happen while the owner has Docket open, or when your website sends Docket an order. If neither happens, the change waits until one does.

The owner sees a note under **Website orders** until it works. After the last try, pressing **Connect** again sends everything that was missed.
