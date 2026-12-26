# Older orders

Bring in the orders your website took before it was connected. The owner presses one button, and Docket asks your website for them, a page at a time.

## Add the list

Give `webhook` a second function, `orders`. It returns up to 100 orders at a time, oldest first.

```js title=app/api/docket/route.js
export const POST = docket.webhook({
  async order(order) {
    await db.orders.update(order.id, { status: order.status });
  },

  async orders(cursor) {
    const from = Number(cursor ?? 0);
    const rows = await db.orders.list({ from, limit: 50, oldestFirst: true });
    return {
      orders: rows.map(toDocket),
      next: rows.length === 50 ? String(from + 50) : null,
    };
  },
});
```

`next` can be any text. Docket gives it back to you as `cursor` for the following page, and stops when it is `null`.

## Describe a past order

It is the same as a new order, with two more fields:

```js
const toDocket = (row) => ({
  id: row.id,
  customer: { name: row.name, email: row.email },
  items: row.items.map((i) => ({ name: i.name, quantity: i.quantity })),
  total: row.total_paise / 100,
  paid: true,
  status: "delivered",
  placed_at: row.created_at, // "2026-11-02T10:30:00Z"
});
```

- **`status`** is where the order is now. Leave it out and it starts as `confirmed`.
- **`placed_at`** is when it was ordered. Without it, old orders count as today's sales.

Leave out checkouts that were never paid.

## Bring them in

In Docket, under **Website orders**, press **Bring in older orders**. Docket shows how many were added, and lists the first few it couldn't add with the reason.

It is safe to press again at any time. Orders Docket already has are never added twice. For those, it only takes over a cancelled, returned or delivered status it had missed.

> [!TIP]
> Keep each page small enough to answer within 25 seconds. 50 orders is a good size.
