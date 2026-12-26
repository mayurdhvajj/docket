# Quickstart

Connect a website to Docket in five steps. The examples use Next.js and JavaScript. For another language, use the same steps with the [API](https://www.mydocket.store/developers/api).

## 1. Make a key

In Docket, open **Rules & automation**, find **Website orders** and press **Make a key**. Copy it straight away, because it is shown only once.

Save it on your website's server:

```bash title=.env
DOCKET_KEY=dk_your_key_here
```

> [!NOTE]
> The same key signs the messages Docket sends you, so this is the only secret there is.

## 2. Add the helper

Download [docket.mjs](https://www.mydocket.store/docket.mjs) into your server code. It is one file with nothing to install, has types in its comments, and needs Node 20 or newer.

```bash title=Terminal
curl -o lib/docket.mjs https://www.mydocket.store/docket.mjs
```

## 3. Send each order

Call `createOrder` when an order becomes final: paid, or placed for cash on delivery. Save the order on your side first.

```js title=app/api/checkout/route.js
import { after } from "next/server";
import { Docket } from "@/lib/docket.mjs";

const docket = new Docket(process.env.DOCKET_KEY);

// ...the order is paid and saved
after(async () => {
  try {
    await docket.createOrder({
      id: "WEB-1042", // your own order number
      customer: { name: "Asha Patel", phone: "+91 98765 43210" },
      items: [{ name: "Gift box", quantity: 1 }],
      total: 1499, // rupees
      paid: true,
      address: "12 MG Road, Pune 411001",
    });
  } catch (e) {
    console.error("Docket didn't get the order", e);
  }
});
```

`after` runs once the customer has their answer, so Docket can never slow down or break a sale.

## 4. Receive changes

Add one POST route. Docket calls it when the owner changes an order.

```js title=app/api/docket/route.js
import { Docket } from "@/lib/docket.mjs";

const docket = new Docket(process.env.DOCKET_KEY);

export const POST = docket.webhook({
  async order(order) {
    await db.orders.update(order.id, { status: order.status });
  },
});
```

`webhook` checks that the message really came from Docket before your code runs. Replace `db.orders.update` with your own database call.

## 5. Connect and check

1. Put the website online with `DOCKET_KEY` set.
2. In Docket, under **Website orders**, enter the route's address, such as `https://example.com/api/docket`, and press **Connect**. Docket checks that it answers.
3. Place a test order on your website. It should appear on Docket's **Orders** screen.
4. Move it to **Shipped** in Docket. Your website should show the new status within about 10 seconds.

> [!TIP]
> Before real customers use it, handle a customer cancelling while the owner is changing the same order. It takes two lines: see [when the customer has already cancelled](https://www.mydocket.store/developers/receive-changes#when-the-customer-has-already-cancelled).

## Next

- [Send orders](https://www.mydocket.store/developers/send-orders): Gift messages, delivery dates and part payments.
- [Older orders](https://www.mydocket.store/developers/older-orders): Bring in what was sold before today.
- [Statuses](https://www.mydocket.store/developers/statuses): Match your own names to Docket's.
