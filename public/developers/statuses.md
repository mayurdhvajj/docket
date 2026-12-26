# Statuses

These are the stages an order moves through. Your website can use other names, as long as you match them in both directions.

## All statuses

| Status | Meaning |
| --- | --- |
| `confirmed` | Agreed: paid, or cash on delivery. New orders start here |
| `making` | Being made |
| `ready` | Made and packed |
| `shipped` | With the courier |
| `out_for_delivery` | Arriving today |
| `delivered` | Done |
| `cancelled` | Called off |
| `returned` | Sent back |

An order can go to any status from any other, so don't count on the order above.

`new` and `quoted` are for orders that start in a chat. Your website can't send them. The owner can move a website order back to one of them by hand, and you can ignore it when that happens.

## Match your own names

Say your website calls `ready` "packed" and has nothing for `making`:

```js
const toDocket = {
  paid: "confirmed",
  packed: "ready",
  shipped: "shipped",
  delivered: "delivered",
  cancelled: "cancelled",
};

const fromDocket = {
  confirmed: "paid",
  making: "paid", // nothing closer
  ready: "packed",
  shipped: "shipped",
  out_for_delivery: "shipped",
  delivered: "delivered",
  cancelled: "cancelled",
  returned: "cancelled",
};
```

> [!TIP]
> Skip a status you have no match for: `if (!fromDocket[order.status]) return;`
