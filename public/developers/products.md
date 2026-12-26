# Show products

If the shop keeps its catalogue in Docket, your website can read it. The owner then changes a price in one place.

## Get the list

```js
const products = await docket.getProducts();
```

```json
[
  {
    "id": "0c4e2d2a-7f0b-4c55-9d0e-3f1f6f5f8a11",
    "name": "Printed T-shirt",
    "price": 249,
    "days": 4,
    "needs": "the logo and names"
  }
]
```

| Field | Meaning |
| --- | --- |
| `id` | Stays the same when the owner renames the product |
| `price` | Rupees for one |
| `days` | How many days it takes to make |
| `needs` | What the customer has to send, or `null` |

Only products the owner has marked as available are in the list. What they cost the shop, and its profit, are never sent.

## Keep it fast

Don't ask Docket on every page view. Save the list for a few minutes:

```js title=lib/products.js
let saved = { at: 0, list: [] };

export async function products() {
  if (Date.now() - saved.at > 5 * 60_000) {
    try {
      saved = { at: Date.now(), list: await docket.getProducts() };
    } catch (e) {
      console.error("[docket]", e); // keep showing the last list
    }
  }
  return saved.list;
}
```

> [!WARNING]
> Work out the total on your server from this list. Never trust a price sent by the browser.
