# Send orders

Send an order to Docket when it becomes final, and tell Docket about anything that changes on your website afterwards.

## When to send

Call `createOrder` once the order is real: the payment went through, or the customer chose cash on delivery. Don't send it when checkout starts, or the owner will see orders nobody paid for.

If you confirm payments in two places, such as the return page and the payment provider's webhook, you can call it from both. Sending the same `id` again never makes a second order.

## A full example

```js
await docket.createOrder({
  id: "WEB-1042",
  customer: { name: "Asha Patel", phone: "+91 98765 43210", email: "asha@example.com" },
  items: [
    {
      name: "Gift box",
      quantity: 2,
      options: "Large, blue ribbon",
      personal: { "Who's it for": "Maa", "Message on the card": "Happy birthday!" },
    },
    { name: "Candle", options: "Vanilla" },
  ],
  total: 3297,
  paid: 1000,
  due: "2027-01-20",
  address: "12 MG Road, Pune 411001",
  note: "Please call before delivery",
});
```

- **`total`** is what the customer pays in all, in rupees, with delivery and discounts included.
- **`paid`** is `true` when it is paid in full, or the rupees received so far. Leave it out for cash on delivery.
- **`due`** is the delivery date. Docket plans the owner's tasks back from it.
- **`options`** is for sizes and colours. **`personal`** is for what the customer typed in. Docket treats the two differently: see [personal details](https://www.mydocket.store/developers/personal-details).

Every field is listed in the [Orders API](https://www.mydocket.store/developers/api-orders#create-an-order).

## Never let it break a sale

Send the order after the customer has their answer, and catch any error.

```js tab=Next.js
import { after } from "next/server";

after(() => docket.createOrder(order).catch((e) => console.error("[docket]", e)));
```

```js tab=Express
res.json({ ok: true });
docket.createOrder(order).catch((e) => console.error("[docket]", e));
```

```js tab=Cloudflare Workers
ctx.waitUntil(docket.createOrder(order).catch((e) => console.error("[docket]", e)));
```

The helper tries three times by itself. If Docket still can't be reached, the owner can press [Bring in older orders](https://www.mydocket.store/developers/older-orders) later, which adds anything that was missed.

## Tell Docket about changes

When something changes on your website, such as a customer cancelling, send the new status or payment:

```js
await docket.updateOrder("WEB-1042", { status: "cancelled" });
await docket.updateOrder("WEB-1042", { paid: true });
```

> [!WARNING]
> Don't call `updateOrder` for a change that came from Docket. It already knows about it.

## Show where an order is

You normally save the statuses Docket sends you and show those. If you'd rather not save them, ask when the page opens:

```js
const { status } = await docket.getOrder("WEB-1042"); // "making"
```
