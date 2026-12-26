# The helper file

[docket.mjs](https://www.mydocket.store/docket.mjs) is one JavaScript file for your server. It has nothing to install, and its comments hold types that editors and TypeScript understand.

It works on Node 20 or newer, Deno, Bun, and server functions on Vercel, Netlify and Cloudflare. It refuses to run in a browser, where visitors would see your key.

## new Docket(key, options)

```js
import { Docket } from "./docket.mjs";

const docket = new Docket(process.env.DOCKET_KEY);
```

`key` is needed, and it throws without one. To let your website run before the key is set, make it only when there is one:

```js
const docket = process.env.DOCKET_KEY ? new Docket(process.env.DOCKET_KEY) : null;
```

`options.url` is only for [testing with Docket on your computer](https://www.mydocket.store/developers/testing#with-docket-on-your-computer).

## Methods

| Method | Gives you |
| --- | --- |
| `createOrder(order)` | The order in Docket. Safe to call again with the same `id` |
| `getOrder(id)` | Where the order is now |
| `updateOrder(id, { status, paid })` | The changed order |
| `getProducts()` | What the shop sells |
| `webhook({ order, orders })` | A function that takes a `Request` and returns a `Response` |
| `readEvent(body, signature)` | The message, once its signature is checked |

## Handlers for webhook

- **`order(order, was)`** runs when an order changes in Docket. Return nothing, or a status such as `{ status: "cancelled" }`. See [receive changes](https://www.mydocket.store/developers/receive-changes).
- **`orders(cursor)`** gives Docket your past orders. You can leave it out. See [older orders](https://www.mydocket.store/developers/older-orders).

## Errors

Every method throws a `DocketError` when something is wrong. `message` says what, and `status` is the HTTP status, or `0` when Docket couldn't be reached.

```js
import { DocketError } from "./docket.mjs";

try {
  await docket.getOrder("WEB-1042");
} catch (e) {
  if (e instanceof DocketError && e.status === 404) {
    // Docket doesn't have this order
  } else {
    throw e;
  }
}
```

Problems that may pass, such as a lost connection, are tried three times before it throws.
